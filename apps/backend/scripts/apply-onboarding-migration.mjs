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
const migrationPaths = [
  '../migrations/app/20261229T1900_add_account_onboarding.sql',
  '../migrations/app/20261230T1200_add_user_goal_description.sql',
];
const pool = new Pool({ connectionString });

try {
  for (const relativePath of migrationPaths) {
    const migrationPath = resolve(here, relativePath);
    const sql = await readFile(migrationPath, 'utf8');
    await pool.query(sql);
    process.stdout.write(`Applied ${relativePath.split('/').at(-1)} successfully.\n`);
  }
} finally {
  await pool.end();
}
