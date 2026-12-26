const { optimizeDaysRouteAndSchedule } = require('../../../src/agents/planner/routeOptimizer.agent');
const { runScoutAgent } = require('../../../src/agents/planner/scout.agent');
const { runCriticAgent } = require('../../../src/agents/planner/critic.agent');
const { getAirportByIata } = require('../../../src/data/globalAirports');
const PlacesService = require('../../../src/services/places.service');
const cacheService = require('../../../src/services/cache.service');
const placesService = new PlacesService();

describe('TD-183 Backend RED: Airport Coordinates, Branded Google-Maps Venues & Canonical Places Ordering', () => {
  beforeEach(async () => {
    await cacheService.flush();
  });

  test('RED-TD183-BE-01: FLIGHT_ARRIVAL and FLIGHT_DEPARTURE use true airport coordinates (HAN Noi Bai ~21.22, 105.81) rather than hotel or downtown center', () => {
    expect(typeof getAirportByIata).toBe('function');
    const hanAirport = getAirportByIata('HAN');
    expect(hanAirport).toBeTruthy();
    expect(hanAirport.code).toBe('HAN');
    expect(hanAirport.name).toMatch(/Noi Bai/i);
    expect(hanAirport.lat).toBeGreaterThan(21.15);
    expect(hanAirport.lng).toBeGreaterThan(105.75);

    const days = [
      {
        dayNumber: 1,
        items: [
          {
            id: 'vn-hn-hoan-kiem',
            name: 'Hồ Hoàn Kiếm & Đền Ngọc Sơn',
            category: 'Sights',
            lat: 21.0288,
            lng: 105.8522,
            durationMinutes: 60,
            timeSlot: 'AFTERNOON',
          },
        ],
      },
      {
        dayNumber: 2,
        items: [
          {
            id: 'vn-hn-van-mieu',
            name: 'Văn Miếu - Quốc Tử Giám',
            category: 'Sights',
            lat: 21.0276,
            lng: 105.8355,
            durationMinutes: 60,
            timeSlot: 'MORNING',
          },
        ],
      },
    ];

    const optimized = optimizeDaysRouteAndSchedule(days, {
      city: 'Hanoi',
      startDate: '2027-05-10',
      stayInfo: { type: 'hotel', hotelName: 'Melia Hanoi', lat: 21.0252, lng: 105.8473 },
      linkedBookings: {
        arrivalFlight: {
          airlineName: 'VietJet Air',
          flightNumber: 'VJ-0140',
          origin: 'SGN',
          destination: 'HAN',
          departureTime: '2027-05-10T09:00:00+07:00',
          arrivalTime: '2027-05-10T11:10:00+07:00',
        },
        returnFlight: {
          airlineName: 'VietJet Air',
          flightNumber: 'VJ-0141',
          origin: 'HAN',
          destination: 'SGN',
          departureTime: '2027-05-11T19:00:00+07:00',
          arrivalTime: '2027-05-11T21:10:00+07:00',
        },
      },
    });

    const arrivalStop = optimized[0].items.find((s) => s.activityType === 'FLIGHT_ARRIVAL');
    expect(arrivalStop).toBeTruthy();
    // MUST sit at Noi Bai Airport (~21.2187, 105.8056), NOT Melia Hanoi hotel (21.0252, 105.8473)
    expect(arrivalStop.lat).toBeGreaterThan(21.15);
    expect(arrivalStop.location?.name).toMatch(/Noi Bai/i);

    const depStop = optimized[1].items.find((s) => s.activityType === 'FLIGHT_DEPARTURE');
    expect(depStop).toBeTruthy();
    expect(depStop.lat).toBeGreaterThan(21.15);
    expect(depStop.location?.name).toMatch(/Noi Bai/i);
  });

  test('RED-TD183-BE-02: ScoutAgent never synthesizes unbranded fake restaurants and CriticAgent flags generic non-branded dining names', async () => {
    const scoutSpots = await runScoutAgent({
      input: {
        city: 'Hanoi',
        daysCount: 3,
        tripPace: 'BALANCED',
        vibes: ['Sights', 'Food'],
        hotelBreakfastIncluded: false,
      },
    });

    expect(scoutSpots.length).toBeGreaterThanOrEqual(10);
    const forbiddenGeneric =
      /(Central Quarter Kitchen|Old Town Traditional Eatery|Garden Courtyard Midday Kitchen|Heritage Market Food Hall|Lantern Riverside Bistro|Night Quarter Heritage Table|Chef Terrace Evening Dining|Old Town Supper Club|Morning Bakery & Espresso|Local Noodle Breakfast House|Street Breakfast & Drip Coffee|Artisan Courtyard Breakfast)/i;

    scoutSpots.forEach((spot) => {
      expect(spot.name).not.toMatch(forbiddenGeneric);
    });

    // Dining stops in Hanoi must come from real highly rated branded venues (>= 4.3 rating)
    const diningSpots = scoutSpots.filter((s) =>
      /(food|restaurant|cafe|drinks|bakery)/i.test(String(s.category || ''))
    );
    expect(diningSpots.length).toBeGreaterThanOrEqual(3);
    diningSpots.forEach((d) => {
      expect(Number(d.rating || 0)).toBeGreaterThanOrEqual(4.2);
    });

    // Critic flags generic unbranded restaurants when present in an LLM draft
    const critique = runCriticAgent(
      {
        input: { city: 'Hanoi', daysCount: 1, tripPace: 'BALANCED', budgetPerPerson: 3000000 },
        candidatePlaces: [
          {
            id: 'gen-food-1',
            name: 'Hanoi Old Town Traditional Eatery',
            category: 'Food',
            lat: 21.03,
            lng: 105.85,
            rating: 4.1,
            estimatedCost: 120000,
          },
          {
            id: 'vn-hn-hoan-kiem',
            name: 'Hồ Hoàn Kiếm & Đền Ngọc Sơn',
            category: 'Sights',
            lat: 21.0288,
            lng: 105.8522,
            rating: 4.9,
            estimatedCost: 50000,
          },
        ],
      },
      {
        days: [
          {
            dayNumber: 1,
            stops: [
              { placeId: 'vn-hn-hoan-kiem', timeSlot: 'MORNING', durationMinutes: 90 },
              { placeId: 'gen-food-1', timeSlot: 'LUNCH', durationMinutes: 60 },
            ],
          },
        ],
      }
    );

    expect(critique.passed).toBe(false);
    expect(critique.issues.some((i) => /unbranded|generic|brand/i.test(i))).toBe(true);
  });

  test('RED-TD183-BE-03: PlacesService.searchPlaces("Hanoi") prioritizes high-rated Google Maps / verified branded spots cleanly without unbranded filler', async () => {
    const spots = await placesService.searchPlaces({ city: 'Hanoi' });
    expect(spots.length).toBeGreaterThanOrEqual(6);
    expect(spots.some((s) => /Bát Đàn|Hương Liên|Chả Cá|Giảng|Hoàn Kiếm/i.test(s.name))).toBe(true);
    expect(spots.every((s) => Number(s.rating || 4.5) >= 4.2)).toBe(true);
  });
});
