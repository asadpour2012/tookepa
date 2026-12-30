import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import pg from 'pg';

const { Pool } = pg;
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL must be configured before applying the onboarding migration.');
}

const here = dirname(fileURLToPath(import.meta.url));
const migrationPath = resolve(here, '../migrations/app/20261229T1900_add_account_onboarding.sql');
const sql = await readFile(migrationPath, 'utf8');
const pool = new Pool({ connectionString });

try {
  await pool.query(sql);
  process.stdout.write('Account onboarding migration applied successfully.\n');
} finally {
  await pool.end();
}
