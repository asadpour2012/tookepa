import { readFile } from 'node:fs/promises';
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

const migrationOpsPath = resolve(
  process.cwd(),
  'apps/backend/migrations/app/20261227T1844_add_conversation_memory_persistence/ops.json',
);
const operations = JSON.parse(await readFile(migrationOpsPath, 'utf8'));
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
