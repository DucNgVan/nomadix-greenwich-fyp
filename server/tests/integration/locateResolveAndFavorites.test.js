const request = require('supertest');
const app = require('../../src/app');
const { generateAccessToken } = require('../../src/services/token.service');
const placeUgcRepository = require('../../src/repositories/placeUgc.repository');
const favoritePlacesRepository = require('../../src/repositories/favoritePlaces.repository');

describe('TDD RED: Explore Locate Photo Resolution (UGC -> Locate) & Favorite Places Persistence', () => {
  const userToken = generateAccessToken({
    userId: 'usr-loc-fav-01',
    email: 'traveler@nomadix.app',
    fullName: 'Nguyen Van Duc',
    role: 'traveler',
  });

  beforeEach(() => {
    if (typeof favoritePlacesRepository?.clearMemory === 'function') {
      favoritePlacesRepository.clearMemory();
    }
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({}),
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('RED-LOC-BE-01: GET /api/v1/places/resolve prioritizes traveler-contributed verifiedPhotos when present, and falls back to Locate photos when uncontributed', async () => {
    await placeUgcRepository.recordAnonymousVerifiedPoi({
      name: 'Dragon Bridge',
      city: 'Da Nang',
      category: 'Sights',
      lat: 16.0611,
      lng: 108.227,
      photoUrl: 'https://pub-f221d1e71c7047498ed6f79267e39802.r2.dev/ugc/dragon-night.jpg',
    });

    const ugcRes = await request(app)
      .get('/api/v1/places/resolve')
      .query({ name: 'Dragon Bridge', city: 'Da Nang' });

    expect(ugcRes.status).toBe(200);
    expect(ugcRes.body.success).toBe(true);
    expect(ugcRes.body.data.place.name).toMatch(/Dragon Bridge/i);
    expect(ugcRes.body.data.photos[0].source).toBe('USER_CONTRIBUTED');
    expect(ugcRes.body.data.photos[0].url).toContain('dragon-night.jpg');

    const fallbackRes = await request(app)
      .get('/api/v1/places/resolve')
      .query({ name: 'Golden Bridge Ba Na', city: 'Da Nang' });

    expect(fallbackRes.status).toBe(200);
    expect(fallbackRes.body.data.photos.length).toBeGreaterThan(0);
    expect(fallbackRes.body.data.photos[0].source).toBe('LOCATE');
  });

  test('RED-LOC-BE-02: /api/v1/places/favorites requires auth, toggles saved places cleanly without duplicates, and filters by city', async () => {
    const unauth = await request(app).get('/api/v1/places/favorites');
    expect(unauth.status).toBe(401);

    const placePayload = {
      name: 'Senso-ji Temple',
      city: 'Tokyo',
      country: 'Japan',
      category: 'Culture',
      lat: 35.7148,
      lng: 139.7967,
      imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/43/Sensoji_2023.jpg/640px-Sensoji_2023.jpg',
      source: 'LOCATE',
    };

    const addRes = await request(app)
      .post('/api/v1/places/favorites/toggle')
      .set('Authorization', `Bearer ${userToken}`)
      .send(placePayload);

    expect(addRes.status).toBe(200);
    expect(addRes.body.data.favorited).toBe(true);

    // Second place in Da Nang
    await request(app)
      .post('/api/v1/places/favorites/toggle')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        name: 'My Khe Beach',
        city: 'Da Nang',
        category: 'Beach',
        lat: 16.0595,
        lng: 108.2465,
      });

    const allRes = await request(app)
      .get('/api/v1/places/favorites')
      .set('Authorization', `Bearer ${userToken}`);
    expect(allRes.status).toBe(200);
    expect(allRes.body.data.favorites.length).toBe(2);

    const tokyoOnly = await request(app)
      .get('/api/v1/places/favorites')
      .query({ city: 'Tokyo' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(tokyoOnly.status).toBe(200);
    expect(tokyoOnly.body.data.favorites.length).toBe(1);
    expect(tokyoOnly.body.data.favorites[0].name).toBe('Senso-ji Temple');

    // Second toggle removes it cleanly
    const removeRes = await request(app)
      .post('/api/v1/places/favorites/toggle')
      .set('Authorization', `Bearer ${userToken}`)
      .send(placePayload);
    expect(removeRes.status).toBe(200);
    expect(removeRes.body.data.favorited).toBe(false);
  });
});
