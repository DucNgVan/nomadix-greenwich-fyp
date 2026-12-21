const { callGeminiJson, DEFAULT_MAX_OUTPUT_TOKENS, DEFAULT_THINKING_BUDGET } = require('../../../src/agents/planner/llm.client');
const { runDiscoveryAgent } = require('../../../src/agents/planner/discovery.agent');
const { runScoutAgent } = require('../../../src/agents/planner/scout.agent');
const { runBudgetAgent } = require('../../../src/agents/planner/budget.agent');
const { runWeatherAgent } = require('../../../src/agents/planner/weather.agent');
const { runCriticAgent } = require('../../../src/agents/planner/critic.agent');
const { runMultiAgentPlanner } = require('../../../src/agents/planner/orchestrator');
const { optimizeDaysRouteAndSchedule } = require('../../../src/agents/planner/routeOptimizer.agent');

describe('TD-170 TDD RED: Perfectionist Multi-Pass AI Travel Planner Architecture', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('RED-TD170-BE-01: llm.client enforces high maxOutputTokens (>= 16384), Gemini 2.5 thinkingBudget, strips thinkingConfig on fallback retry, and returns token telemetry', async () => {
    expect(DEFAULT_MAX_OUTPUT_TOKENS).toBeGreaterThanOrEqual(16384);
    expect(DEFAULT_THINKING_BUDGET).toBeGreaterThanOrEqual(4096);

    const originalKey = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = 'test-gemini-key';

    const recordedBodies = [];
    const fetchSpy = jest.spyOn(global, 'fetch').mockImplementation(async (_url, init) => {
      const parsedBody = JSON.parse(init.body);
      recordedBodies.push(parsedBody);
      // Simulate older model rejecting thinkingConfig on call 1, succeeding on call 2
      if (recordedBodies.length === 1) {
        return {
          ok: false,
          status: 400,
          text: async () => JSON.stringify({ error: { message: 'thinkingConfig not supported' } }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          usageMetadata: {
            promptTokenCount: 1200,
            candidatesTokenCount: 3400,
            thoughtsTokenCount: 2100,
          },
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify({ tripTitle: 'Da Nang Luxe', days: [], tips: [] }) }],
              },
            },
          ],
        }),
      };
    });

    try {
      const res = await callGeminiJson({
        systemPrompt: 'Test system',
        userPrompt: 'Test user',
        includeTelemetry: true,
      });

      expect(fetchSpy).toHaveBeenCalledTimes(2);
      expect(recordedBodies[0].generationConfig.maxOutputTokens).toBeGreaterThanOrEqual(16384);
      expect(recordedBodies[0].generationConfig.thinkingConfig?.thinkingBudget).toBeGreaterThanOrEqual(4096);
      expect(recordedBodies[1].generationConfig.thinkingConfig).toBeUndefined();
      expect(res._llmMeta).toEqual(
        expect.objectContaining({
          outputTokens: 3400,
          thinkingTokens: 2100,
        })
      );
    } finally {
      if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = originalKey;
    }
  });

  test('RED-TD170-BE-02: Discovery & Scout filter out stray outlier coordinates (> 45km from cityCenter), retain rich candidate roles up to 36 spots, and extract dietary rules from preferencesNote', async () => {
    const cityCenter = { lat: 16.0544, lng: 108.2022 }; // Da Nang
    const llmMock = jest.fn().mockResolvedValue({
      places: [
        {
          name: 'Valid Coastal Shrine',
          category: 'Sights',
          address: 'Son Tra, Da Nang',
          lat: 16.1003,
          lng: 108.2775,
          rating: 4.9,
          rankScore: 9.7,
          bestTimeToVisit: 'MORNING',
          openingHours: '06:00-21:00',
          recommendedDurationMinutes: 90,
          estimatedCost: 50000,
          isIndoor: false,
        },
        {
          name: 'Wrong-City Stray Outlier',
          category: 'Sights',
          address: 'Hanoi Old Quarter',
          lat: 21.0285,
          lng: 105.8542, // > 600km from Da Nang!
          rating: 4.8,
          rankScore: 9.5,
          bestTimeToVisit: 'MORNING',
          recommendedDurationMinutes: 90,
          isIndoor: false,
        },
      ],
    });

    const discovered = await runDiscoveryAgent(
      {
        cityCenter,
        input: {
          city: 'Da Nang',
          daysCount: 3,
          vibes: ['Food', 'Culture'],
          preferencesNote: 'Vegetarian only, no seafood, avoid steep stairs for elderly parents',
          selectedSpots: [],
        },
      },
      { llmClient: llmMock, geocodeFn: async () => null }
    );

    expect(discovered.some((p) => p.name === 'Valid Coastal Shrine')).toBe(true);
    expect(discovered.some((p) => p.name === 'Wrong-City Stray Outlier')).toBe(false);

    // Check Scout preserves larger candidate pool (>28 up to 36) & dietaryConstraints
    const fakeService = {
      geocodeCity: async () => cityCenter,
      searchPlacesTiered: async () => ({
        places: Array.from({ length: 34 }, (_, i) => ({
          id: `tiered-${i + 1}`,
          name: `Spot ${i + 1}`,
          category: i % 3 === 0 ? 'Museum' : 'Sights',
          lat: 16.05 + (i % 6) * 0.004,
          lng: 108.2 + Math.floor(i / 6) * 0.004,
          rating: 4.6,
          isIndoor: i % 3 === 0,
        })),
      }),
      searchPlaces: async () => [],
    };
    const state = {
      input: {
        city: 'Da Nang',
        daysCount: 4,
        preferencesNote: 'Vegetarian only, no seafood',
        selectedSpots: [],
      },
    };
    const scouted = await runScoutAgent(state, { placesService: fakeService, discoveryFn: async () => discovered });
    expect(scouted.length).toBeGreaterThan(28);
    expect(scouted.length).toBeLessThanOrEqual(36);
    expect(state.parsedPreferences?.dietaryRestrictions).toEqual(
      expect.arrayContaining(['vegetarian', 'no_seafood'])
    );
  });

  test('RED-TD170-BE-03: BudgetAgent & WeatherAgent provide itemized category ledger allocation and seasonal weather/clothing advisories', async () => {
    const budget = runBudgetAgent({
      input: { budgetPerPerson: 5000000, daysCount: 4, travelersCount: 2, travelMode: 'group' },
    });

    expect(budget.allocation).toEqual(
      expect.objectContaining({
        diningAndCoffee: expect.any(Number),
        sightseeingAndTickets: expect.any(Number),
        localTransit: expect.any(Number),
        accommodationReserve: expect.any(Number),
        contingencyBuffer: expect.any(Number),
      })
    );
    expect(Array.isArray(budget.savingTips)).toBe(true);
    expect(budget.savingTips.length).toBeGreaterThanOrEqual(1);

    const weather = await runWeatherAgent(
      { input: { city: 'Da Nang', daysCount: 3, startDate: '2026-11-10' } },
      {
        service: {
          getForecast: async () => ({
            forecast: [
              { day: 'Day 1', condition: 'Heavy Rain', temp: '24°C' },
              { day: 'Day 2', condition: 'Sunny', temp: '31°C' },
            ],
          }),
        },
      }
    );
    expect(weather[0].clothingAdvice).toEqual(expect.any(String));
    expect(weather[0].rainRiskLevel).toBe('HIGH');
  });

  test('RED-TD170-BE-04: Critic enforces openingHours windows, mustInclude spots, city bounding radius, and dietary rules across up to 4 auto-repair passes', async () => {
    const cityCenter = { lat: 16.0544, lng: 108.2022 };
    const candidates = [
      {
        id: 'must-museum',
        name: 'Cham Sculpture Museum',
        category: 'Culture',
        lat: 16.0608,
        lng: 108.2234,
        openingHours: '07:00-11:30, 13:30-17:00',
        bestTimeToVisit: 'AFTERNOON',
        recommendedDurationMinutes: 90,
        estimatedCost: 60000,
        isIndoor: true,
        mustInclude: true,
      },
      {
        id: 'night-market',
        name: 'Helio Night Market',
        category: 'Drinks',
        lat: 16.0345,
        lng: 108.2248,
        openingHours: '17:30-22:30',
        bestTimeToVisit: 'EVENING',
        recommendedDurationMinutes: 90,
        estimatedCost: 120000,
        isIndoor: false,
      },
      {
        id: 'seafood-grill',
        name: 'Be Man Seafood',
        category: 'Food',
        lat: 16.0715,
        lng: 108.2485,
        bestTimeToVisit: 'DINNER',
        estimatedCost: 300000,
        isIndoor: true,
      },
      {
        id: 'vegan-bistro',
        name: 'An Lac Tam Vegetarian Bistro',
        category: 'Food',
        lat: 16.058,
        lng: 108.219,
        openingHours: '09:00-21:00',
        bestTimeToVisit: 'LUNCH',
        recommendedDurationMinutes: 60,
        estimatedCost: 110000,
        isIndoor: true,
      },
    ];

    // Bad draft: misses mustInclude ('must-museum'), puts 17:30-only night market in LUNCH, picks seafood for vegetarian
    const badCritique = runCriticAgent(
      {
        cityCenter,
        parsedPreferences: { dietaryRestrictions: ['vegetarian', 'no_seafood'] },
        input: {
          city: 'Da Nang',
          daysCount: 1,
          tripPace: 'BALANCED',
          preferencesNote: 'Vegetarian only, no seafood',
          selectedSpots: [{ id: 'must-museum', name: 'Cham Sculpture Museum' }],
        },
        candidatePlaces: candidates,
        budgetPlan: { totalBudget: 2000000 },
        weatherForecast: [{ dayNumber: 1, isRainy: false }],
      },
      {
        tripTitle: 'Bad Draft',
        days: [
          {
            dayNumber: 1,
            stops: [
              { placeId: 'night-market', timeSlot: 'LUNCH', durationMinutes: 90, estimatedCost: 120000 },
              { placeId: 'seafood-grill', timeSlot: 'DINNER', durationMinutes: 60, estimatedCost: 300000 },
            ],
          },
        ],
      }
    );

    expect(badCritique.passed).toBe(false);
    expect(badCritique.issues.some((m) => /Cham Sculpture Museum|mustInclude/i.test(m))).toBe(true);
    expect(badCritique.issues.some((m) => /Helio Night Market|opening/i.test(m))).toBe(true);
    expect(badCritique.issues.some((m) => /Be Man Seafood|vegetarian|seafood|dietary/i.test(m))).toBe(true);

    // Orchestrator must iterate up to 4 attempts until fixed
    let synthCall = 0;
    const mockLlm = jest.fn().mockImplementation(async () => {
      synthCall += 1;
      if (synthCall < 3) {
        return {
          tripTitle: `Draft V${synthCall}`,
          days: [
            {
              dayNumber: 1,
              theme: 'Incomplete Draft',
              stops: [
                { placeId: 'night-market', timeSlot: 'LUNCH', durationMinutes: 90, estimatedCost: 120000 },
                { placeId: 'seafood-grill', timeSlot: 'DINNER', durationMinutes: 60, estimatedCost: 300000 },
              ],
            },
          ],
          tips: [],
        };
      }
      return {
        tripTitle: 'Da Nang Vegetarian Heritage Perfection',
        days: [
          {
            dayNumber: 1,
            theme: 'Vegetarian Culture & Night Market',
            stops: [
              { placeId: 'vegan-bistro', timeSlot: 'LUNCH', durationMinutes: 60, estimatedCost: 110000 },
              { placeId: 'must-museum', timeSlot: 'AFTERNOON', durationMinutes: 90, estimatedCost: 60000 },
              { placeId: 'night-market', timeSlot: 'EVENING', durationMinutes: 90, estimatedCost: 120000 },
            ],
          },
        ],
        tips: ['Enjoy vegetarian lunch before museum visit.'],
      };
    });

    const plan = await runMultiAgentPlanner(
      {
        city: 'Da Nang',
        daysCount: 1,
        tripPace: 'BALANCED',
        budgetPerPerson: 2000000,
        preferencesNote: 'Vegetarian only, no seafood',
        selectedSpots: [{ id: 'must-museum', name: 'Cham Sculpture Museum' }],
        cityCoords: cityCenter,
      },
      {
        bypassCache: true,
        scoutFn: async (s) => {
          s.cityCenter = cityCenter;
          s.parsedPreferences = { dietaryRestrictions: ['vegetarian', 'no_seafood'] };
          return candidates;
        },
        weatherFn: async () => [{ dayNumber: 1, condition: 'Sunny', temp: '28°C', isRainy: false }],
        llmClient: mockLlm,
      }
    );

    expect(synthCall).toBeGreaterThanOrEqual(3);
    expect(plan.source).toBe('MULTI_AGENT_AI');
    expect(plan.critique.passed).toBe(true);
    expect(plan.days[0].items.some((i) => i.id === 'must-museum')).toBe(true);
  });

  test('RED-TD170-BE-05: enricher.agent + routeOptimizer add indoor rainyFallback, insiderTip, survivalKit, packingItems, and estimatedFareVnd on transit legs', async () => {
    const { runEnricherAgent } = require('../../../src/agents/planner/enricher.agent');

    const enriched = await runEnricherAgent(
      {
        input: { city: 'Da Nang', daysCount: 2, budgetPerPerson: 3000000, vibes: ['Beach', 'Food'] },
        candidatePlaces: [
          { id: 'beach-1', name: 'My Khe Beach', category: 'Beach', lat: 16.059, lng: 108.246, isIndoor: false },
          { id: 'indoor-1', name: 'Cham Museum', category: 'Museum', lat: 16.0608, lng: 108.2234, isIndoor: true },
        ],
        weatherForecast: [{ dayNumber: 1, condition: 'Rain', isRainy: true }],
        days: [
          {
            dayNumber: 1,
            items: [
              { id: 'beach-1', name: 'My Khe Beach', category: 'Beach', lat: 16.059, lng: 108.246, isIndoor: false },
            ],
          },
        ],
      },
      { llmClient: jest.fn().mockRejectedValue(new Error('offline deterministic enrich fallback')) }
    );

    expect(enriched.days[0].items[0].rainyFallback).toEqual(
      expect.objectContaining({
        name: 'Cham Museum',
        isIndoor: true,
      })
    );
    expect(enriched.days[0].items[0].insiderTip).toEqual(expect.any(String));
    expect(enriched.survivalKit).toEqual(
      expect.objectContaining({
        transportGuide: expect.any(String),
        connectivityAndPayment: expect.any(String),
        scamAndSafetyAlerts: expect.any(Array),
      })
    );
    expect(Array.isArray(enriched.packingItems)).toBe(true);
    expect(enriched.packingItems.length).toBeGreaterThanOrEqual(4);

    const routed = optimizeDaysRouteAndSchedule(
      [
        {
          dayNumber: 1,
          items: [
            { id: 's1', name: 'Stop 1', lat: 16.05, lng: 108.2, timeSlot: 'MORNING' },
            { id: 's2', name: 'Stop 2', lat: 16.09, lng: 108.26, timeSlot: 'AFTERNOON' },
          ],
        },
      ],
      { city: 'Da Nang', tripPace: 'BALANCED' }
    );
    expect(routed[0].items[0].transitToNext.estimatedFareVnd).toBeGreaterThan(0);
  });
});
