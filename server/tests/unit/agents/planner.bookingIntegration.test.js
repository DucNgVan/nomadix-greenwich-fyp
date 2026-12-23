const request = require('supertest');
const app = require('../../../src/app');
const { generateAccessToken } = require('../../../src/services/token.service');
const { runMultiAgentPlanner } = require('../../../src/agents/planner/orchestrator');

describe('TD-180 Backend RED: Flight/Hotel Booking Matching, Flight-Aware Planner Windows & Linked Itinerary Persistence', () => {
  const buildVientianePool = () => [
    { id: 'vte-bf-1', name: 'Joma Bakery & Morning Breakfast', category: 'food', lat: 17.9652, lng: 102.6095, rating: 4.7, bestTimeToVisit: 'BREAKFAST', estimatedCost: 85000, isIndoor: true },
    { id: 'vte-bf-2', name: 'Naked Espresso & Lao Pho Breakfast', category: 'food', lat: 17.9678, lng: 102.6132, rating: 4.6, bestTimeToVisit: 'BREAKFAST', estimatedCost: 75000, isIndoor: true },
    { id: 'vte-bf-3', name: 'Comma Coffee & Warm Croissant', category: 'food', lat: 17.9631, lng: 102.6151, rating: 4.6, bestTimeToVisit: 'BREAKFAST', estimatedCost: 80000, isIndoor: true },
    { id: 'vte-ln-1', name: 'Khop Chai Deu Kitchen', category: 'restaurant', lat: 17.9665, lng: 102.6075, rating: 4.6, bestTimeToVisit: 'LUNCH', estimatedCost: 160000, isIndoor: true },
    { id: 'vte-ln-2', name: 'Nang Kham Bang Noodle House', category: 'restaurant', lat: 17.9692, lng: 102.6122, rating: 4.7, bestTimeToVisit: 'LUNCH', estimatedCost: 110000, isIndoor: true },
    { id: 'vte-ln-3', name: 'Tyson Riverfront Bistro', category: 'restaurant', lat: 17.9615, lng: 102.6041, rating: 4.5, bestTimeToVisit: 'LUNCH', estimatedCost: 180000, isIndoor: true },
    { id: 'vte-dn-1', name: 'Kualao Heritage Restaurant', category: 'restaurant', lat: 17.9672, lng: 102.6088, rating: 4.8, bestTimeToVisit: 'DINNER', estimatedCost: 260000, isIndoor: true },
    { id: 'vte-dn-2', name: 'Tamnak Lao Royal Dining', category: 'restaurant', lat: 17.9711, lng: 102.6172, rating: 4.7, bestTimeToVisit: 'DINNER', estimatedCost: 240000, isIndoor: true },
    { id: 'vte-dn-3', name: 'Makphet Culinary Bistro', category: 'restaurant', lat: 17.9718, lng: 102.6225, rating: 4.8, bestTimeToVisit: 'DINNER', estimatedCost: 210000, isIndoor: true },
    { id: 'vte-sg-1', name: 'Pha That Luang Stupa', category: 'landmark', lat: 17.9765, lng: 102.6365, rating: 4.8, bestTimeToVisit: 'MORNING', estimatedCost: 50000, isIndoor: false },
    { id: 'vte-sg-2', name: 'Patuxai Victory Monument', category: 'landmark', lat: 17.9708, lng: 102.6186, rating: 4.7, bestTimeToVisit: 'SUNSET', estimatedCost: 30000, isIndoor: false },
    { id: 'vte-sg-3', name: 'Wat Si Saket Monastery', category: 'culture', lat: 17.9622, lng: 102.6113, rating: 4.7, bestTimeToVisit: 'MORNING', estimatedCost: 40000, isIndoor: true },
    { id: 'vte-sg-4', name: 'Haw Phra Kaew Museum', category: 'museum', lat: 17.9613, lng: 102.6116, rating: 4.6, bestTimeToVisit: 'AFTERNOON', estimatedCost: 40000, isIndoor: true },
    { id: 'vte-sg-5', name: 'COPE Visitor Centre', category: 'museum', lat: 17.9598, lng: 102.6202, rating: 4.9, bestTimeToVisit: 'AFTERNOON', estimatedCost: 0, isIndoor: true },
    { id: 'vte-sg-6', name: 'That Dam Black Stupa', category: 'landmark', lat: 17.9658, lng: 102.6101, rating: 4.5, bestTimeToVisit: 'AFTERNOON', estimatedCost: 0, isIndoor: false },
    { id: 'vte-sg-7', name: 'Chao Anouvong Night Market Walk', category: 'nightlife', lat: 17.9619, lng: 102.6024, rating: 4.6, bestTimeToVisit: 'EVENING', estimatedCost: 0, isIndoor: false },
  ];

  test('RED-TD180-BE-01: Planner respects linked arrivalFlight landing time (Day 1 starts after landing) and returnFlight departure time (Final day ends before airport cutoff)', async () => {
    const candidates = buildVientianePool();
    const toMinutes = (hhmm) => {
      const [h, m] = String(hhmm || '00:00').split(':').map(Number);
      return h * 60 + m;
    };

    const plan = await runMultiAgentPlanner(
      {
        city: 'Vientiane',
        country: 'Laos',
        startDate: '2027-04-10',
        daysCount: 3,
        tripPace: 'BALANCED',
        hotelBreakfastIncluded: false,
        linkedBookings: {
          arrivalFlight: {
            bookingId: 'flt-in-1',
            pnr: 'QV-8812',
            airlineName: 'Lao Airlines',
            flightNumber: 'QV 312',
            origin: 'SGN',
            destination: 'VTE',
            departureTime: '2027-04-10T12:15:00+07:00',
            arrivalTime: '2027-04-10T14:00:00+07:00',
          },
          returnFlight: {
            bookingId: 'flt-out-1',
            pnr: 'QV-8899',
            airlineName: 'Lao Airlines',
            flightNumber: 'QV 315',
            origin: 'VTE',
            destination: 'SGN',
            departureTime: '2027-04-12T15:30:00+07:00',
            arrivalTime: '2027-04-12T17:15:00+07:00',
          },
        },
      },
      {
        bypassCache: true,
        scoutFn: async () => candidates,
        weatherFn: async () => [
          { dayNumber: 1, condition: 'Sunny', isRainy: false },
          { dayNumber: 2, condition: 'Sunny', isRainy: false },
          { dayNumber: 3, condition: 'Sunny', isRainy: false },
        ],
        llmClient: async () => {
          throw new Error('Force deterministic fallback for flight-window assertion');
        },
      }
    );

    expect(plan.days).toHaveLength(3);

    // Day 1: Lands at 14:00 -> NO sightseeing or morning/lunch stops before landing!
    const day1Items = plan.days[0].items || [];
    expect(day1Items.length).toBeGreaterThanOrEqual(2);
    const day1ArrivalMarker = day1Items.find((s) => s.activityType === 'FLIGHT_ARRIVAL');
    expect(day1ArrivalMarker).toBeDefined();
    expect(day1ArrivalMarker.pnr).toBe('QV-8812');

    const day1Attractions = day1Items.filter((s) => s.activityType !== 'FLIGHT_ARRIVAL');
    expect(day1Attractions.length).toBeGreaterThanOrEqual(2);
    for (const stop of day1Attractions) {
      expect(toMinutes(stop.startTime)).toBeGreaterThanOrEqual(15 * 60);
    }
    expect(day1Items.some((s) => s.timeSlot === 'BREAKFAST' || s.timeSlot === 'LUNCH')).toBe(false);

    // Day 2: Full day still schedules BREAKFAST, LUNCH, and DINNER
    const day2Slots = (plan.days[1].items || []).map((s) => s.timeSlot);
    expect(day2Slots).toContain('BREAKFAST');
    expect(day2Slots).toContain('LUNCH');
    expect(day2Slots).toContain('DINNER');

    // Day 3: Departs at 15:30 -> sightseeing/lunch finish by 13:30 + departure card present, zero evening/dinner stops after departure
    const day3Items = plan.days[2].items || [];
    const day3DepartureMarker = day3Items.find((s) => s.activityType === 'FLIGHT_DEPARTURE');
    expect(day3DepartureMarker).toBeDefined();
    expect(day3DepartureMarker.pnr).toBe('QV-8899');

    const day3Sightseeing = day3Items.filter((s) => s.activityType !== 'FLIGHT_DEPARTURE');
    expect(day3Sightseeing.some((s) => s.timeSlot === 'BREAKFAST')).toBe(true);
    expect(day3Sightseeing.some((s) => s.timeSlot === 'DINNER' || s.timeSlot === 'EVENING')).toBe(false);
    for (const stop of day3Sightseeing) {
      expect(toMinutes(stop.endTime)).toBeLessThanOrEqual(13 * 60 + 30);
    }
  });

  test('RED-TD180-BE-02: Linked booked hotel anchors baseHub across days & /api/v1/itineraries persists + updates linkedBookings', async () => {
    const candidates = buildVientianePool();
    const planWithBookedHotel = await runMultiAgentPlanner(
      {
        city: 'Vientiane',
        country: 'Laos',
        startDate: '2027-04-10',
        daysCount: 2,
        tripPace: 'BALANCED',
        linkedBookings: {
          hotelBooking: {
            bookingId: 'htl-bk-1',
            voucherCode: 'HTL-VTE99',
            hotelName: 'Lao Plaza Hotel',
            city: 'Vientiane',
            address: '63 Samsenthai Road, Vientiane',
            checkIn: '2027-04-10',
            checkOut: '2027-04-12',
            lat: 17.9672,
            lng: 102.6078,
            breakfastIncluded: true,
          },
        },
      },
      {
        bypassCache: true,
        scoutFn: async () => candidates,
        weatherFn: async () => [
          { dayNumber: 1, condition: 'Sunny', isRainy: false },
          { dayNumber: 2, condition: 'Sunny', isRainy: false },
        ],
        llmClient: async () => {
          throw new Error('Force deterministic fallback');
        },
      }
    );

    expect(planWithBookedHotel.days[0].startPoint?.name).toBe('Lao Plaza Hotel');
    expect(planWithBookedHotel.days[0].items[0].name).toMatch(/Breakfast at Lao Plaza Hotel/i);
    expect(planWithBookedHotel.days[0].items[0].isHotelMeal).toBe(true);

    // Itinerary API persistence of linkedBookings on create and PATCH update
    const token = generateAccessToken({ userId: 'td180-owner-1', email: 'td180@nomadix.app', role: 'traveler' });
    const createRes = await request(app)
      .post('/api/v1/itineraries')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Vientiane Linked Trip',
        destinationCity: 'Vientiane',
        startDate: '2027-04-10',
        endDate: '2027-04-12',
        linkedBookings: {
          hotelBooking: {
            bookingId: 'htl-bk-1',
            voucherCode: 'HTL-VTE99',
            hotelName: 'Lao Plaza Hotel',
            city: 'Vientiane',
            checkIn: '2027-04-10',
            checkOut: '2027-04-12',
          },
        },
      });

    expect(createRes.status).toBe(201);
    const createdTrip = createRes.body.data.itinerary;
    expect(createdTrip.linkedBookings?.hotelBooking?.voucherCode).toBe('HTL-VTE99');

    const patchRes = await request(app)
      .patch(`/api/v1/itineraries/${createdTrip.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        linkedBookings: {
          hotelBooking: createdTrip.linkedBookings.hotelBooking,
          arrivalFlight: {
            bookingId: 'flt-in-1',
            pnr: 'QV-8812',
            flightNumber: 'QV 312',
            origin: 'SGN',
            destination: 'VTE',
            arrivalTime: '2027-04-10T14:00:00+07:00',
          },
        },
      });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.itinerary.linkedBookings?.arrivalFlight?.pnr).toBe('QV-8812');
    expect(patchRes.body.data.itinerary.linkedBookings?.hotelBooking?.voucherCode).toBe('HTL-VTE99');
  });
});
