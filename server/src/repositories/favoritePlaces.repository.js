const crypto = require('crypto');

function normalizeKeyPart(val) {
  return String(val || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildPlaceKey(place = {}) {
  const citySlug = normalizeKeyPart(place.city || 'global') || 'global';
  const nameSlug = normalizeKeyPart(place.name || place.title || place.id || 'spot');
  if (nameSlug) {
    return `${citySlug}::${nameSlug}`.slice(0, 175);
  }
  const lat = Number.isFinite(Number(place.lat)) ? Number(place.lat).toFixed(3) : '0';
  const lng = Number.isFinite(Number(place.lng)) ? Number(place.lng).toFixed(3) : '0';
  return `${citySlug}::${lat},${lng}`.slice(0, 175);
}

function rowToFavorite(row) {
  if (!row) return null;
  const meta = row.metadata && typeof row.metadata === 'object' ? row.metadata : {};
  return {
    id: row.id,
    userId: row.user_id ?? row.userId,
    placeKey: row.place_key ?? row.placeKey,
    name: row.name,
    city: row.city || '',
    country: row.country || '',
    category: row.category || 'Sights',
    address: row.address || '',
    lat: row.lat !== null && row.lat !== undefined ? Number(row.lat) : null,
    lng: row.lng !== null && row.lng !== undefined ? Number(row.lng) : null,
    imageUrl: row.image_url ?? row.imageUrl ?? null,
    image: row.image_url ?? row.imageUrl ?? null,
    source: row.source || 'LOCATE',
    metadata: meta,
    createdAt: row.created_at ?? row.createdAt,
  };
}

class FavoritePlacesRepository {
  constructor(pgPool = null) {
    this.pool = pgPool;
    this.schemaEnsured = false;
    this.memoryByUser = new Map();
  }

  setPool(pgPool) {
    this.pool = pgPool || null;
    this.schemaEnsured = false;
  }

  clearMemory() {
    this.memoryByUser.clear();
  }

  hasRealPool() {
    return Boolean(this.pool && !this.pool.isEmbeddedFallback);
  }

  async ensureSchema() {
    if (!this.hasRealPool() || this.schemaEnsured) return;
    try {
      await this.pool.query(`
        CREATE TABLE IF NOT EXISTS user_favorite_places (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id VARCHAR(64) NOT NULL,
          place_key VARCHAR(180) NOT NULL,
          name TEXT NOT NULL,
          city VARCHAR(120),
          country VARCHAR(120),
          category VARCHAR(64) NOT NULL DEFAULT 'Sights',
          address TEXT,
          lat DOUBLE PRECISION,
          lng DOUBLE PRECISION,
          image_url TEXT,
          source VARCHAR(64) NOT NULL DEFAULT 'LOCATE',
          metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
          created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT uq_user_favorite_place UNIQUE (user_id, place_key)
        );
        CREATE INDEX IF NOT EXISTS idx_user_favorite_places_user ON user_favorite_places(user_id, created_at DESC);
      `);
      this.schemaEnsured = true;
    } catch (_) {}
  }

  async listFavorites(userId, { city = '' } = {}) {
    const uid = String(userId || '').trim();
    if (!uid) return [];
    const cleanCity = normalizeKeyPart(city);

    if (this.hasRealPool()) {
      try {
        await this.ensureSchema();
        const res = await this.pool.query(
          `SELECT id, user_id, place_key, name, city, country, category, address, lat, lng, image_url, source, metadata, created_at
           FROM user_favorite_places
           WHERE user_id = $1
           ORDER BY created_at DESC`,
          [uid]
        );
        const mapped = (res.rows || []).map(rowToFavorite);
        return cleanCity
          ? mapped.filter((f) => normalizeKeyPart(f.city).includes(cleanCity) || cleanCity.includes(normalizeKeyPart(f.city)))
          : mapped;
      } catch (_) {}
    }

    const list = this.memoryByUser.get(uid) || [];
    return cleanCity
      ? list.filter((f) => {
          const fc = normalizeKeyPart(f.city);
          return fc && (fc.includes(cleanCity) || cleanCity.includes(fc));
        })
      : [...list];
  }

  async toggleFavorite(userId, payload = {}) {
    const uid = String(userId || '').trim();
    const name = String(payload.name || payload.title || '').trim();
    if (!uid || !name) {
      const err = new Error('Favorite place name is required');
      err.code = 'VALIDATION_ERROR';
      err.statusCode = 400;
      throw err;
    }

    const placeKey = payload.placeKey || buildPlaceKey({ ...payload, name });
    const record = {
      id: payload.id || crypto.randomUUID(),
      userId: uid,
      placeKey,
      name,
      city: String(payload.city || '').trim(),
      country: String(payload.country || '').trim(),
      category: String(payload.category || 'Sights').trim(),
      address: String(payload.address || '').trim(),
      lat: Number.isFinite(Number(payload.lat)) ? Number(payload.lat) : null,
      lng: Number.isFinite(Number(payload.lng)) ? Number(payload.lng) : null,
      imageUrl: payload.imageUrl || payload.image || null,
      source: String(payload.source || 'LOCATE').trim(),
      metadata: payload.metadata && typeof payload.metadata === 'object' ? payload.metadata : {},
      createdAt: new Date().toISOString(),
    };

    if (this.hasRealPool()) {
      try {
        await this.ensureSchema();
        const existing = await this.pool.query(
          `SELECT id FROM user_favorite_places WHERE user_id = $1 AND place_key = $2`,
          [uid, placeKey]
        );
        if (existing.rows && existing.rows.length > 0) {
          await this.pool.query(
            `DELETE FROM user_favorite_places WHERE user_id = $1 AND place_key = $2`,
            [uid, placeKey]
          );
          const favorites = await this.listFavorites(uid);
          return { favorited: false, favorite: null, favorites };
        }
        const inserted = await this.pool.query(
          `INSERT INTO user_favorite_places (
            id, user_id, place_key, name, city, country, category, address, lat, lng, image_url, source, metadata
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
          RETURNING *`,
          [
            crypto.randomUUID(),
            uid,
            placeKey,
            record.name,
            record.city,
            record.country,
            record.category,
            record.address,
            record.lat,
            record.lng,
            record.imageUrl,
            record.source,
            JSON.stringify(record.metadata),
          ]
        );
        const favorites = await this.listFavorites(uid);
        return {
          favorited: true,
          favorite: rowToFavorite(inserted.rows[0]),
          favorites,
        };
      } catch (_) {}
    }

    const list = this.memoryByUser.get(uid) || [];
    const existingIdx = list.findIndex((item) => item.placeKey === placeKey || item.id === payload.id);
    if (existingIdx >= 0) {
      list.splice(existingIdx, 1);
      this.memoryByUser.set(uid, list);
      return { favorited: false, favorite: null, favorites: [...list] };
    }
    const created = { ...record, image: record.imageUrl };
    list.unshift(created);
    this.memoryByUser.set(uid, list);
    return { favorited: true, favorite: created, favorites: [...list] };
  }

  async removeFavorite(userId, idOrKey) {
    const uid = String(userId || '').trim();
    const target = String(idOrKey || '').trim();
    if (!uid || !target) return { removed: false, favorites: [] };

    if (this.hasRealPool()) {
      try {
        await this.ensureSchema();
        const del = await this.pool.query(
          `DELETE FROM user_favorite_places WHERE user_id = $1 AND (id::text = $2 OR place_key = $2)`,
          [uid, target]
        );
        const favorites = await this.listFavorites(uid);
        return { removed: (del.rowCount || 0) > 0, favorites };
      } catch (_) {}
    }

    const list = this.memoryByUser.get(uid) || [];
    const next = list.filter((item) => item.id !== target && item.placeKey !== target);
    const removed = next.length !== list.length;
    this.memoryByUser.set(uid, next);
    return { removed, favorites: next };
  }
}

const instance = new FavoritePlacesRepository();
instance.buildPlaceKey = buildPlaceKey;
module.exports = instance;
