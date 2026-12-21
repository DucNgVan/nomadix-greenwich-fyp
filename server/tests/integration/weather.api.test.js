const request = require('supertest');
const app = require('../../src/app');

describe('Integration Test: GET /api/v1/weather/forecast', () => {
  beforeEach(() => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        current: { temperature_2m: 28, relative_humidity_2m: 68, weather_code: 0 },
        daily: {
          time: ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'],
          weather_code: [0, 1, 2, 61],
          temperature_2m_max: [29, 30, 28, 26],
          temperature_2m_min: [23, 24, 23, 22],
        },
      }),
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('RED-WTH-03: should return 200 OK with verified current weather and 4-day forecast', async () => {
    const res = await request(app)
      .get('/api/v1/weather/forecast')
      .query({ lat: 16.0544, lng: 108.2022, city: 'Da Nang' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toBeDefined();
    expect(res.body.data.city).toBe('Da Nang');
    expect(res.body.data.temp).toBeDefined();
    expect(Array.isArray(res.body.data.forecast)).toBe(true);
    expect(res.body.data.forecast.length).toBeGreaterThanOrEqual(4);
  });
});
