import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';

const scriptPath = fileURLToPath(import.meta.url);
const mode = process.argv[2];

function assertEphemeralDatabase(): string {
  const connectionString = process.env.TEST_DATABASE_URL;
  if (!connectionString) throw new Error('TEST_DATABASE_URL_REQUIRED');
  const url = new URL(connectionString);
  if (
    !['localhost', '127.0.0.1', '::1'].includes(url.hostname) ||
    url.pathname !== '/tookepa_integration_test'
  ) {
    throw new Error('REFUSING_NON_EPHEMERAL_TEST_DATABASE');
  }
  process.env.DATABASE_URL = connectionString;
  if (!process.env.CONVERSATION_ENCRYPTION_KEYS ||
      !process.env.CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION) {
    throw new Error('CONVERSATION_ENCRYPTION_KEYRING_REQUIRED');
  }
  return connectionString;
}

async function closeDatabase(prisma: { client: Record<string, unknown> }): Promise<void> {
  for (const method of ['$disconnect', 'disconnect', 'end', 'close']) {
    const close = prisma.client[method];
    if (typeof close === 'function') {
      await (close as () => Promise<void>).call(prisma.client);
      return;
    }
  }
}

async function workerProcess(
  action: 'prepare' | 'recover',
  input: { conversationId: string; actorId: string; commandId: string; fingerprint: string },
): Promise<void> {
  assertEphemeralDatabase();
  const [{ PrismaService }, { PrismaConversationStore }, { ConversationEncryptionService }] =
    await Promise.all([
      import('../dist/prisma/prisma.service.js'),
      import('../dist/modules/conversation/prisma-conversation.store.js'),
      import('../dist/modules/conversation/conversation-encryption.service.js'),
    ]);
  const prisma = new PrismaService();
  const store = new PrismaConversationStore(prisma, new ConversationEncryptionService());

  try {
    const result = {
      conversationId: input.conversationId,
      assistantMessage: 'Prepared response survived a real process exit.',
      generationMarker: 'generation-' + input.commandId,
    };

    if (action === 'prepare') {
      const reservation = await store.reserveTurn({
        ...input,
        locale: 'en',
        leaseMs: 30_000,
      });
      if (!reservation) throw new Error('RESTART_TEST_RESERVATION_NOT_ACQUIRED');
      await store.savePreparedResult(
        input.conversationId,
        input.commandId,
        input.actorId,
        input.fingerprint,
        result,
        reservation.token,
      );
      await store.renewTurn(input.conversationId, input.commandId, reservation.token, 1_000);
      process.stdout.write('Prepared encrypted response in worker process.\n');
      return;
    }

    await new Promise((resolve) => setTimeout(resolve, 1_200));
    const reservation = await store.reserveTurn({
      ...input,
      locale: 'en',
      leaseMs: 5_000,
    });
    if (!reservation) throw new Error('RESTART_TEST_RECOVERY_RESERVATION_NOT_ACQUIRED');

    const prepared = await store.getPreparedResult(
      input.conversationId,
      input.commandId,
      input.actorId,
      input.fingerprint,
    );
    if (!prepared || JSON.stringify(prepared) !== JSON.stringify(result)) {
      throw new Error('RESTART_TEST_PREPARED_RESPONSE_NOT_RECOVERED');
    }

    const now = new Date().toISOString();
    await store.commitTurn({
      conversationId: input.conversationId,
      actorId: input.actorId,
      status: 'ACTIVE',
      version: 1,
      locale: 'en',
      specialistId: 'general',
      activeDiscoverySpecialistId: null,
      messages: [
        { id: randomUUID(), role: 'USER', content: 'Please continue after restart.', attachments: [], createdAt: now },
        { id: randomUUID(), role: 'ASSISTANT', content: result.assistantMessage, attachments: [], createdAt: now },
      ],
      createdAt: now,
      updatedAt: now,
    }, {
      commandId: input.commandId,
      fingerprint: input.fingerprint,
      result: prepared,
    }, 0, reservation.token);

    const restored = await store.get(input.conversationId);
    const receipt = await store.getReceipt(input.conversationId, input.commandId, input.actorId);
    if (
      restored?.version !== 1 ||
      restored.messages[1]?.content !== result.assistantMessage ||
      receipt?.result.generationMarker !== result.generationMarker
    ) {
      throw new Error('RESTART_TEST_DURABLE_COMMIT_VERIFICATION_FAILED');
    }
    process.stdout.write('Prepared response recovered and committed after a separate OS process restart.\n');
  } finally {
    await closeDatabase(prisma);
  }
}

if (mode === 'prepare' || mode === 'recover') {
  const [, , , conversationId, actorId, commandId, fingerprint] = process.argv;
  if (!conversationId || !actorId || !commandId || !fingerprint) {
    throw new Error('RESTART_TEST_ARGUMENTS_REQUIRED');
  }
  await workerProcess(mode, { conversationId, actorId, commandId, fingerprint });
} else {
  const connectionString = assertEphemeralDatabase();
  const actorId = randomUUID();
  const input = {
    conversationId: randomUUID(),
    actorId,
    commandId: randomUUID(),
    fingerprint: 'process-restart-' + randomUUID(),
  };
  const pool = new Pool({ connectionString });
  try {
    await pool.query('INSERT INTO "User" ("id") VALUES ($1)', [actorId]);
  } finally {
    await pool.end();
  }

  for (const action of ['prepare', 'recover'] as const) {
    const child = spawnSync(process.execPath, [scriptPath, action, ...Object.values(input)], {
      env: process.env,
      stdio: 'inherit',
    });
    if (child.error) throw child.error;
    if (child.status !== 0) throw new Error('RESTART_TEST_CHILD_FAILED:' + action + ':' + child.status);
  }
  process.stdout.write('PostgreSQL process-restart recovery integration passed.\n');
}
