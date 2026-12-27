// src/config/env.js
// Centralized environment parsing with safe development defaults (no secrets hardcoded).

const toBool = (value, fallback = false) => {
  if (value === undefined || value === '') return fallback;
  return String(value).toLowerCase() === 'true';
};

const toPositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

export function loadConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV || 'development';
  const databaseUrl = env.DATABASE_URL || '';
  const useMemoryDb = toBool(env.USE_MEMORY_DB, !databaseUrl);

  const allowedOrigins = (env.ALLOWED_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return Object.freeze({
    nodeEnv,
    isProduction: nodeEnv === 'production',
    port: toPositiveInt(env.PORT, 3001),
    logLevel: env.LOG_LEVEL || 'info',
    databaseUrl,
    useMemoryDb,
    allowedOrigins,
    cookieName: 'ccq_session',
    cookieSecure: toBool(env.COOKIE_SECURE, nodeEnv === 'production'),
    sessionTtlHours: toPositiveInt(env.SESSION_TTL_HOURS, 24),
  });
}
