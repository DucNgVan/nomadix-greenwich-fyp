const { runCriticAgent } = require('../../../src/agents/planner/critic.agent');
const { runMultiAgentPlanner } = require('../../../src/agents/planner/orchestrator');

describe('TD-179 TDD RED: 3 Meals Per Day (Breakfast, Lunch, Dinner) & Hotel Breakfast Prompt Integration', () => {
  const buildRichVientianePool = () => [
    // 3 Breakfast / Morning dining venues
    { id: 'vte-bf-1', name: 'Joma Bakery & Morning Breakfast', category: 'food', lat: 17.9652, lng: 102.6095, rating: 4.7, bestTimeToVisit: 'BREAKFAST', estimatedCost: 85000, isIndoor: true },
    { id: 'vte-bf-2', name: 'Naked Espresso & Lao Pho Breakfast', category: 'food', lat: 17.9678, lng: 102.6132, rating: 4.6, bestTimeToVisit: 'BREAKFAST', estimatedCost: 75000, isIndoor: true },
    { id: 'vte-bf-3', name: 'Comma Coffee & Warm Croissant', category: 'food', lat: 17.9631, lng: 102.6151, rating: 4.6, bestTimeToVisit: 'BREAKFAST', estimatedCost: 80000, isIndoor: true },
    // 3 Lunch restaurants
    { id: 'vte-ln-1', name: 'Khop Chai Deu Kitchen', category: 'restaurant', lat: 17.9665, lng: 102.6075, rating: 4.6, bestTimeToVisit: 'LUNCH', estimatedCost: 160000, isIndoor: true },
    { id: 'vte-ln-2', name: 'Nang Kham Bang Noodle House', category: 'restaurant', lat: 17.9692, lng: 102.6122, rating: 4.7, bestTimeToVisit: 'LUNCH', estimatedCost: 110000, isIndoor: true },
    { id: 'vte-ln-3', name: 'Tyson Riverfront Bistro', category: 'restaurant', lat: 17.9615, lng: 102.6041, rating: 4.5, bestTimeToVisit: 'LUNCH', estimatedCost: 180000, isIndoor: true },
    // 3 Dinner restaurants
    { id: 'vte-dn-1', name: 'Kualao Heritage Restaurant', category: 'restaurant', lat: 17.9672, lng: 102.6088, rating: 4.8, bestTimeToVisit: 'DINNER', estimatedCost: 260000, isIndoor: true },
    { id: 'vte-dn-2', name: 'Tamnak Lao Royal Dining', category: 'restaurant', lat: 17.9711, lng: 102.6172, rating: 4.7, bestTimeToVisit: 'DINNER', estimatedCost: 240000, isIndoor: true },
    { id: 'vte-dn-3', name: 'Makphet Culinary Bistro', category: 'restaurant', lat: 17.9718, lng: 102.6225, rating: 4.8, bestTimeToVisit: 'DINNER', estimatedCost: 210000, isIndoor: true },
    // 9 Sightseeing / Culture / Nature landmarks
    { id: 'vte-sg-1', name: 'Pha That Luang Stupa', category: 'landmark', lat: 17.9765, lng: 102.6365, rating: 4.8, bestTimeToVisit: 'MORNING', estimatedCost: 50000, isIndoor: false },
    { id: 'vte-sg-2', name: 'Patuxai Victory Monument', category: 'landmark', lat: 17.9708, lng: 102.6186, rating: 4.7, bestTimeToVisit: 'SUNSET', estimatedCost: 30000, isIndoor: false },
    { id: 'vte-sg-3', name: 'Wat Si Saket Monastery', category: 'culture', lat: 17.9622, lng: 102.6113, rating: 4.7, bestTimeToVisit: 'MORNING', estimatedCost: 40000, isIndoor: true },
    { id: 'vte-sg-4', name: 'Haw Phra Kaew Museum', category: 'museum', lat: 17.9613, lng: 102.6116, rating: 4.6, bestTimeToVisit: 'AFTERNOON', estimatedCost: 40000, isIndoor: true },
    { id: 'vte-sg-5', name: 'COPE Visitor Centre', category: 'museum', lat: 17.9598, lng: 102.6202, rating: 4.9, bestTimeToVisit: 'AFTERNOON', estimatedCost: 0, isIndoor: true },
    { id: 'vte-sg-6', name: 'Wat That Luang Tai Sanctuary', category: 'culture', lat: 17.9741, lng: 102.6341, rating: 4.6, bestTimeToVisit: 'MORNING', estimatedCost: 20000, isIndoor: true },
    { id: 'vte-sg-7', name: 'That Dam Black Stupa', category: 'landmark', lat: 17.9658, lng: 102.6101, rating: 4.5, bestTimeToVisit: 'AFTERNOON', estimatedCost: 0, isIndoor: false },
    { id: 'vte-sg-8', name: 'Buddha Park Xieng Khuan', category: 'attraction', lat: 17.9125, lng: 102.7652, rating: 4.7, bestTimeToVisit: 'SUNSET', estimatedCost: 60000, isIndoor: false },
    { id: 'vte-sg-9', name: 'Chao Anouvong Night Market Walk', category: 'nightlife', lat: 17.9619, lng: 102.6024, rating: 4.6, bestTimeToVisit: 'EVENING', estimatedCost: 0, isIndoor: false },
  ];

  test('RED-TD179-BE-01: When hotelBreakfastIncluded=false, Critic allows & enforces 3 interleaved meals (BREAKFAST + LUNCH + DINNER), and ALGORITHMIC_FALLBACK outputs all 3 meals daily across 3 days', async () => {
    const candidates = buildRichVientianePool();
    const state = {
      input: {
        city: 'Vientiane',
        country: 'Laos',
        daysCount: 1,
        tripPace: 'BALANCED',
        hotelBreakfastIncluded: false,
      },
      candidatePlaces: candidates,
      weatherForecast: [{ dayNumber: 1, condition: 'Sunny', isRainy: false }],
      budgetPlan: { totalBudget: 4000000 },
    };

    // Valid 3-meal day ordered along a clean geographical corridor MUST PASS Critic
    const validThreeMealDraft = {
      tripTitle: 'Vientiane Full 3-Meal Day',
      days: [
        {
          dayNumber: 1,
          theme: 'Mekong Flavors & Landmarks',
          stops: [
            { placeId: 'vte-bf-1', timeSlot: 'BREAKFAST', durationMinutes: 50 },
            { placeId: 'vte-sg-3', timeSlot: 'MORNING', durationMinutes: 75 },
            { placeId: 'vte-ln-2', timeSlot: 'LUNCH', durationMinutes: 70 },
            { placeId: 'vte-sg-2', timeSlot: 'AFTERNOON', durationMinutes: 70 },
            { placeId: 'vte-dn-3', timeSlot: 'DINNER', durationMinutes: 85 },
          ],
        },
      ],
    };

    const validCritique = runCriticAgent(state, validThreeMealDraft);
    expect(validCritique.issues).toEqual([]);
    expect(validCritique.passed).toBe(true);

    // Draft missing Breakfast & Dinner MUST FAIL Critic when candidate pool has breakfast/dinner places
    const incompleteMealsDraft = {
      tripTitle: 'Vientiane Missing Breakfast & Dinner',
      days: [
        {
          dayNumber: 1,
          theme: 'Only Lunch',
          stops: [
            { placeId: 'vte-sg-1', timeSlot: 'MORNING', durationMinutes: 90 },
            { placeId: 'vte-ln-1', timeSlot: 'LUNCH', durationMinutes: 75 },
            { placeId: 'vte-sg-4', timeSlot: 'AFTERNOON', durationMinutes: 75 },
            { placeId: 'vte-sg-2', timeSlot: 'SUNSET', durationMinutes: 60 },
          ],
        },
      ],
    };
    const missingCritique = runCriticAgent(state, incompleteMealsDraft);
    expect(missingCritique.passed).toBe(false);
    expect(missingCritique.issues.some((i) => /BREAKFAST/i.test(i))).toBe(true);
    expect(missingCritique.issues.some((i) => /DINNER/i.test(i))).toBe(true);

    // Fallback mode (offline/no LLM) across 3 days MUST schedule BREAKFAST + LUNCH + DINNER every day
    const fallbackPlan = await runMultiAgentPlanner(
      {
        city: 'Vientiane',
        country: 'Laos',
        daysCount: 3,
        tripPace: 'BALANCED',
        hotelBreakfastIncluded: false,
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
          throw new Error('Offline fallback');
        },
      }
    );

    expect(fallbackPlan.days).toHaveLength(3);
    for (const day of fallbackPlan.days) {
      const slots = (day.items || []).map((i) => i.timeSlot);
      expect(slots).toContain('BREAKFAST');
      expect(slots).toContain('LUNCH');
      expect(slots).toContain('DINNER');
    }
  });

  test('RED-TD179-BE-02: When hotelBreakfastIncluded=true, each day starts with Breakfast at the assigned hotel (07:30, 0 cost, isHotelMeal=true) + Lunch + Dinner outside', async () => {
    const candidates = buildRichVientianePool();
    const planWithHotelBf = await runMultiAgentPlanner(
      {
        city: 'Vientiane',
        country: 'Laos',
        daysCount: 2,
        tripPace: 'BALANCED',
        stayInfo: {
          name: 'Settha Palace Vientiane',
          lat: 17.968,
          lng: 102.611,
        },
        hotelBreakfastIncluded: true,
      },
      {
        bypassCache: true,
        scoutFn: async () => candidates,
        weatherFn: async () => [
          { dayNumber: 1, condition: 'Sunny', isRainy: false },
          { dayNumber: 2, condition: 'Sunny', isRainy: false },
        ],
        llmClient: async () => {
          throw new Error('Offline fallback');
        },
      }
    );

    expect(planWithHotelBf.days).toHaveLength(2);
    for (const day of planWithHotelBf.days) {
      const items = day.items || [];
      expect(items.length).toBeGreaterThanOrEqual(4);
      const firstStop = items[0];
      expect(firstStop.timeSlot).toBe('BREAKFAST');
      expect(firstStop.isHotelMeal).toBe(true);
      expect(firstStop.estimatedCost).toBe(0);
      expect(firstStop.name).toMatch(/Settha Palace Vientiane/i);
      expect(firstStop.startTime).toBe('07:30');
      expect(items.some((i) => i.timeSlot === 'LUNCH')).toBe(true);
      expect(items.some((i) => i.timeSlot === 'DINNER')).toBe(true);
    }
  });
});
