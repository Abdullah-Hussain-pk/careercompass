/**
 * FILE: apps/api/src/config/config.ts
 * PURPOSE: Reads environment variables (.env) into one `config` object and validates them at start-up.
 * USED BY: main.ts, auth.service.ts, database.ts, access middleware, scripts/*.ts.
 *
 * HOW TO CHANGE (quick edits):
 *  - To change the server port, demo/supabase mode, allowed website origin or cookie security -> edit the matching variable in the .env file (names are in .env.example).
 *  - To add a new setting -> add a line to `config` below and a variable to .env.example.
 *  - To change start-up safety rules (for example allow production in demo mode) -> edit `validateConfig`.
 */
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
/** All settings, read once from the .env file. Other files import `config`. */
const rawOrigin = process.env.FRONTEND_URL || process.env.WEB_ORIGIN || 'http://localhost:5174';
const allowedOrigins = rawOrigin
  .split(',')
  .map((item) => item.trim().replace(/\/+$/, ''))
  .filter(Boolean);
const rawSameSite = (process.env.COOKIE_SAMESITE ?? 'lax').toLowerCase();
const sameSite: 'lax' | 'none' | 'strict' =
  rawSameSite === 'none' || rawSameSite === 'strict' ? rawSameSite : 'lax';

export const config = {
  mode: process.env.APP_MODE ?? 'demo',
  port: Number(process.env.PORT ?? 3000),
  origin: allowedOrigins[0] ?? 'http://localhost:5174',
  allowedOrigins,
  secret: process.env.JWT_SECRET || randomBytes(48).toString('hex'),
  dataDir: process.env.DEMO_DATA_DIR ?? '.data/demo',
  supabaseUrl: process.env.SUPABASE_URL ?? '',
  anonKey: process.env.SUPABASE_ANON_KEY ?? '',
  serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
  databaseUrl: process.env.DATABASE_URL ?? '',
  secure: process.env.COOKIE_SECURE === 'true',
  sameSite,
  production: process.env.NODE_ENV === 'production',
  // CHANGE HERE: host/port where the separate chatbot TCP socket server listens.
  chatbotHost: process.env.CHATBOT_HOST ?? '127.0.0.1',
  chatbotPort: Number(process.env.CHATBOT_PORT ?? 5000),
};
/** Stops the server at start-up if the .env settings are unsafe or incomplete. */
export function validateConfig() {
  if (!['demo', 'supabase'].includes(config.mode))
    throw new Error('APP_MODE must be demo or supabase.');
  if (config.production && (config.mode === 'demo' || !config.secure))
    throw new Error('Production requires Supabase mode and secure cookies over HTTPS.');
  if (
    config.mode === 'supabase' &&
    (!config.supabaseUrl.startsWith('https://') ||
      !config.anonKey ||
      !config.serviceKey ||
      !config.databaseUrl)
  )
    throw new Error('Configure Supabase URL, anon key, service-role key and DATABASE_URL.');
}
