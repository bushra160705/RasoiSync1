import dns from 'node:dns';
import dotenv from 'dotenv';
import pg from 'pg';

dns.setDefaultResultOrder('ipv4first');
dotenv.config({ override: true });

const { Pool } = pg;

let poolInstance = null;
let schemaPromise = null;

export function getPool() {
  const rawUrl = (process.env.DATABASE_URL || '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .replace(/[\r\n\s]+/g, '');
  if (!rawUrl) {
    throw new Error('DATABASE_URL environment variable is not configured.');
  }

  if (!poolInstance) {
    const dbUrl = new URL(rawUrl);
    poolInstance = new Pool({
      host: dbUrl.hostname,
      port: Number(dbUrl.port) || 5432,
      user: decodeURIComponent(dbUrl.username),
      password: decodeURIComponent(dbUrl.password),
      database: dbUrl.pathname.replace(/^\//, ''),
      ssl: {
        rejectUnauthorized: false,
      },
      max: 10,
      idleTimeoutMillis: 30000,
    });
  }

  return poolInstance;
}

export async function ensureSchema() {
  if (!schemaPromise) {
    const pool = getPool();
    schemaPromise = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS meal_plans (
          id SERIAL PRIMARY KEY,
          recipe_title TEXT NOT NULL,
          matched_ingredients JSONB NOT NULL DEFAULT '[]'::jsonb,
          missing_ingredients JSONB NOT NULL DEFAULT '[]'::jsonb,
          cook_time_mins INTEGER NOT NULL,
          dietary_tag TEXT NOT NULL,
          day_of_week TEXT NOT NULL,
          estimated_savings_inr INTEGER NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'Planned',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS shopping_list (
          id SERIAL PRIMARY KEY,
          ingredient_name TEXT NOT NULL,
          recipe_source TEXT NOT NULL DEFAULT 'Pantry Plan',
          bought BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }

  return schemaPromise;
}
