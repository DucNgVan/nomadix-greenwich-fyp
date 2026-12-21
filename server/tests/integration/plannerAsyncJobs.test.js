const request = require('supertest');
const app = require('../../src/app');

describe('TD-170 TDD RED: Async Long-Running Multi-Agent Planner Jobs API', () => {
  const originalGeminiKey = process.env.GEMINI_API_KEY;

  beforeEach(() => {
    delete process.env.GEMINI_API_KEY;
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({}),
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(() => {
    if (originalGeminiKey) process.env.GEMINI_API_KEY = originalGeminiKey;
  });

  test('RED-TD170-JOB-01: POST /api/v1/places/multi-agent-plan/jobs returns 202 jobId and GET .../jobs/:jobId settles to COMPLETED with survivalKit & packingItems', async () => {
    const createRes = await request(app)
      .post('/api/v1/places/multi-agent-plan/jobs')
      .send({
        city: 'Da Nang',
        daysCount: 2,
        budgetPerPerson: 3500000,
        tripPace: 'BALANCED',
        preferencesNote: 'Vegetarian lunch and minimal backtracking',
      });

    expect(createRes.status).toBe(202);
    expect(createRes.body.success).toBe(true);
    expect(createRes.body.data.jobId).toBeTruthy();

    const jobId = createRes.body.data.jobId;
    let finalBody = null;
    for (let i = 0; i < 60; i += 1) {
      const pollRes = await request(app).get(`/api/v1/places/multi-agent-plan/jobs/${jobId}`);
      expect(pollRes.status).toBe(200);
      finalBody = pollRes.body.data;
      if (finalBody.status === 'COMPLETED' || finalBody.status === 'FAILED') {
        break;
      }
      await new Promise((r) => setTimeout(r, 150));
    }

    expect(finalBody.status).toBe('COMPLETED');
    expect(finalBody.result.days.length).toBeGreaterThanOrEqual(1);
    expect(finalBody.result.survivalKit).toBeTruthy();
    expect(Array.isArray(finalBody.result.packingItems)).toBe(true);
  });
});
