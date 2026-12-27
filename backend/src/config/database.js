// src/config/database.js
// Lazy PostgreSQL Pool factory (only imported when USE_MEMORY_DB=false).

export async function createPgPool(databaseUrl) {
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required when USE_MEMORY_DB=false');
  }
  const { default: pg } = await import('pg');
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });

  return pool;
}
