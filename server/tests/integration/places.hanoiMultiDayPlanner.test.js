const PlacesProvider = require('../../src/providers/places.provider');
const { runScoutAgent } = require('../../src/agents/planner/scout.agent');
const { runMultiAgentPlanner } = require('../../src/agents/planner/orchestrator');

describe('TD-172 TDD RED: Global City Disambiguation & Multi-Day Must-Include Planner Expansion', () => {
  const originalFetch = global.fetch;
  const originalGeminiKey = process.env.GEMINI_API_KEY;

  beforeEach(() => {
    delete process.env.GEMINI_API_KEY;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    if (originalGeminiKey !== undefined) {
      process.env.GEMINI_API_KEY = originalGeminiKey;
    } else {
      delete process.env.GEMINI_API_KEY;
    }
    jest.restoreAllMocks();
  });

  test('RED-TD172-HN-01: geocodeCity & searchGlobalCities prioritize real major cities over 0-population namesakes worldwide (Hà Nội, Paris, Springfield)', async () => {
    global.fetch = jest.fn().mockImplementation(async (url) => {
      const u = String(url);
      if (u.includes('geocoding-api.open-meteo.com')) {
        if (u.includes('H%C3%A0') || u.includes('Ha')) {
          return {
            ok: true,
            json: async () => ({
              results: [
                {
                  id: 999001,
                  name: 'Hà Nội',
                  latitude: 20.47366,
                  longitude: 106.02292,
                  country: 'Vietnam',
                  country_code: 'VN',
                  admin1: 'Ninh Binh',
                  population: 0,
                },
                {
                  id: 1581130,
                  name: 'Hanoi',
                  latitude: 21.0285,
                  longitude: 105.8542,
                  country: 'Vietnam',
                  country_code: 'VN',
                  admin1: 'Hanoi',
                  population: 8246600,
                },
              ],
            }),
          };
        }
        if (u.toLowerCase().includes('paris')) {
          return {
            ok: true,
            json: async () => ({
              results: [
                {
                  id: 888001,
                  name: 'Paris',
                  latitude: 33.6609,
                  longitude: -95.5555,
                  country: 'United States',
                  country_code: 'US',
                  admin1: 'Texas',
                  population: 24476,
                },
                {
                  id: 2988507,
                  name: 'Paris',
                  latitude: 48.8534,
                  longitude: 2.3488,
                  country: 'France',
                  country_code: 'FR',
                  admin1: 'Île-de-France',
                  population: 2138551,
                },
              ],
            }),
          };
        }
        // Unlisted international city disambiguation by highest population
        return {
          ok: true,
          json: async () => ({
            results: [
              {
                id: 777001,
                name: 'Springfield',
                latitude: 44.0462,
                longitude: -123.022,
                country: 'United States',
                country_code: 'US',
                admin1: 'Oregon',
                population: 0,
              },
              {
                id: 777002,
                name: 'Springfield',
                latitude: 37.2089,
                longitude: -93.2923,
                country: 'United States',
                country_code: 'US',
                admin1: 'Missouri',
                population: 169176,
              },
            ],
          }),
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    });

    const provider = new PlacesProvider();

    const hnGeo = await provider.geocodeCity('Hà Nội');
    expect(hnGeo).toBeTruthy();
    expect(hnGeo.lat).toBeCloseTo(21.0285, 1);
    expect(hnGeo.lng).toBeCloseTo(105.8542, 1);

    const parisGeo = await provider.geocodeCity('Paris');
    expect(parisGeo).toBeTruthy();
    expect(parisGeo.countryCode).toBe('FR');
    expect(parisGeo.lat).toBeCloseTo(48.85, 1);

    // Unlisted global city must pick populated center over 0-population namesake
    const springfieldGeo = await provider.geocodeCity('Springfield');
    expect(springfieldGeo).toBeTruthy();
    expect(springfieldGeo.lat).toBeCloseTo(37.2089, 1);
    expect(springfieldGeo.population).toBeGreaterThan(100000);
  });

  test('RED-TD172-HN-02: 3-day Hà Nội plan with 4 must-include spots scouts >= 12 spots and outputs >= 9 stops across 3 days (never locked to 4)', async () => {
    global.fetch = jest.fn().mockImplementation(async (url) => {
      const u = String(url);
      if (u.includes('geocoding-api.open-meteo.com')) {
        // Simulate buggy Open-Meteo ordering where Ninh Binh 0-pop hamlet appears first
        return {
          ok: true,
          json: async () => ({
            results: [
              {
                id: 999001,
                name: 'Hà Nội',
                latitude: 20.47366,
                longitude: 106.02292,
                country: 'Vietnam',
                country_code: 'VN',
                admin1: 'Ninh Binh',
                population: 0,
              },
            ],
          }),
        };
      }
      return { ok: false, status: 503, json: async () => ({}) };
    });

    const selected4 = [
      { id: 'wiz-hn-1', name: 'Hoan Kiem Lake', lat: 21.0288, lng: 105.8522 },
      { id: 'wiz-hn-2', name: 'Temple of Literature', lat: 21.0276, lng: 105.8355 },
      { id: 'wiz-hn-3', name: 'Ho Chi Minh Mausoleum', lat: 21.0369, lng: 105.8347 },
      { id: 'wiz-hn-4', name: 'Hanoi Old Quarter', lat: 21.0341, lng: 105.8516 },
    ];

    const scoutState = {
      input: {
        city: 'Hà Nội',
        daysCount: 3,
        selectedSpots: selected4,
      },
    };
    const scouted = await runScoutAgent(scoutState);
    expect(scoutState.cityCenter.lat).toBeCloseTo(21.0285, 1);
    expect(scouted.length).toBeGreaterThanOrEqual(12);

    const plan = await runMultiAgentPlanner(
      {
        city: 'Hà Nội',
        daysCount: 3,
        tripPace: 'BALANCED',
        budgetPerPerson: 4500000,
        selectedSpots: selected4,
      },
      { bypassCache: true }
    );

    expect(plan.days).toHaveLength(3);
    const totalStops = plan.days.reduce((sum, d) => sum + (d.items?.length || 0), 0);
    expect(totalStops).toBeGreaterThanOrEqual(9);
    const allNames = plan.days.flatMap((d) => d.items.map((it) => it.name));
    expect(allNames).toEqual(
      expect.arrayContaining(['Hoan Kiem Lake', 'Temple of Literature', 'Ho Chi Minh Mausoleum', 'Hanoi Old Quarter'])
    );
  });

  test('RED-TD172-HN-03: llm.client DEFAULT_MODELS must not contain decommissioned gemini-2.0-flash', () => {
    const fs = require('fs');
    const path = require('path');
    const src = fs.readFileSync(
      path.resolve(__dirname, '../../src/agents/planner/llm.client.js'),
      'utf8'
    );
    expect(src).not.toMatch(/gemini-2\.0-flash/);
  });
});
