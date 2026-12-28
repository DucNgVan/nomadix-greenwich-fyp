const fs = require('fs');
const path = require('path');

describe('TD-184 Backend RED: Render GOOGLE_PLACES_API_KEY Sync & Fail-Safe Places Resilience', () => {
  const rootDir = path.resolve(__dirname, '../../../../');
  const originalKey = process.env.GOOGLE_PLACES_API_KEY;
  const originalFetch = global.fetch;

  afterEach(() => {
    if (originalKey === undefined) delete process.env.GOOGLE_PLACES_API_KEY;
    else process.env.GOOGLE_PLACES_API_KEY = originalKey;
    global.fetch = originalFetch;
    jest.resetModules();
  });

  test('RED-TD184-PLACES-CONFIG-01: render.yaml declares GOOGLE_PLACES_API_KEY (sync:false, no secret literal) solely under nomadix-api backend and not on frontend', () => {
    const renderYaml = fs.readFileSync(path.join(rootDir, 'render.yaml'), 'utf8');
    const backendMatch = renderYaml.match(/name:\s*nomadix-api[\s\S]*?(?=\n\s*-\s*type:|$)/);
    const webMatch = renderYaml.match(/name:\s*nomadix-web[\s\S]*$/);

    expect(backendMatch).toBeTruthy();
    const backendSection = backendMatch[0];
    const webSection = webMatch ? webMatch[0] : '';

    const keyOccurrences = backendSection.match(/key:\s*GOOGLE_PLACES_API_KEY\b/g) || [];
    expect(keyOccurrences).toHaveLength(1);
    expect(backendSection).toMatch(/key:\s*GOOGLE_PLACES_API_KEY[\s\S]{0,80}sync:\s*false/);
    expect(backendSection).not.toMatch(/key:\s*GOOGLE_PLACES_API_KEY[\s\S]{0,80}value:/);
    expect(webSection).not.toMatch(/GOOGLE_PLACES_API_KEY/);

    const rootEnvExample = fs.readFileSync(path.join(rootDir, '.env.example'), 'utf8');
    expect(rootEnvExample).toMatch(/GOOGLE_PLACES_API_KEY=/);

    const webEnvExample = fs.readFileSync(path.join(rootDir, 'web', '.env.example'), 'utf8');
    const clientEnvExample = fs.readFileSync(path.join(rootDir, 'client', '.env.example'), 'utf8');
    expect(webEnvExample).not.toMatch(/GOOGLE_PLACES_API_KEY/);
    expect(clientEnvExample).not.toMatch(/GOOGLE_PLACES_API_KEY/);
  });

  test('RED-TD184-PLACES-CONFIG-02: PlacesService & GooglePlacesProvider cleanly serve curated Hanoi venues when GOOGLE_PLACES_API_KEY is unset or Google returns 429', async () => {
    // Case A: API key missing
    delete process.env.GOOGLE_PLACES_API_KEY;
    jest.resetModules();
    let PlacesService = require('../../../src/services/places.service');
    let googleProvider = require('../../../src/providers/google.provider');

    const unsetGoogleRes = await googleProvider.searchCityPlaces({ city: 'Hanoi' });
    expect(Array.isArray(unsetGoogleRes)).toBe(true);
    expect(unsetGoogleRes).toHaveLength(0);

    const svcWithoutKey = new PlacesService();
    const hanoiWithoutKey = await svcWithoutKey.searchPlaces({ city: 'Hanoi' });
    expect(hanoiWithoutKey.length).toBeGreaterThanOrEqual(6);
    expect(hanoiWithoutKey.some((p) => /Bát Đàn|Hương Liên|Văn Miếu|Hoàn Kiếm/i.test(p.name))).toBe(true);

    // Case B: API key present, upstream Google returns HTTP 429 Too Many Requests
    process.env.GOOGLE_PLACES_API_KEY = 'test-key-td184';
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ error: { message: 'Quota exceeded' } }),
      text: async () => 'Quota exceeded',
    });
    jest.resetModules();
    PlacesService = require('../../../src/services/places.service');
    googleProvider = require('../../../src/providers/google.provider');

    const throttledGoogleRes = await googleProvider.searchCityPlaces({ city: 'Hanoi' });
    expect(throttledGoogleRes).toEqual([]);

    const svc429 = new PlacesService();
    const hanoi429 = await svc429.searchPlaces({ city: 'Hanoi' });
    expect(hanoi429.length).toBeGreaterThanOrEqual(6);
    expect(hanoi429.some((p) => /Bát Đàn|Hương Liên|Văn Miếu|Hoàn Kiếm/i.test(p.name))).toBe(true);
  });
});
