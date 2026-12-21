/**
 * FILE: scripts/run-database-setup.ts
 * PURPOSE: Creates the database tables and loads the starter careers (live Supabase mode).
 * USED BY: npm run db:setup
 *
 * HOW TO CHANGE (quick edits):
 *  - To change the tables -> supabase/migrations/001_initial.sql.
 *  - To change starter careers -> packages/shared/starter-careers.data.ts.
 */
import 'reflect-metadata';
import { Database } from '../apps/api/src/database/database.js';
import { config, validateConfig } from '../apps/api/src/config/config.js';
validateConfig();
const db = new Database();
try {
  await db.init();
  if (config.mode === 'supabase') {
    await db.migrate();
    await db.seed(false);
  }
  console.log(
    'Schema and 42 starter career profiles are ready. No live staff accounts were created.',
  );
} finally {
  await db.close();
}
