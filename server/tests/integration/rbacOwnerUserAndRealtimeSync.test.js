const http = require('http');
const request = require('supertest');
const { io: createClient } = require('socket.io-client');
const app = require('../../src/app');
const itineraryRepository = require('../../src/repositories/itinerary.repository');
const userRepository = require('../../src/repositories/user.repository');
const tokenService = require('../../src/services/token.service');
const { attachChatSocket, closeChatSocket } = require('../../src/realtime/chat.socket');

describe('TD-185 Backend RED: OWNER-only Stop Completion, OWNER/USER Roles, Assigned Packing, Real-Time Sync & Locate Images', () => {
  let owner;
  let member;
  let otherUser;
  let ownerToken;
  let memberToken;
  let tripId;
  let assignedPackId;
  let otherPackId;
  let allSquadPackId;

  beforeAll(async () => {
    const suffix = Date.now();
    owner = await userRepository.create({
      email: `td185_owner_${suffix}@nomadix.vn`,
      passwordHash: 'hash-owner',
      fullName: 'Owner Duc',
    });
    member = await userRepository.create({
      email: `td185_member_${suffix}@nomadix.vn`,
      passwordHash: 'hash-member',
      fullName: 'User Linh',
    });
    otherUser = await userRepository.create({
      email: `td185_other_${suffix}@nomadix.vn`,
      passwordHash: 'hash-other',
      fullName: 'Other Nam',
    });

    ownerToken = tokenService.generateAccessToken({
      userId: owner.id,
      email: owner.email,
      role: 'traveler',
    });
    memberToken = tokenService.generateAccessToken({
      userId: member.id,
      email: member.email,
      role: 'traveler',
    });

    const createRes = await request(app)
      .post('/api/v1/itineraries')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Da Nang Roles & Sync Plan',
        destinationCity: 'Da Nang',
        startDate: '2027-03-10',
        endDate: '2027-03-12',
        visibility: 'PRIVATE',
        days: [
          {
            dayNumber: 1,
            dayIndex: 1,
            items: [
              {
                id: 'stop-sight-1',
                name: 'Marble Mountains (Ngũ Hành Sơn)',
                category: 'Sights',
                estimatedCost: 40000,
                lat: 16.0033,
                lng: 108.2633,
                completed: false,
              },
              {
                id: 'stop-meal-2',
                name: 'Mì Quảng Bà Mua',
                category: 'Restaurant',
                isMeal: true,
                mealType: 'Lunch',
                timeSlot: 'LUNCH',
                estimatedCost: 65000,
                lat: 16.0692,
                lng: 108.2186,
                completed: false,
              },
            ],
          },
        ],
      });
    tripId = createRes.body.data.itinerary.id || createRes.body.data.itinerary._id;

    // Legacy EDITOR role invite should be rejected once EDITOR role is removed
    const rejectEditorInvite = await request(app)
      .post(`/api/v1/itineraries/${tripId}/collaborators`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ email: member.email, role: 'EDITOR' });
    if (rejectEditorInvite.status === 200) {
      // keep track; test assertion in RED-RBAC-01 checks rejection
      await request(app)
        .delete(`/api/v1/itineraries/${tripId}/collaborators/${member.id}`)
        .set('Authorization', `Bearer ${ownerToken}`);
    }

    // Invite & accept USER member
    await request(app)
      .post(`/api/v1/itineraries/${tripId}/collaborators`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ email: member.email, role: 'USER' });

    await request(app)
      .patch(`/api/v1/itineraries/${tripId}/collaborators/${member.id}/status`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ status: 'ACCEPTED' });

    const p1 = await request(app)
      .post(`/api/v1/itineraries/${tripId}/packing-list`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ title: 'Camera Filter', category: 'Tech', assignees: ['User Linh'] });
    assignedPackId = p1.body.data.id;

    const p2 = await request(app)
      .post(`/api/v1/itineraries/${tripId}/packing-list`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ title: 'First Aid Kit', category: 'Health', assignees: ['Owner Duc'] });
    otherPackId = p2.body.data.id;

    const p3 = await request(app)
      .post(`/api/v1/itineraries/${tripId}/packing-list`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ title: 'Portable WiFi', category: 'Tech', assignees: ['All Squad'] });
    allSquadPackId = p3.body.data.id;
  });

  test('RED-RBAC-01: Drops EDITOR role (USER/OWNER only), blocks USER from ticking stops completed, persists OWNER ticks to DB and pushes trip:updated live', async () => {
    // 1. EDITOR role is removed from invite/role-update validation
    const badInvite = await request(app)
      .post(`/api/v1/itineraries/${tripId}/collaborators`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ email: otherUser.email, role: 'EDITOR' });
    expect(badInvite.status).toBe(400);

    const badRoleUpdate = await request(app)
      .patch(`/api/v1/itineraries/${tripId}/collaborators/${member.id}/role`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ role: 'EDITOR' });
    expect(badRoleUpdate.status).toBe(400);

    // 2. USER CANNOT tick stop completed (neither via PATCH /:id days nor stop toggle endpoint)
    const userTickAttempt = await request(app)
      .patch(`/api/v1/itineraries/${tripId}`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        days: [
          {
            dayNumber: 1,
            items: [{ id: 'stop-sight-1', name: 'Marble Mountains (Ngũ Hành Sơn)', completed: true }],
          },
        ],
      });
    expect(userTickAttempt.status).toBe(403);

    const userToggleEndpoint = await request(app)
      .patch(`/api/v1/itineraries/${tripId}/stops/stop-meal-2/toggle`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ dayNumber: 1, completed: true });
    expect(userToggleEndpoint.status).toBe(403);

    // 3. OWNER ticks meal stop via Web PATCH /:id { days } -> persists in DB AND pushes trip:updated live
    const httpServer = http.createServer(app);
    const ioServer = attachChatSocket(httpServer);
    await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
    const { port } = httpServer.address();
    let memberSocket = null;

    try {
      memberSocket = createClient(`http://127.0.0.1:${port}`, {
        transports: ['websocket'],
        reconnection: false,
        auth: { token: memberToken },
      });
      await new Promise((resolve, reject) => {
        memberSocket.on('connect', resolve);
        memberSocket.on('connect_error', reject);
      });
      memberSocket.emit('trip:join', { tripId });
      await new Promise((r) => setTimeout(r, 50));

      const evtPromise = new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Timeout waiting for trip:updated on stop tick')), 1500);
        memberSocket.on('trip:updated', (payload) => {
          if (payload?.tripId === tripId && Array.isArray(payload?.payload?.days)) {
            clearTimeout(timer);
            resolve(payload);
          }
        });
      });

      const ownerTickRes = await request(app)
        .patch(`/api/v1/itineraries/${tripId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          days: [
            {
              dayNumber: 1,
              dayIndex: 1,
              items: [
                {
                  id: 'stop-sight-1',
                  name: 'Marble Mountains (Ngũ Hành Sơn)',
                  estimatedCost: 40000,
                  completed: false,
                },
                {
                  id: 'stop-meal-2',
                  name: 'Mì Quảng Bà Mua',
                  isMeal: true,
                  mealType: 'Lunch',
                  estimatedCost: 65000,
                  completed: true,
                },
              ],
            },
          ],
        });
      expect(ownerTickRes.status).toBe(200);

      // Verify socket pushed updated days immediately to USER account
      const socketEvt = await evtPromise;
      const syncedMeal = socketEvt.payload.days[0].items.find((it) => it.id === 'stop-meal-2');
      expect(syncedMeal?.completed).toBe(true);

      // Verify persisted to MongoDB (not dropped silently by updateItineraryMeta)
      const persistedRes = await request(app)
        .get(`/api/v1/itineraries/${tripId}`)
        .set('Authorization', `Bearer ${memberToken}`);
      expect(persistedRes.status).toBe(200);
      const dbMeal = persistedRes.body.data.itinerary.days[0].items.find((it) => it.id === 'stop-meal-2');
      expect(dbMeal?.completed).toBe(true);
    } finally {
      if (memberSocket) memberSocket.disconnect();
      if (typeof closeChatSocket === 'function') closeChatSocket();
      else if (ioServer) ioServer.close();
      await new Promise((resolve) => httpServer.close(resolve));
    }
  });

  test('RED-RBAC-02: USER can add stop photos, log expenses, and ONLY toggle packing items explicitly assigned to their name', async () => {
    // 1. USER can upload/add a stop check-in photo
    const memRes = await request(app)
      .post(`/api/v1/trips/${tripId}/memories`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        stopId: 'stop-sight-1',
        dayNumber: 1,
        locationName: 'Marble Mountains (Ngũ Hành Sơn)',
        note: 'Amazing view from Huyen Khong cave!',
        photoUri: 'https://pub-f221d1e71c7047498ed6f79267e39802.r2.dev/td185-cave.jpg',
      });
    expect(memRes.status).toBe(201);

    // 2. USER can add an expense
    const expRes = await request(app)
      .post(`/api/v1/trips/${tripId}/expenses`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        title: 'Bà Mua Noodles Lunch',
        amount: 130000,
        currency: 'VND',
        category: 'FOOD',
        payerId: member.id,
        splitStrategy: 'equal',
        participants: [owner.id, member.id],
      });
    expect(expRes.status).toBe(201);

    // 3. USER CAN toggle packing item assigned to 'User Linh'
    const okPackToggle = await request(app)
      .patch(`/api/v1/itineraries/${tripId}/packing-list/${assignedPackId}/toggle`)
      .set('Authorization', `Bearer ${memberToken}`);
    expect(okPackToggle.status).toBe(200);
    expect(okPackToggle.body.data.checked).toBe(true);

    // 4. USER CANNOT toggle packing item assigned to Owner Duc or generic All Squad
    const blockedOtherPack = await request(app)
      .patch(`/api/v1/itineraries/${tripId}/packing-list/${otherPackId}/toggle`)
      .set('Authorization', `Bearer ${memberToken}`);
    expect(blockedOtherPack.status).toBe(403);

    const blockedAllPack = await request(app)
      .patch(`/api/v1/itineraries/${tripId}/packing-list/${allSquadPackId}/toggle`)
      .set('Authorization', `Bearer ${memberToken}`);
    expect(blockedAllPack.status).toBe(403);
  });

  test('RED-LOCATE-IMG-01: GET /api/v1/places/search for Da Nang returns preview image URLs and reference estimatedCost for every Locate card including Marble Mountains', async () => {
    const res = await request(app)
      .get('/api/v1/places/search')
      .query({ city: 'Da Nang' });
    expect(res.status).toBe(200);

    const places = Array.isArray(res.body?.data) ? res.body.data : res.body?.data?.places || [];
    expect(places.length).toBeGreaterThan(0);

    const marble = places.find((p) => /Marble Mountains|Ngũ Hành Sơn/i.test(p.name));
    expect(marble).toBeDefined();
    expect(typeof marble.image).toBe('string');
    expect(marble.image).toMatch(/^https?:\/\//i);

    for (const p of places) {
      expect(typeof p.image).toBe('string');
      expect(p.image).toMatch(/^https?:\/\//i);
      expect(typeof p.estimatedCost).toBe('number');
      expect(p.estimatedCost).toBeGreaterThanOrEqual(0);
    }
  });

  test('RED-ASTRA-SEC-01: Blocks outsider trip:join sockets, guest memory uploads, outsider expenses/settlements, duplicate-name packing bypass, accepts mobile payerId settlements, and preserves concurrent stop ticks', async () => {
    const strangerToken = tokenService.generateAccessToken({
      userId: otherUser.id,
      email: otherUser.email,
      role: 'traveler',
    });

    // 1. Guest photo upload on existing trip MUST be rejected
    const guestMemRes = await request(app)
      .post(`/api/v1/trips/${tripId}/memories`)
      .send({
        stopId: 'stop-sight-1',
        dayNumber: 1,
        locationName: 'Marble Mountains',
        photoUri: 'https://pub-f221d1e71c7047498ed6f79267e39802.r2.dev/guest-hack.jpg',
      });
    expect([401, 403]).toContain(guestMemRes.status);

    // 2. Outsider cannot create expense or settle debt on existing trip
    const strangerExpRes = await request(app)
      .post(`/api/v1/trips/${tripId}/expenses`)
      .set('Authorization', `Bearer ${strangerToken}`)
      .send({
        title: 'Unauthorized Drink',
        amount: 50000,
        currency: 'VND',
        category: 'FOOD',
        splitStrategy: 'equal',
        participants: [owner.id, member.id],
      });
    expect(strangerExpRes.status).toBe(403);

    const strangerSettleRes = await request(app)
      .post(`/api/v1/trips/${tripId}/debts/settle`)
      .set('Authorization', `Bearer ${strangerToken}`)
      .send({
        debtorId: member.id,
        creditorId: owner.id,
        amount: 10000,
      });
    expect(strangerSettleRes.status).toBe(403);

    // 3. Mobile payerId/receiverId settlement payload preserves account IDs
    const mobSettleRes = await request(app)
      .post(`/api/v1/trips/${tripId}/debts/settle`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        payerId: member.id,
        receiverId: owner.id,
        amount: 65000,
      });
    expect(mobSettleRes.status).toBe(201);
    expect(mobSettleRes.body.data.settlement.debtorId).toBe(member.id);
    expect(mobSettleRes.body.data.settlement.creditorId).toBe(owner.id);

    // 4. Duplicate display name CANNOT bypass explicit assigneeIds on packing items
    const sameNameUser = await userRepository.create({
      email: `td185_linh_dup_${Date.now()}@nomadix.vn`,
      passwordHash: 'hash-dup',
      fullName: 'User Linh',
    });
    const sameNameToken = tokenService.generateAccessToken({
      userId: sameNameUser.id,
      email: sameNameUser.email,
      role: 'traveler',
    });
    const addDupMemberRes = await request(app)
      .post(`/api/v1/itineraries/${tripId}/collaborators`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ email: sameNameUser.email, role: 'USER' });
    expect(addDupMemberRes.status).toBe(200);
    await request(app)
      .post(`/api/v1/itineraries/${tripId}/respond`)
      .set('Authorization', `Bearer ${sameNameToken}`)
      .send({ accept: true });

    const idLockedPack = await request(app)
      .post(`/api/v1/itineraries/${tripId}/packing-list`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Linh Passport ID Locked',
        category: 'Docs',
        assignee: 'User Linh',
        assignees: ['User Linh'],
        assigneeIds: [member.id],
      });
    expect(idLockedPack.status).toBe(201);
    const lockedPackId = idLockedPack.body.data.id;

    const dupAttemptRes = await request(app)
      .patch(`/api/v1/itineraries/${tripId}/packing-list/${lockedPackId}/toggle`)
      .set('Authorization', `Bearer ${sameNameToken}`);
    expect(dupAttemptRes.status).toBe(403);

    // 5. Outsider socket room trip:join is rejected and receives no trip:updated events
    const httpServer = http.createServer(app);
    const ioServer = attachChatSocket(httpServer);
    await new Promise((resolve) => httpServer.listen(0, resolve));
    const { port } = httpServer.address();

    let intruderSocket;
    let ownerSocket;
    try {
      const intruder = await userRepository.create({
        email: `td185_intruder_${Date.now()}@nomadix.vn`,
        passwordHash: 'hash-intruder',
        fullName: 'Intruder Bob',
      });
      const intruderToken = tokenService.generateAccessToken({
        userId: intruder.id,
        email: intruder.email,
        role: 'traveler',
      });

      intruderSocket = createClient(`http://127.0.0.1:${port}`, {
        auth: { token: intruderToken },
        transports: ['websocket'],
      });
      ownerSocket = createClient(`http://127.0.0.1:${port}`, {
        auth: { token: ownerToken },
        transports: ['websocket'],
      });

      await Promise.all([
        new Promise((resolve) => intruderSocket.once('connect', resolve)),
        new Promise((resolve) => ownerSocket.once('connect', resolve)),
      ]);

      let intruderGotUpdate = false;
      intruderSocket.on('trip:updated', () => {
        intruderGotUpdate = true;
      });
      const ownerUpdatePromise = new Promise((resolve) => {
        ownerSocket.once('trip:updated', resolve);
      });

      intruderSocket.emit('trip:join', { tripId });
      ownerSocket.emit('trip:join', { tripId });
      await new Promise((r) => setTimeout(r, 80));

      // 6. Concurrent Promise.all stop ticks preserve BOTH stop-sight-1 and stop-meal-2 completions
      const [t1, t2] = await Promise.all([
        request(app)
          .patch(`/api/v1/itineraries/${tripId}/stops/stop-sight-1/toggle`)
          .set('Authorization', `Bearer ${ownerToken}`)
          .send({ dayNumber: 1, completed: true }),
        request(app)
          .patch(`/api/v1/itineraries/${tripId}/stops/stop-meal-2/toggle`)
          .set('Authorization', `Bearer ${ownerToken}`)
          .send({ dayNumber: 1, completed: false }),
      ]);
      expect(t1.status).toBe(200);
      expect(t2.status).toBe(200);

      await ownerUpdatePromise;
      await new Promise((r) => setTimeout(r, 120));
      expect(intruderGotUpdate).toBe(false);

      const finalTrip = await request(app)
        .get(`/api/v1/itineraries/${tripId}`)
        .set('Authorization', `Bearer ${ownerToken}`);
      const items = finalTrip.body.data.itinerary.days[0].items;
      expect(items.find((it) => it.id === 'stop-sight-1')?.completed).toBe(true);
      expect(items.find((it) => it.id === 'stop-meal-2')?.completed).toBe(false);
    } finally {
      if (intruderSocket) intruderSocket.disconnect();
      if (ownerSocket) ownerSocket.disconnect();
      if (typeof closeChatSocket === 'function') closeChatSocket();
      else if (ioServer) ioServer.close();
      await new Promise((resolve) => httpServer.close(resolve));
    }
  });

  test('RED-ASTRA-ROUND2-SEC-01: Blocks PENDING joiners on socket/memories/expenses, ignores spoofed body authorId, and scopes settlement confirmation to tripId', async () => {
    const pendingUser = await userRepository.create({
      email: `td185_pending_${Date.now()}@nomadix.vn`,
      passwordHash: 'hash-pending',
      fullName: 'Pending Minh',
    });
    const pendingToken = tokenService.generateAccessToken({
      userId: pendingUser.id,
      email: pendingUser.email,
      role: 'traveler',
    });

    // Invite creates PENDING collaborator (NOT accepted yet)
    const invRes = await request(app)
      .post(`/api/v1/itineraries/${tripId}/collaborators`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ email: pendingUser.email, role: 'USER' });
    expect(invRes.status).toBe(200);

    // 1. PENDING member CANNOT upload photos or post expenses or join trip socket before accepting
    const pendingMemRes = await request(app)
      .post(`/api/v1/trips/${tripId}/memories`)
      .set('Authorization', `Bearer ${pendingToken}`)
      .send({
        stopId: 'stop-sight-1',
        dayNumber: 1,
        locationName: 'Marble Mountains',
        photoUri: 'https://pub-f221d1e71c7047498ed6f79267e39802.r2.dev/pending-leak.jpg',
      });
    expect(pendingMemRes.status).toBe(403);

    const pendingExpRes = await request(app)
      .post(`/api/v1/trips/${tripId}/expenses`)
      .set('Authorization', `Bearer ${pendingToken}`)
      .send({
        title: 'Pending Bypass',
        amount: 45000,
        currency: 'VND',
        category: 'FOOD',
        splitStrategy: 'equal',
        participants: [owner.id],
      });
    expect(pendingExpRes.status).toBe(403);

    // 2. Unauthenticated body authorId spoofing CANNOT impersonate owner on memory upload
    const spoofRes = await request(app)
      .post(`/api/v1/trips/${tripId}/memories`)
      .send({
        authorId: owner.id,
        stopId: 'stop-sight-1',
        dayNumber: 1,
        locationName: 'Marble Mountains',
        photoUri: 'https://pub-f221d1e71c7047498ed6f79267e39802.r2.dev/spoof.jpg',
      });
    expect([401, 403]).toContain(spoofRes.status);

    // 3. Socket trip:join rejects PENDING member
    const httpServer = http.createServer(app);
    const ioServer = attachChatSocket(httpServer);
    await new Promise((resolve) => httpServer.listen(0, resolve));
    const { port } = httpServer.address();
    let pendingSocket;
    try {
      pendingSocket = createClient(`http://127.0.0.1:${port}`, {
        auth: { token: pendingToken },
        transports: ['websocket'],
      });
      await new Promise((resolve) => pendingSocket.once('connect', resolve));
      const errPromise = new Promise((resolve) => pendingSocket.once('trip:error', resolve));
      pendingSocket.emit('trip:join', { tripId });
      const errEvt = await errPromise;
      expect(errEvt.code).toBe('FORBIDDEN');
    } finally {
      if (pendingSocket) pendingSocket.disconnect();
      if (typeof closeChatSocket === 'function') closeChatSocket();
      else if (ioServer) ioServer.close();
      await new Promise((resolve) => httpServer.close(resolve));
    }

    // 4. Cross-trip settlement confirmation is rejected (404)
    const settleRes = await request(app)
      .post(`/api/v1/trips/${tripId}/debts/settle`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ debtorId: member.id, creditorId: owner.id, amount: 25000 });
    expect(settleRes.status).toBe(201);
    const settlementId = settleRes.body.data.settlement.id;

    const tripBCreate = await request(app)
      .post('/api/v1/itineraries')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Trip B Isolation',
        destinationCity: 'Hue',
        startDate: '2027-04-01',
        endDate: '2027-04-02',
      });
    const tripBId = tripBCreate.body.data.itinerary.id || tripBCreate.body.data.itinerary._id;

    const crossConfirm = await request(app)
      .patch(`/api/v1/trips/${tripBId}/debts/settlements/${settlementId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'confirmed' });
    expect([403, 404]).toContain(crossConfirm.status);

    // 5. Missing collaborator status defaults fail-closed (never treated as ACCEPTED)
    const noStatusTrip = await itineraryRepository.create({
      title: 'Missing Status Guard Trip',
      destinationCity: 'Hue',
      startDate: '2027-05-01',
      endDate: '2027-05-02',
      ownerId: owner.id,
      collaborators: [
        { userId: owner.id, role: 'OWNER', status: 'ACCEPTED' },
        { userId: member.id, role: 'USER' },
      ],
    });
    const noStatusId = noStatusTrip.id || String(noStatusTrip._id);

    const noStatusMem = await request(app)
      .post(`/api/v1/trips/${noStatusId}/memories`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ note: 'No status leak attempt' });
    expect(noStatusMem.status).toBe(403);

    const noStatusExp = await request(app)
      .post(`/api/v1/trips/${noStatusId}/expenses`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        title: 'Unauthorized',
        amount: 10000,
        currency: 'VND',
        category: 'FOOD',
        splitStrategy: 'equal',
        participants: [owner.id],
      });
    expect(noStatusExp.status).toBe(403);
  });
});
