const gamificationService = require('../../src/services/gamification.service');
const gamificationRepository = require('../../src/repositories/gamification.repository');
const itineraryRepository = require('../../src/repositories/itinerary.repository');
const feedRepository = require('../../src/repositories/feed.repository');

describe('TDD RED: Real Check-ins Aggregation Across GPS Landmarks, Completed Stops & Trip Memories', () => {
  const userId = 'usr-chk-agg-01';

  test('RED-CHK-BE-01: Planned trips with 0 completed stops keep checkinsCount=0; checking off itinerary stops and adding non-duplicate trip memories increment checkinsCount accurately', async () => {
    const draftTrip = await itineraryRepository.create({
      ownerId: userId,
      title: 'Hoi An Weekend Plan',
      destination: 'Hoi An',
      collaborators: [{ userId, role: 'OWNER', status: 'ACCEPTED' }],
      days: [
        {
          dayNumber: 1,
          items: [
            { id: 'stop-ha-1', name: 'Japanese Covered Bridge', completed: false },
            { id: 'stop-ha-2', name: 'An Bang Beach', completed: false },
          ],
        },
      ],
    });

    const baselineProfile = await gamificationService.getUserProfile(userId);
    expect(baselineProfile.checkinsCount).toBe(0);
    expect(baselineProfile.tripsCount).toBeGreaterThanOrEqual(1);

    // Mark stop-ha-1 as completed AND add 1 memory linked to stop-ha-1 (should dedup as 1 check-in),
    // plus 1 standalone memory on stop-ha-2 (uncompleted) -> total 2 trip check-ins,
    // plus 1 GPS check-in -> total 3 check-ins.
    await itineraryRepository.update(draftTrip.id, {
      days: [
        {
          dayNumber: 1,
          items: [
            { id: 'stop-ha-1', name: 'Japanese Covered Bridge', completed: true },
            { id: 'stop-ha-2', name: 'An Bang Beach', completed: false },
          ],
        },
      ],
    });

    await feedRepository.createMemory(draftTrip.id, {
      authorId: userId,
      authorName: 'Traveler',
      stopId: 'stop-ha-1',
      placeName: 'Japanese Covered Bridge',
      caption: 'Morning lantern walk',
    });

    await feedRepository.createMemory(draftTrip.id, {
      authorId: userId,
      authorName: 'Traveler',
      stopId: 'stop-ha-2',
      placeName: 'An Bang Beach',
      caption: 'Sunset coffee',
    });

    await gamificationRepository.recordCheckin({
      userId,
      landmarkId: 'lm-danang-dragon',
      latitude: 16.0611,
      longitude: 108.2238,
      distanceMeters: 25,
    });

    const updatedProfile = await gamificationService.getUserProfile(userId);
    expect(updatedProfile.checkinsCount).toBe(3);

    const publicProfile = await gamificationService.getPublicTrustProfile(userId, {
      id: userId,
      fullName: 'Traveler',
    });
    expect(publicProfile.checkinsCount).toBe(3);
  });
});
