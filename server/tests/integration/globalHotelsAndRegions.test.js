const express = require('express');
const request = require('supertest');

const cacheService = require('../../src/services/cache.service');
const nuiteeProvider = require('../../src/providers/nuitee.provider');
const stayingApiProvider = require('../../src/providers/stayingapi.provider');
const duffelProvider = require('../../src/providers/duffel.provider');
const mockProvider = require('../../src/providers/mock.provider');
const bookingService = require('../../src/services/booking.service');
const PlacesProvider = require('../../src/providers/places.provider');
const PlacesService = require('../../src/services/places.service');
const placeUgcRepository = require('../../src/repositories/placeUgc.repository');
const hotelRoutes = require('../../src/routes/hotel.routes');

describe('TD-182 Phase 1 RED: Global Hotels Inventory, Cache Isolation, Fallback Chain & Yucatan Regional Geocoding', () => {
  const originalFetch = global.fetch;
  const originalEnv = { ...process.env };

  const futureDate = (daysAhead) => {
    const d = new Date(Date.now() + daysAhead * 86400000);
    return d.toISOString().slice(0, 10);
  };

  beforeEach(async () => {
    jest.restoreAllMocks();
    await cacheService.flush();
    process.env = { ...originalEnv };
    global.fetch = jest.fn();
  });

  afterAll(() => {
    global.fetch = originalFetch;
    process.env = originalEnv;
  });

  test('RED-TD182-P1-01: geocodeCity("Yucatán") resolves to Mérida, Yucatán (~20.97, -89.62) instead of Veracruz village, and searchPlacesTiered enriches sparse local hits', async () => {
    const placesProvider = new PlacesProvider();
    const yucatanGeo = await placesProvider.geocodeCity('Yucatán');

    expect(yucatanGeo).toBeTruthy();
    expect(yucatanGeo.countryCode).toBe('MX');
    expect(yucatanGeo.name).toMatch(/M[eé]rida/i);
    // Mérida, Yucatán is near lat ~20.97, lng ~-89.62 (NOT Veracruz ~19.34, -96.36)
    expect(yucatanGeo.lat).toBeGreaterThan(20.5);
    expect(yucatanGeo.lng).toBeGreaterThan(-90.5);
    expect(yucatanGeo.lng).toBeLessThan(-89.0);

    // Explicitly selecting an alternate Mérida should preserve explicit coordinates
    const meridaVenezuela = await placesProvider.geocodeCity('Mérida', 'VE');
    expect(meridaVenezuela.countryCode).toBe('VE');

    // Autocomplete searchGlobalCities("Yucatán") must rank Mérida, Yucatán #1 over Veracruz villages
    const yucatanAutocomplete = await placesProvider.searchGlobalCities('Yucatán', 5);
    expect(yucatanAutocomplete.length).toBeGreaterThan(0);
    expect(yucatanAutocomplete[0].name).toMatch(/M[eé]rida/i);
    expect(yucatanAutocomplete[0].countryCode).toBe('MX');
  });

  test('RED-TD182-P1-02: nuiteeProvider resolves global ISO country codes, retries once by lat/lng when cityName query is empty, preserves quote currency/estimate flag, and avoids ", Vietnam" fallback on foreign cities', async () => {
    process.env.NUITEE_API_KEY = 'test-nuitee-key';

    const requestedUrls = [];
    global.fetch = jest.fn(async (url, opts) => {
      const u = String(url);
      requestedUrls.push({ url: u, method: opts?.method || 'GET', body: opts?.body ? JSON.parse(opts.body) : null });

      if (u.includes('/data/hotels') && u.includes('countryCode=GB') && u.includes('cityName=London')) {
        return {
          ok: true,
          json: async () => ({
            data: [
              {
                id: 'htl-lon-1',
                name: 'The Rosewood London',
                city: 'London',
                country: 'gb',
                stars: 5,
                rating: 9.4,
                latitude: 51.5175,
                longitude: -0.118,
              },
            ],
          }),
        };
      }

      if (u.includes('/data/hotels') && u.includes('cityName=')) {
        // Simulate empty cityName lookup for regional query -> expects 1 bounded geo coordinate retry
        return { ok: true, json: async () => ({ data: [] }) };
      }

      if (u.includes('/data/hotels') && u.includes('latitude=') && u.includes('longitude=')) {
        return {
          ok: true,
          json: async () => ({
            data: [
              {
                id: 'htl-merida-1',
                name: 'Hacienda Xcanatun Merida',
                city: 'Mérida',
                country: 'mx',
                stars: 5,
                rating: 9.5,
                latitude: 21.053,
                longitude: -89.644,
              },
            ],
          }),
        };
      }

      if (u.includes('/hotels/rates')) {
        return {
          ok: true,
          json: async () => ({
            data: [
              {
                hotelId: 'htl-lon-1',
                roomTypes: [
                  {
                    roomTypeId: 'rm-1',
                    offerId: 'off-1',
                    rates: [
                      {
                        name: 'Executive Room',
                        boardName: 'Bed and Breakfast',
                        retailRate: { total: [{ amount: 420, currency: 'GBP' }] },
                      },
                    ],
                  },
                ],
              },
            ],
          }),
        };
      }

      return { ok: true, json: async () => ({ data: [] }) };
    });

    const londonHotels = await nuiteeProvider.searchHotels({
      city: 'London',
      checkIn: futureDate(10),
      checkOut: futureDate(13),
      guests: 2,
      rooms: 1,
      currency: 'GBP',
    });

    expect(londonHotels.length).toBeGreaterThan(0);
    expect(londonHotels[0].name).toBe('The Rosewood London');
    expect(londonHotels[0].currency).toBe('GBP');
    expect(londonHotels[0].address).not.toMatch(/Vietnam/i);
    expect(londonHotels[0].isEstimateOnly).toBe(false);
    expect(londonHotels[0].breakfastIncluded).toBe(true);
    expect(requestedUrls.some((r) => r.url.includes('countryCode=GB') && r.url.includes('cityName=London'))).toBe(true);

    // Regional Yucatán lookup falls back cleanly from empty cityName to MX/Mérida coords
    const yucatanHotels = await nuiteeProvider.searchHotels({
      city: 'Yucatán',
      checkIn: futureDate(10),
      checkOut: futureDate(13),
      guests: 2,
      rooms: 1,
    });
    expect(yucatanHotels.length).toBeGreaterThan(0);
    expect(yucatanHotels[0].name).toBe('Hacienda Xcanatun Merida');
    expect(yucatanHotels[0].isEstimateOnly).toBe(true);
    expect(requestedUrls.some((r) => r.url.includes('latitude=') && r.url.includes('radius=25000'))).toBe(true);
  });

  test('RED-TD182-P1-03: BookingService separates cache by country/coords/currency, continues StayingAPI empty -> Duffel -> global Mock without VN fallback leak', async () => {
    const keyFr = cacheService.getHotelKey({
      city: 'Paris',
      countryCode: 'FR',
      lat: 48.8566,
      lng: 2.3522,
      currency: 'EUR',
      checkIn: futureDate(5),
      checkOut: futureDate(8),
      guests: 2,
      rooms: 1,
    });
    const keyUs = cacheService.getHotelKey({
      city: 'Paris',
      countryCode: 'US',
      lat: 33.6609,
      lng: -95.5555,
      currency: 'USD',
      checkIn: futureDate(5),
      checkOut: futureDate(8),
      guests: 2,
      rooms: 1,
    });
    expect(keyFr).not.toBe(keyUs);

    // Test StayingAPI empty fallback -> continues to Duffel instead of stopping at StayingAPI else branch
    delete process.env.NUITEE_API_KEY;
    process.env.STAYINGAPI_KEY = 'stay-test';
    process.env.DUFFEL_STAYS_API_TOKEN = 'duffel-stays-test';

    jest.spyOn(stayingApiProvider, 'searchHotels').mockResolvedValue([]);
    const duffelSpy = jest.spyOn(duffelProvider, 'searchHotels').mockResolvedValue([
      {
        id: 'duf-lhr-1',
        provider: 'DUFFEL_STAYS',
        name: 'The Savoy London',
        city: 'London',
        countryCode: 'GB',
        address: 'Strand, London WC2R 0EZ',
        starRating: 5,
        reviewScore: 9.6,
        pricePerNight: 650,
        currency: 'GBP',
        coordinates: { lat: 51.51, lng: -0.1204 },
      },
    ]);

    const resDuffel = await bookingService.searchHotels({
      city: 'London',
      countryCode: 'GB',
      checkIn: futureDate(7),
      checkOut: futureDate(10),
      guests: 2,
      rooms: 1,
    });
    expect(duffelSpy).toHaveBeenCalled();
    expect(resDuffel.meta.dataSource).toBe('DUFFEL_STAYS_LIVE');
    expect(resDuffel.hotels[0].name).toBe('The Savoy London');

    // When all external providers return empty, global Mock yields accurate global city hotel (e.g. Seoul) without ", Vietnam"
    await cacheService.flush();
    duffelSpy.mockResolvedValue([]);
    const seoulFallback = await bookingService.searchHotels({
      city: 'Seoul',
      countryCode: 'KR',
      checkIn: futureDate(12),
      checkOut: futureDate(15),
      guests: 2,
      rooms: 1,
    });
    expect(seoulFallback.hotels.length).toBeGreaterThan(0);
    expect(seoulFallback.hotels[0].city).toMatch(/Seoul/i);
    expect(seoulFallback.hotels[0].address).not.toMatch(/Vietnam/i);
    expect(seoulFallback.hotels[0].coordinates.lat).toBeGreaterThan(36);
  });

  test('RED-TD182-P1-04: GET /api/v1/hotels/search accepts countryCode, lat, lng, currency query params and preserves sparse-place tiered enrichment', async () => {
    delete process.env.NUITEE_API_KEY;
    delete process.env.STAYINGAPI_KEY;
    delete process.env.DUFFEL_STAYS_API_TOKEN;
    jest.spyOn(duffelProvider, 'searchHotels').mockResolvedValue([]);

    const app = express();
    app.use(express.json());
    app.use('/api/v1/hotels', hotelRoutes);
    app.use((err, _req, res, _next) => {
      res.status(err.statusCode || 400).json({ success: false, error: { message: err.message } });
    });

    const res = await request(app)
      .get('/api/v1/hotels/search')
      .query({
        city: 'Mérida',
        countryCode: 'MX',
        lat: 20.9754,
        lng: -89.617,
        currency: 'MXN',
        checkIn: futureDate(14),
        checkOut: futureDate(17),
        guests: 2,
        rooms: 1,
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.hotels)).toBe(true);
    expect(res.body.data.hotels.length).toBeGreaterThan(0);

    // Tiered discovery with 1 sparse local hit must still enrich externally instead of returning only 1 place
    jest.spyOn(placeUgcRepository, 'searchCurated').mockReturnValue([
      { id: 'c-sparse-1', name: 'Merida Cathedral', city: 'Mérida', category: 'culture', lat: 20.967, lng: -89.623 },
    ]);
    jest.spyOn(placeUgcRepository, 'searchUgc').mockResolvedValue([]);
    jest.spyOn(placeUgcRepository, 'searchCachedExternal').mockResolvedValue([]);
    jest.spyOn(placeUgcRepository, 'cacheExternalPlace').mockImplementation(async (p) => p);
    const mockProvider = {
      searchPlaces: jest.fn(async () => [
        { id: 'ext-1', name: 'Paseo de Montejo', city: 'Mérida', category: 'landmark', lat: 20.978, lng: -89.618 },
        { id: 'ext-2', name: 'Gran Museo del Mundo Maya', city: 'Mérida', category: 'culture', lat: 21.031, lng: -89.628 },
        { id: 'ext-3', name: 'Mercado Lucas de Gálvez', city: 'Mérida', category: 'food', lat: 20.964, lng: -89.621 },
      ]),
    };
    const ps = new PlacesService({ provider: mockProvider, cache: cacheService });
    const tiered = await ps.searchPlacesTiered({ city: 'Mérida' });
    expect(mockProvider.searchPlaces).toHaveBeenCalled();
    expect(tiered.places.length).toBeGreaterThanOrEqual(3);
  });
});
