/**
 * @file src/config/env.ts
 * @description Centralised, strictly-typed environment configuration.
 *
 * Reads from `process.env` (populated by dotenv in server.ts) and exposes a
 * single frozen config object used throughout the application.  Any missing
 * required variable causes an immediate startup failure with a clear message.
 */

import { config as loadDotenv } from 'dotenv';
import path from 'node:path';

// Load .env from project root before anything else references process.env
loadDotenv({ path: path.resolve(__dirname, '../../.env') });

// ─── Helper ───────────────────────────────────────────────────────────────────

/**
 * Reads an environment variable and throws if it is absent / empty.
 * @param key   The `process.env` key to read.
 * @param fallback  Optional default value (makes the variable optional).
 */
function required(key: string, fallback?: string): string {
  const raw = process.env[key]?.trim();
  const value = raw && raw !== '' ? raw : fallback;
  if (value === undefined || value === '') {
    throw new Error(
      `[Config] Missing required environment variable: "${key}". ` +
        `Copy .env.example → .env and supply a value.`
    );
  }
  return value;
}

function optionalInt(key: string, fallback: number): number {
  const raw = process.env[key]?.trim();
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) throw new Error(`[Config] "${key}" must be an integer.`);
  return parsed;
}

function optionalBool(key: string, fallback: boolean): boolean {
  const raw = process.env[key]?.trim();
  if (!raw) return fallback;
  return raw.toLowerCase() === 'true' || raw === '1';
}

const isServerless = Boolean(process.env['VERCEL']);

// Support DATABASE_URL / POSTGRES_URL (e.g. Vercel Supabase integration) as fallback when DB_HOST isn't set
const connUrlStr = (process.env['DATABASE_URL'] || process.env['POSTGRES_URL'] || '').trim();
let urlParsed: URL | null = null;
if (connUrlStr) {
  try {
    urlParsed = new URL(connUrlStr);
  } catch {
    urlParsed = null;
  }
}

const resolvedDbHost = required('DB_HOST', urlParsed?.hostname || 'localhost');
const isSupabaseHost =
  resolvedDbHost.includes('supabase.com') || resolvedDbHost.includes('supabase.co');
const rawDbPort = optionalInt(
  'DB_PORT',
  urlParsed?.port ? Number.parseInt(urlParsed.port, 10) : 5432
);
// On Vercel Serverless, automatically upgrade Supabase Session Pooler (port 5432, 15-client cap)
// to Supabase Transaction Pooler (port 6543, 200+ clients) to prevent EMAXCONNSESSION errors.
const resolvedDbPort =
  isServerless && resolvedDbHost.includes('pooler.supabase.com') && rawDbPort === 5432
    ? 6543
    : rawDbPort;

// ─── Exported Config Object ───────────────────────────────────────────────────

export const config = Object.freeze({
  /** Runtime environment */
  env: (process.env['NODE_ENV']?.trim() ?? 'development') as
    | 'development'
    | 'production'
    | 'test',

  /** HTTP server */
  port: optionalInt('PORT', 8000),
  apiBasePath: process.env['API_BASE_PATH']?.trim() || '/api',
  apiVersion: process.env['API_VERSION']?.trim() || 'v1',

  /** CORS — comma-separated origins */
  allowedOrigins: (process.env['ALLOWED_ORIGINS'] ?? 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim()),

  /** Rate limiting */
  rateLimit: {
    windowMs: optionalInt('RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000), // 15 min
    max: optionalInt('RATE_LIMIT_MAX', 1000),
  },

  /** PostgreSQL connection pool */
  db: {
    host: resolvedDbHost,
    port: resolvedDbPort,
    name: required('DB_NAME', urlParsed?.pathname ? urlParsed.pathname.replace(/^\//, '') : 'aquastat_db'),
    user: required('DB_USER', urlParsed?.username ? decodeURIComponent(urlParsed.username) : 'aquastat_user'),
    password: required('DB_PASSWORD', urlParsed?.password ? decodeURIComponent(urlParsed.password) : 'password'),
    poolMin: isServerless ? 0 : optionalInt('DB_POOL_MIN', 2),
    poolMax: isServerless ? Math.min(optionalInt('DB_POOL_MAX', 6), 8) : optionalInt('DB_POOL_MAX', 20),
    idleTimeoutMs: isServerless ? 10_000 : optionalInt('DB_IDLE_TIMEOUT_MS', 30_000),
    connectionTimeoutMs: optionalInt('DB_CONNECTION_TIMEOUT_MS', isServerless ? 25_000 : 10_000),
    ssl: optionalBool('DB_SSL', isSupabaseHost),
  },

  /** Logging */
  logging: {
    level: process.env['LOG_LEVEL'] ?? 'debug',
    dir: process.env['LOG_DIR'] ?? './logs',
  },

  /** Shorthand for production check */
  isProduction: process.env['NODE_ENV'] === 'production',
});

export type AppConfig = typeof config;
