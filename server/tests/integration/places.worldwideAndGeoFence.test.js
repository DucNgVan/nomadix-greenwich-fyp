const PlacesProvider = require('../../src/providers/places.provider');
const PlacesService = require('../../src/services/places.service');
const { runScoutAgent } = require('../../src/agents/planner/scout.agent');
const { geocodeWithMapbox } = require('../../src/agents/planner/discovery.agent');
const { runMultiAgentPlanner } = require('../../src/agents/planner/orchestrator');
const { calculateHaversineDistance } = require('../../src/utils/geo.util');

describe('TD-174 TDD RED: Full 138k+ Global Cities Dataset, Vietnamese Exonyms & Continental Geo-Fence', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = jest.fn(() => Promise.reject(new Error('offline test')));
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  test('RED-TD174-GL-01: PlacesProvider indexes 100k+ worldwide cities & 190+ countries offline, resolves Vietnamese exonyms (Viêng Chăn / Lào / Phnôm Pênh) & filters by countryCode', async () => {
    const provider = new PlacesProvider();

    expect(typeof provider.getWorldCitiesStats).toBe('function');
    const stats = provider.getWorldCitiesStats();
    expect(stats.totalCities).toBeGreaterThanOrEqual(100000);
    expect(stats.totalCountries).toBeGreaterThanOrEqual(190);

    const exonymQueries = ['Viêng Chăn', 'Vieng Chan', 'Viengchan', 'Vientiane', 'Lào'];
    for (const q of exonymQueries) {
      const hits = await provider.searchGlobalCities(q, 10);
      expect(hits.length).toBeGreaterThan(0);
      const hasVientiane = hits.some(
        (c) =>
          /vientiane/i.test(c.name) &&
          c.countryCode === 'LA' &&
          Math.abs(c.lat - 17.9667) < 0.2 &&
          Math.abs(c.lng - 102.6) < 0.2
      );
      expect(hasVientiane).toBe(true);
    }

    const laosByCountry = await provider.searchGlobalCities('', 15, { countryHint: 'LA' });
    expect(laosByCountry.some((c) => /vientiane/i.test(c.name))).toBe(true);
    expect(laosByCountry.some((c) => /luang prabang/i.test(c.name))).toBe(true);
    expect(laosByCountry.every((c) => c.countryCode === 'LA')).toBe(true);

    const phnomPenh = await provider.searchGlobalCities('Phnôm Pênh', 8);
    expect(phnomPenh.some((c) => /phnom penh/i.test(c.name) && c.countryCode === 'KH')).toBe(true);

    const cusco = await provider.searchGlobalCities('Cusco', 8);
    expect(cusco.some((c) => /cusco/i.test(c.name) && c.countryCode === 'PE')).toBe(true);
  });

  test('RED-TD174-GL-02: ScoutAgent, DiscoveryAgent & Orchestrator NEVER let New York (40.7165, -74.0015) coordinates into a Laos/Vientiane itinerary even when tainted in selectedSpots', async () => {
    const vientianeCenter = { lat: 17.9667, lng: 102.6 };
    const mockPlacesService = {
      geocodeCity: jest.fn().mockResolvedValue({
        name: 'Vientiane',
        country: 'Laos',
        countryCode: 'LA',
        ...vientianeCenter,
      }),
      searchPlaces: jest.fn().mockResolvedValue([
        { id: 'la-1', name: 'Pha That Luang', category: 'Culture', lat: 17.9757, lng: 102.6363, rating: 4.8 },
        { id: 'la-2', name: 'Patuxai Monument', category: 'Sights', lat: 17.9707, lng: 102.6186, rating: 4.7 },
        { id: 'la-3', name: 'Wat Si Saket', category: 'Culture', lat: 17.9628, lng: 102.6114, rating: 4.7 },
        { id: 'la-4', name: 'Buddha Park (Xieng Khuan)', category: 'Sights', lat: 17.9125, lng: 102.7654, rating: 4.6 },
        { id: 'la-5', name: 'Mekong Riverside Night Market', category: 'Food', lat: 17.9609, lng: 102.6054, rating: 4.6 },
        { id: 'la-6', name: 'COPE Visitor Centre', category: 'Museum', lat: 17.9593, lng: 102.6177, rating: 4.9 },
      ]),
    };

    const scoutState = {
      input: {
        city: 'Viêng Chăn',
        country: 'Laos',
        daysCount: 2,
        selectedSpots: [
          {
            id: 'spot-viengchan-shop-2',
            name: 'Viengchan Artisan Craft & Souvenir Lane',
            category: 'Shopping',
            lat: 40.7165,
            lng: -74.0015,
          },
          {
            id: 'spot-patuxai',
            name: 'Patuxai Monument',
            category: 'Sights',
            lat: 17.9707,
            lng: 102.6186,
          },
        ],
      },
    };

    const scoutCandidates = await runScoutAgent(scoutState, { placesService: mockPlacesService });

    expect(scoutState.cityCenter).toMatchObject({ lat: 17.9667, lng: 102.6 });
    expect(scoutCandidates.length).toBeGreaterThanOrEqual(4);
    for (const c of scoutCandidates) {
      const distKm = calculateHaversineDistance(vientianeCenter, { lat: c.lat, lng: c.lng });
      expect(distKm).toBeLessThanOrEqual(45);
      expect(Math.abs(c.lat - 40.7165)).toBeGreaterThan(1);
    }

    const plan = await runMultiAgentPlanner(
      {
        city: 'Viêng Chăn',
        country: 'Laos',
        daysCount: 2,
        selectedSpots: scoutState.input.selectedSpots,
      },
      { placesService: mockPlacesService }
    );

    const allItems = (plan.days || []).flatMap((d) => d.items || []);
    expect(allItems.length).toBeGreaterThanOrEqual(4);
    for (const item of allItems) {
      const distKm = calculateHaversineDistance(vientianeCenter, { lat: item.lat, lng: item.lng });
      expect(distKm).toBeLessThanOrEqual(45);
    }

    // Verify Mapbox geocoder passes proximity when cityCenter is supplied
    const origToken = process.env.MAPBOX_ACCESS_TOKEN;
    process.env.MAPBOX_ACCESS_TOKEN = 'pk.test_token';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ features: [{ center: [102.6114, 17.9628], place_name: 'Wat Si Saket, Vientiane' }] }),
    });
    try {
      await geocodeWithMapbox('Wat Si Saket', 'Vientiane', vientianeCenter);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('proximity=102.6%2C17.9667'),
        expect.any(Object)
      );
    } finally {
      process.env.MAPBOX_ACCESS_TOKEN = origToken;
    }
  });
});
