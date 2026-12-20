/**
 * TD-169: Create user_favorite_places table for Explore Locate Favorite Places -> Profile & Plan Wizard reuse.
 */
exports.up = async function up(knex) {
  await knex.raw(`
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
};

exports.down = async function down(knex) {
  await knex.raw('DROP TABLE IF EXISTS user_favorite_places CASCADE;');
};
