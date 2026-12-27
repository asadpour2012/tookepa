import { readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Pool } from 'pg';

const connectionString = process.env.TEST_DATABASE_URL;
if (!connectionString) {
  throw new Error('TEST_DATABASE_URL_REQUIRED');
}

const url = new URL(connectionString);
if (
  !['localhost', '127.0.0.1', '::1'].includes(url.hostname) ||
  url.pathname !== '/tookepa_integration_test'
) {
  throw new Error('REFUSING_NON_EPHEMERAL_TEST_DATABASE');
}

const repositoryRoot = process.cwd();
const migrationRoot = resolve(repositoryRoot, 'apps/backend/migrations/app');
const contractTypes = await readFile(
  resolve(repositoryRoot, 'apps/backend/src/prisma/contract.d.ts'),
  'utf8',
);
const contractHash = contractTypes.match(/StorageHashBase<'([0-9a-f]{64})'>/)?.[1];
if (!contractHash) throw new Error('CURRENT_CONTRACT_HASH_NOT_FOUND');

const refs = JSON.parse(await readFile(resolve(migrationRoot, 'refs/db.json'), 'utf8')) as {
  hash?: string;
};
if (!refs.hash) throw new Error('DATABASE_BASELINE_HASH_NOT_FOUND');

const matchingMigrations: Array<{ name: string; from: string; to: string }> = [];
for (const name of await readdir(migrationRoot)) {
  const migrationPath = resolve(migrationRoot, name, 'migration.json');
  try {
    const migration = JSON.parse(await readFile(migrationPath, 'utf8')) as {
      from?: string;
      to?: string;
    };
    if (migration.to === contractHash) {
      matchingMigrations.push({
        name,
        from: migration.from ?? '',
        to: migration.to,
      });
    }
  } catch {
    // The refs directory and non-migration entries do not contain migration.json.
  }
}
if (matchingMigrations.length !== 1) {
  throw new Error('EXPECTED_ONE_MIGRATION_FOR_CURRENT_CONTRACT:' + matchingMigrations.length);
}
const migration = matchingMigrations[0];
if (migration.from !== refs.hash) {
  throw new Error('MIGRATION_BASELINE_MISMATCH');
}
const operations = JSON.parse(
  await readFile(resolve(migrationRoot, migration.name, 'ops.json'), 'utf8'),
);
if (!Array.isArray(operations)) throw new Error('INVALID_MIGRATION_OPERATIONS');
const pool = new Pool({ connectionString });
const client = await pool.connect();

try {
  await client.query('BEGIN');
  // The integration fixture needs only the referenced User primary key.
  // This is an isolated CI service database, not the application database.
  await client.query('CREATE TABLE IF NOT EXISTS "User" ("id" text PRIMARY KEY)');
  for (const operation of operations) {
    for (const statement of operation.execute ?? []) {
      await client.query(statement.sql, statement.params ?? []);
    }
  }
  await client.query('COMMIT');
  const requiredTables = [
    'Conversation',
    'ConversationMessage',
    'ConversationTurnReceipt',
    'ConversationOutbox',
    'DiscoverySession',
    'DiscoveryAnswer',
    'DiscoveryCommandReceipt',
    'AiConsentEvent',
    'UserMemoryItem',
    'MemoryEvidence',
    'ExpertKnowledgeDocument',
    'ExpertKnowledgeChunk',
  ];
  const result = await client.query(
    'SELECT tablename FROM pg_tables WHERE schemaname = $1 AND tablename = ANY($2::text[])',
    ['public', requiredTables],
  );
  const present = new Set(result.rows.map((row) => row.tablename));
  const missing = requiredTables.filter((name) => !present.has(name));
  if (missing.length > 0) throw new Error('INTEGRATION_SCHEMA_INCOMPLETE:' + missing.join(','));
  process.stdout.write('Ephemeral PostgreSQL integration schema prepared.\n');
} catch (error) {
  await client.query('ROLLBACK').catch(() => undefined);
  throw error;
} finally {
  client.release();
  await pool.end();
}
