import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import type { ConversationAggregate } from './conversation.types.js';
import { ConversationOutboxDispatcher } from './conversation-outbox.dispatcher.js';
import type { DiscoverySessionAggregate } from '../discovery/domain/discovery.types.js';
import type { PrismaDiscoverySessionStore as DiscoveryStoreType } from '../discovery/domain/prisma-discovery-session.store.js';
import type { PrismaConversationStore as StoreType } from './prisma-conversation.store.js';

const enabled = process.env.CONVERSATION_POSTGRES_INTEGRATION === 'true';
let database: any;
let StoreConstructor: typeof import('./prisma-conversation.store.js').PrismaConversationStore | undefined;
let DiscoveryStoreConstructor: typeof import('../discovery/domain/prisma-discovery-session.store.js').PrismaDiscoverySessionStore | undefined;
let EncryptionConstructor: typeof import('./conversation-encryption.service.js').ConversationEncryptionService | undefined;
let ConsentServiceConstructor: typeof import('../assistant/ai-consent.service.js').AiConsentService | undefined;
let MemoryServiceConstructor: typeof import('../assistant/user-memory.service.js').UserMemoryService | undefined;
let KnowledgeServiceConstructor: typeof import('../knowledge/expert-knowledge.service.js').ExpertKnowledgeService | undefined;
let pool: Pool | undefined;
const originalConsentAudit = process.env.AI_CONSENT_AUDIT_ENABLED;
const originalMemoryEnabled = process.env.USER_MEMORY_ENABLED;
const originalKnowledgeEnabled = process.env.EXPERT_KNOWLEDGE_ENABLED;

if (enabled) {
  if (!process.env.TEST_DATABASE_URL) throw new Error('TEST_DATABASE_URL_REQUIRED');
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  const [runtime, storeModule, discoveryStoreModule, encryptionModule, consentModule, memoryModule, knowledgeModule] = await Promise.all([
    import('../../prisma/db.js'),
    import('./prisma-conversation.store.js'),
    import('../discovery/domain/prisma-discovery-session.store.js'),
    import('./conversation-encryption.service.js'),
    import('../assistant/ai-consent.service.js'),
    import('../assistant/user-memory.service.js'),
    import('../knowledge/expert-knowledge.service.js'),
  ]);
  database = runtime.default;
  StoreConstructor = storeModule.PrismaConversationStore;
  DiscoveryStoreConstructor = discoveryStoreModule.PrismaDiscoverySessionStore;
  EncryptionConstructor = encryptionModule.ConversationEncryptionService;
  ConsentServiceConstructor = consentModule.AiConsentService;
  MemoryServiceConstructor = memoryModule.UserMemoryService;
  KnowledgeServiceConstructor = knowledgeModule.ExpertKnowledgeService;
}

function createStore(): StoreType {
  if (!StoreConstructor || !EncryptionConstructor) {
    throw new Error('POSTGRES_INTEGRATION_NOT_ENABLED');
  }
  return new StoreConstructor({ client: database } as never, new EncryptionConstructor());
}

async function createOwner(): Promise<string> {
  const ownerId = randomUUID();
  await pool!.query('INSERT INTO "User" ("id") VALUES ($1)', [ownerId]);
  return ownerId;
}

function createConsentService() {
  if (!ConsentServiceConstructor) throw new Error('POSTGRES_INTEGRATION_NOT_ENABLED');
  return new ConsentServiceConstructor({ client: database } as never);
}

function createKnowledgeService() {
  if (!KnowledgeServiceConstructor || !EncryptionConstructor) {
    throw new Error('POSTGRES_INTEGRATION_NOT_ENABLED');
  }
  return new KnowledgeServiceConstructor(
    { client: database } as never,
    new EncryptionConstructor(),
  );
}

function createMemoryService() {
  if (!MemoryServiceConstructor || !EncryptionConstructor) {
    throw new Error('POSTGRES_INTEGRATION_NOT_ENABLED');
  }
  return new MemoryServiceConstructor(
    { client: database } as never,
    new EncryptionConstructor(),
  );
}

function createDiscoveryStore(): DiscoveryStoreType {
  if (!DiscoveryStoreConstructor || !EncryptionConstructor) {
    throw new Error('POSTGRES_INTEGRATION_NOT_ENABLED');
  }
  return new DiscoveryStoreConstructor({ client: database } as never, new EncryptionConstructor());
}

function makeDiscoveryAggregate(
  sessionId: string,
  respondentId: string,
): DiscoverySessionAggregate {
  return {
    state: {
      sessionId,
      stage: 'S1',
      status: 'ACTIVE',
      respondentId,
      subjectId: respondentId,
      thirdPartyAuthorization: null,
      summaryReview: 'PENDING',
    },
    answers: [{
      id: randomUUID(),
      sessionId,
      questionId: 'Q-INTENT-01',
      subjectId: respondentId,
      respondentId,
      actorId: respondentId,
      contributorId: null,
      status: 'ANSWERED',
      value: 'I enjoy astronomy.',
      sourceType: 'SELF_REPORTED',
      recordedAt: new Date().toISOString(),
      revision: 1,
      supersedesId: null,
      validity: 'CURRENT',
    }],
    clarificationCount: 0,
    summary: null,
  };
}

async function reserveDiscoveryConversation(sessionId: string, actorId: string) {
  const conversationStore = createStore();
  const commandId = 'discovery-start-' + randomUUID();
  const reservation = await conversationStore.reserveTurn({
    conversationId: sessionId,
    actorId,
    commandId,
    locale: 'en',
    fingerprint: 'discovery-reservation-' + randomUUID(),
  });
  if (!reservation) throw new Error('DISCOVERY_CONVERSATION_RESERVATION_FAILED');
  return { conversationStore, commandId, token: reservation.token };
}

function makeAggregate(input: {
  conversationId: string;
  actorId: string;
  resultMessage: string;
}): ConversationAggregate {
  const now = new Date().toISOString();
  return {
    conversationId: input.conversationId,
    actorId: input.actorId,
    status: 'ACTIVE',
    version: 1,
    locale: 'en',
    specialistId: 'general',
    activeDiscoverySpecialistId: null,
    messages: [
      {
        id: randomUUID(),
        role: 'USER',
        content: 'Please explain the topic.',
        attachments: [],
        createdAt: now,
      },
      {
        id: randomUUID(),
        role: 'ASSISTANT',
        content: input.resultMessage,
        attachments: [],
        createdAt: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };
}

async function completePendingEvents(store: StoreType): Promise<void> {
  const dispatcher = new ConversationOutboxDispatcher(store);
  const published: string[] = [];
  const result = await dispatcher.dispatchBatch(async (event) => {
    published.push(event.id);
  }, 100);
  if (result.completed !== published.length || result.leaseLost > 0) {
    throw new Error('POSTGRES_OUTBOX_DISPATCH_FAILED');
  }
}

async function commitPreparedTurn(
  store: StoreType,
  input: { conversationId: string; actorId: string; commandId: string; fingerprint: string },
  token: string,
  result: { conversationId: string; assistantMessage: string },
): Promise<void> {
  await store.savePreparedResult(
    input.conversationId,
    input.commandId,
    input.actorId,
    input.fingerprint,
    result,
    token,
  );
  await store.commitTurn(
    makeAggregate({
      conversationId: input.conversationId,
      actorId: input.actorId,
      resultMessage: result.assistantMessage,
    }),
    { commandId: input.commandId, fingerprint: input.fingerprint, result },
    0,
    token,
  );
}

describe.skipIf(!enabled)('PrismaConversationStore PostgreSQL integration', () => {
  beforeAll(async () => {
    pool = new Pool({ connectionString: process.env.TEST_DATABASE_URL });
  });

  afterAll(async () => {
    if (originalConsentAudit === undefined) delete process.env.AI_CONSENT_AUDIT_ENABLED;
    else process.env.AI_CONSENT_AUDIT_ENABLED = originalConsentAudit;
    if (originalMemoryEnabled === undefined) delete process.env.USER_MEMORY_ENABLED;
    else process.env.USER_MEMORY_ENABLED = originalMemoryEnabled;
    if (originalKnowledgeEnabled === undefined) delete process.env.EXPERT_KNOWLEDGE_ENABLED;
    else process.env.EXPERT_KNOWLEDGE_ENABLED = originalKnowledgeEnabled;
    await pool?.end();
    const runtime = database as Record<string, unknown> | null;
    if (runtime) {
      for (const method of ['$disconnect', 'disconnect', 'end', 'close']) {
        const close = runtime[method];
        if (typeof close === 'function') {
          await (close as () => Promise<void>).call(database);
          break;
        }
      }
    }
  });

  it('persists encrypted transcript, receipt, and outbox event atomically', async () => {
    const store = createStore();
    const actorId = await createOwner();
    const conversationId = randomUUID();
    const commandId = randomUUID();
    const fingerprint = 'integration-fingerprint-' + randomUUID();
    const input = { conversationId, actorId, commandId, fingerprint };
    const result = { conversationId, assistantMessage: 'A real PostgreSQL-backed response.' };
    const reservation = await store.reserveTurn({
      conversationId,
      actorId,
      commandId,
      locale: 'en',
      fingerprint,
    });
    expect(reservation).not.toBeNull();

    await commitPreparedTurn(store, input, reservation!.token, result);
    const restored = await store.get(conversationId);
    expect(restored?.version).toBe(1);
    expect(restored?.messages.map((message) => message.content)).toEqual([
      'Please explain the topic.',
      'A real PostgreSQL-backed response.',
    ]);
    await expect(store.getReceipt(conversationId, commandId, actorId)).resolves.toEqual({
      commandId,
      fingerprint,
      result,
    });

    const published: Array<{ id: string; conversationId: string; commandId: string }> = [];
    const dispatch = await new ConversationOutboxDispatcher(store).dispatchBatch(async (event) => {
      published.push({
        id: event.id,
        conversationId: event.conversationId,
        commandId: event.commandId,
      });
    }, 10);
    expect(dispatch).toMatchObject({ claimed: 1, completed: 1, retried: 0, deadLettered: 0, leaseLost: 0 });
    expect(published).toHaveLength(1);
    expect(published[0]).toMatchObject({ conversationId, commandId });
  });

  it('serializes simultaneous first-turn reservations across independent store instances', async () => {
    const firstStore = createStore();
    const secondStore = createStore();
    const actorId = await createOwner();
    const input = {
      conversationId: randomUUID(),
      actorId,
      commandId: randomUUID(),
      locale: 'en',
      fingerprint: 'concurrent-' + randomUUID(),
    };

    const results = await Promise.allSettled([
      firstStore.reserveTurn(input),
      secondStore.reserveTurn(input),
    ]);
    const acquired = results.filter((result) => result.status === 'fulfilled' && result.value);
    const rejected = results.filter((result) => result.status === 'rejected');
    expect(acquired).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason.message)
      .toBe('CONVERSATION_COMMAND_IN_PROGRESS');
    const reservation = (acquired[0] as PromiseFulfilledResult<{ token: string }>).value;
    await firstStore.releaseTurn(input.conversationId, input.commandId, reservation.token);
  });

  it('serializes a burst of independent workers against one conversation row', async () => {
    const actorId = await createOwner();
    const conversationId = randomUUID();
    const stores = Array.from({ length: 12 }, () => createStore());
    const inputs = stores.map(() => ({
      conversationId,
      actorId,
      commandId: randomUUID(),
      locale: 'en',
      fingerprint: 'burst-' + randomUUID(),
    }));

    const results = await Promise.allSettled(
      stores.map((store, index) => store.reserveTurn(inputs[index])),
    );
    const acquired = results.flatMap((result, index) =>
      result.status === 'fulfilled' && result.value
        ? [{ store: stores[index], input: inputs[index], reservation: result.value }]
        : [],
    );
    const rejected = results.filter((result) => result.status === 'rejected');

    expect(acquired).toHaveLength(1);
    expect(rejected).toHaveLength(11);
    for (const result of rejected) {
      expect((result as PromiseRejectedResult).reason.message)
        .toBe('CONVERSATION_COMMAND_IN_PROGRESS');
    }

    await acquired[0].store.releaseTurn(
      conversationId,
      acquired[0].input.commandId,
      acquired[0].reservation.token,
    );
  });

  it('recovers a prepared response after worker interruption without rerunning generation', async () => {
    const firstStore = createStore();
    const secondStore = createStore();
    const actorId = await createOwner();
    const input = {
      conversationId: randomUUID(),
      actorId,
      commandId: randomUUID(),
      locale: 'en',
      fingerprint: 'recovery-' + randomUUID(),
    };
    const result = { conversationId: input.conversationId, assistantMessage: 'Prepared before interruption.' };
    const first = await firstStore.reserveTurn(input);
    expect(first).not.toBeNull();
    await firstStore.savePreparedResult(
      input.conversationId,
      input.commandId,
      actorId,
      input.fingerprint,
      result,
      first!.token,
    );
    await firstStore.releaseTurn(input.conversationId, input.commandId, first!.token);

    const retry = await secondStore.reserveTurn(input);
    expect(retry).not.toBeNull();
    await expect(secondStore.getPreparedResult(
      input.conversationId,
      input.commandId,
      actorId,
      input.fingerprint,
    )).resolves.toEqual(result);
    await commitPreparedTurn(secondStore, input, retry!.token, result);
    await completePendingEvents(secondStore);
  });

  it('reclaims expired leases and rejects heartbeat from the stale worker', async () => {
    const firstStore = createStore();
    const secondStore = createStore();
    const actorId = await createOwner();
    const input = {
      conversationId: randomUUID(),
      actorId,
      commandId: randomUUID(),
      locale: 'en',
      fingerprint: 'lease-' + randomUUID(),
    };
    const first = await firstStore.reserveTurn({ ...input, leaseMs: 25 });
    expect(first).not.toBeNull();
    await new Promise((resolve) => setTimeout(resolve, 60));
    const retry = await secondStore.reserveTurn(input);
    expect(retry).not.toBeNull();
    expect(retry!.token).not.toBe(first!.token);
    await expect(firstStore.renewTurn(
      input.conversationId,
      input.commandId,
      first!.token,
    )).rejects.toThrow('CONVERSATION_COMMAND_RESERVATION_LOST');
    await secondStore.releaseTurn(input.conversationId, input.commandId, retry!.token);
  });

  it('rolls back partial transcript writes when one message violates a unique constraint', async () => {
    const store = createStore();
    const actorId = await createOwner();
    const conversationId = randomUUID();
    const commandId = randomUUID();
    const fingerprint = 'rollback-' + randomUUID();
    const result = { conversationId, assistantMessage: 'Atomic response.' };
    const reservation = await store.reserveTurn({
      conversationId,
      actorId,
      commandId,
      locale: 'en',
      fingerprint,
    });
    expect(reservation).not.toBeNull();
    await store.savePreparedResult(
      conversationId,
      commandId,
      actorId,
      fingerprint,
      result,
      reservation!.token,
    );
    const aggregate = makeAggregate({
      conversationId,
      actorId,
      resultMessage: result.assistantMessage,
    });
    aggregate.messages[1].id = aggregate.messages[0].id;

    await expect(store.commitTurn(
      aggregate,
      { commandId, fingerprint, result },
      0,
      reservation!.token,
    )).rejects.toThrow();

    const afterRollback = await store.get(conversationId);
    expect(afterRollback?.version).toBe(0);
    expect(afterRollback?.messages).toEqual([]);
    await expect(store.getReceipt(conversationId, commandId, actorId)).resolves.toBeNull();

    await store.commitTurn(
      makeAggregate({
        conversationId,
        actorId,
        resultMessage: result.assistantMessage,
      }),
      { commandId, fingerprint, result },
      0,
      reservation!.token,
    );
    await completePendingEvents(store);
  });

  it('enforces owner isolation for persisted conversations', async () => {
    const store = createStore();
    const actorId = await createOwner();
    const otherActorId = await createOwner();
    const conversationId = randomUUID();
    const commandId = randomUUID();
    const fingerprint = 'owner-' + randomUUID();
    const result = { conversationId, assistantMessage: 'Private response.' };
    const reservation = await store.reserveTurn({
      conversationId,
      actorId,
      commandId,
      locale: 'en',
      fingerprint,
    });
    await commitPreparedTurn(store, {
      conversationId, actorId, commandId, fingerprint,
    }, reservation!.token, result);

    await expect(store.getReceipt(conversationId, commandId, otherActorId))
      .rejects.toThrow('CONVERSATION_ACCESS_DENIED');
    await completePendingEvents(store);
  });
  it('requires durable consent audit before recording or authorizing external consent', async () => {
    const service = createConsentService();
    const actorId = await createOwner();
    process.env.AI_CONSENT_AUDIT_ENABLED = 'false';
    await expect(service.recordTurnGrant(actorId, 'en')).resolves.toBe(false);
    await expect(service.recordRevocation(actorId, 'en'))
      .rejects.toThrow('AI_CONSENT_AUDIT_NOT_ENABLED');
    const before = await pool!.query(
      'SELECT count(*)::int AS count FROM "AiConsentEvent" WHERE "userId" = $1',
      [actorId],
    );
    expect(before.rows[0].count).toBe(0);

    process.env.AI_CONSENT_AUDIT_ENABLED = 'true';
    await expect(service.recordTurnGrant(actorId, 'en')).resolves.toBe(true);
    await expect(service.recordRevocation(actorId, 'en')).resolves.toBe(true);
    const events = await pool!.query(
      'SELECT "decision", "scope", "task", "locale", "dataClass", "policyVersion" FROM "AiConsentEvent" WHERE "userId" = $1 ORDER BY "createdAt" ASC',
      [actorId],
    );
    expect(events.rows).toHaveLength(2);
    expect(events.rows.map((row) => row.decision)).toEqual(['GRANTED', 'REVOKED']);
    expect(events.rows.every((row) =>
      row.scope === 'assistant.external' &&
      row.task === 'assistant.respond' &&
      row.locale === 'en' &&
      row.dataClass === 'PUBLIC_NON_SENSITIVE_TEXT' &&
      row.policyVersion === 'assistant-external-ai-v1',
    )).toBe(true);
    expect(Object.keys(events.rows[0])).not.toContain('message');
  });

  it('persists encrypted user memory with explicit confirmation, correction and deletion', async () => {
    process.env.USER_MEMORY_ENABLED = 'true';
    const memory = createMemoryService();
    const actorId = await createOwner();

    const candidate = await memory.createCandidate(
      actorId,
      'INTEREST',
      'I enjoy astronomy.',
      'en',
    );
    expect(candidate.status).toBe('CANDIDATE');
    await expect(memory.getConfirmedContext(actorId)).resolves.toEqual([]);

    const rawCandidate = await pool!.query(
      'SELECT "encryptedContent", "status" FROM "UserMemoryItem" WHERE "id" = $1',
      [candidate.id],
    );
    expect(rawCandidate.rows[0].encryptedContent).not.toContain('astronomy');
    expect(rawCandidate.rows[0].status).toBe('CANDIDATE');

    await memory.confirm(actorId, candidate.id);
    await expect(memory.getConfirmedContext(actorId)).resolves.toEqual([
      { category: 'INTEREST', content: 'I enjoy astronomy.' },
    ]);

    const corrected = await memory.correct(
      actorId,
      candidate.id,
      'I enjoy astronomy and robotics.',
      'en',
    );
    expect(corrected.status).toBe('CANDIDATE');
    await expect(memory.getConfirmedContext(actorId)).resolves.toEqual([]);
    await memory.confirm(actorId, candidate.id);
    await expect(memory.getConfirmedContext(actorId)).resolves.toEqual([
      { category: 'INTEREST', content: 'I enjoy astronomy and robotics.' },
    ]);

    await expect(memory.deleteAll(actorId)).resolves.toBe(1);
    await expect(memory.getConfirmedContext(actorId)).resolves.toEqual([]);
    const deleted = await pool!.query(
      'SELECT "encryptedContent", "status" FROM "UserMemoryItem" WHERE "id" = $1',
      [candidate.id],
    );
    expect(deleted.rows[0].status).toBe('DELETED');
    expect(deleted.rows[0].encryptedContent).not.toContain('astronomy');
    const evidence = await pool!.query(
      'SELECT "provenance" FROM "MemoryEvidence" WHERE "memoryItemId" = $1 ORDER BY "createdAt" ASC',
      [candidate.id],
    );
    expect(evidence.rows.map((row) => row.provenance).sort()).toEqual([
      'USER_CONFIRMED',
      'USER_CONFIRMED',
      'USER_CORRECTION',
      'USER_DELETED',
      'USER_EXPLICIT_CANDIDATE',
    ].sort());
  });

  it('enforces user-memory ownership and expires unconfirmed candidates in PostgreSQL', async () => {
    process.env.USER_MEMORY_ENABLED = 'true';
    const memory = createMemoryService();
    const actorId = await createOwner();
    const otherActorId = await createOwner();
    const candidate = await memory.createCandidate(
      actorId,
      'GOAL',
      'I want to learn drawing.',
      'en',
    );

    await expect(memory.confirm(otherActorId, candidate.id))
      .rejects.toThrow('USER_MEMORY_ITEM_NOT_FOUND');
    await pool!.query(
      'UPDATE "UserMemoryItem" SET "expiresAt" = NOW() - INTERVAL \'1 second\' WHERE "id" = $1',
      [candidate.id],
    );
    await expect(memory.expireDueItems(actorId)).resolves.toBe(1);
    await expect(memory.list(actorId)).resolves.toEqual([]);
    const expired = await pool!.query(
      'SELECT "status" FROM "UserMemoryItem" WHERE "id" = $1',
      [candidate.id],
    );
    expect(expired.rows[0].status).toBe('EXPIRED');
    const evidence = await pool!.query(
      'SELECT "provenance" FROM "MemoryEvidence" WHERE "memoryItemId" = $1 AND "provenance" = $2',
      [candidate.id, 'SYSTEM_EXPIRED'],
    );
    expect(evidence.rows).toHaveLength(1);
  });

  it('serializes concurrent memory confirmation across independent workers', async () => {
    process.env.USER_MEMORY_ENABLED = 'true';
    const firstMemory = createMemoryService();
    const secondMemory = createMemoryService();
    const actorId = await createOwner();
    const candidate = await firstMemory.createCandidate(
      actorId,
      'INTEREST',
      'I enjoy robotics and engineering.',
      'en',
    );

    const results = await Promise.allSettled([
      firstMemory.confirm(actorId, candidate.id),
      secondMemory.confirm(actorId, candidate.id),
    ]);
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    const rejected = results.find((result) => result.status === 'rejected') as PromiseRejectedResult;
    expect(rejected.reason.message).toBe('USER_MEMORY_ITEM_NOT_CONFIRMABLE');

    const confirmationEvidence = await pool!.query(
      'SELECT count(*)::int AS count FROM "MemoryEvidence" WHERE "memoryItemId" = $1 AND "provenance" = $2',
      [candidate.id, 'USER_CONFIRMED'],
    );
    expect(confirmationEvidence.rows[0].count).toBe(1);
    const item = await pool!.query(
      'SELECT "status" FROM "UserMemoryItem" WHERE "id" = $1 AND "userId" = $2',
      [candidate.id, actorId],
    );
    expect(item.rows[0].status).toBe('CONFIRMED');
  });

  it('serializes concurrent expert-knowledge approvals for different versions of one source', async () => {
    process.env.EXPERT_KNOWLEDGE_ENABLED = 'true';
    const firstKnowledge = createKnowledgeService();
    const secondKnowledge = createKnowledgeService();
    const adminId = await createOwner();
    const common = {
      sourceKey: 'career-guide-concurrent',
      title: 'Career planning',
      sourceType: 'CURATED_REFERENCE' as const,
      sourceTitle: 'Tookepa Editorial Team',
      sourceUri: 'https://example.org/career-planning',
      license: 'CC BY 4.0',
      language: 'en' as const,
      specialistId: 'career' as const,
      minimumRole: 'STUDENT' as const,
      content: 'Career planning connects interests, strengths, learning goals, and informed exploration.',
    };
    const first = await firstKnowledge.createDraft({ ...common, version: 1 }, adminId);
    const second = await secondKnowledge.createDraft({ ...common, version: 2 }, adminId);

    const results = await Promise.allSettled([
      firstKnowledge.approve(first.id, adminId),
      secondKnowledge.approve(second.id, adminId),
    ]);
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    const rejected = results.find((result) => result.status === 'rejected') as PromiseRejectedResult;
    expect(['EXPERT_KNOWLEDGE_PREVIOUS_VERSION_ACTIVE', 'EXPERT_KNOWLEDGE_VERSION_NOT_MONOTONIC'])
      .toContain(rejected.reason.message);

    const versions = await pool!.query(
      'SELECT "status" FROM "ExpertKnowledgeDocument" WHERE "sourceKey" = $1',
      [common.sourceKey],
    );
    expect(versions.rows.filter((row) => row.status === 'ACTIVE')).toHaveLength(1);
    expect(versions.rows.filter((row) => row.status === 'DRAFT')).toHaveLength(1);
  });

  it('stores, approves, retrieves, and revokes encrypted expert knowledge with role and specialist scope', async () => {
    process.env.EXPERT_KNOWLEDGE_ENABLED = 'true';
    const knowledge = createKnowledgeService();
    const adminId = await createOwner();
    const sourceKey = 'integration-knowledge-' + randomUUID();
    const content = 'Zirconium telescope career planning begins with identifying interests and strengths. Compare educational and work options using reliable evidence.';
    const draft = await knowledge.createDraft({
      sourceKey,
      title: 'Career planning basics',
      summary: 'Synthetic integration fixture.',
      sourceType: 'CURATED_REFERENCE',
      sourceTitle: 'Tookepa Integration Fixture',
      sourceUri: 'https://example.org/career-planning',
      sourceVersion: '1.0',
      license: 'CC BY 4.0',
      language: 'en',
      specialistId: 'career',
      minimumRole: 'PARENT',
      version: 1,
      content,
    }, adminId);

    expect(draft.status).toBe('DRAFT');
    const stored = await pool!.query(
      'SELECT "encryptedContent" FROM "ExpertKnowledgeChunk" WHERE "documentId" = $1',
      [draft.id],
    );
    expect(stored.rows.length).toBeGreaterThan(0);
    expect(stored.rows.every((row) => !row.encryptedContent.includes('Career planning'))).toBe(true);

    await expect(knowledge.search({
      specialistId: 'career',
      language: 'en',
      role: 'PARENT',
      query: 'zirconium telescope',
    })).resolves.toEqual([]);

    await knowledge.approve(draft.id, adminId);
    await expect(knowledge.search({
      specialistId: 'career',
      language: 'en',
      role: 'STUDENT',
      query: 'zirconium telescope',
    })).resolves.toEqual([]);
    await expect(knowledge.search({
      specialistId: 'business',
      language: 'en',
      role: 'PARENT',
      query: 'zirconium telescope',
    })).resolves.toEqual([]);

    const results = await knowledge.search({
      specialistId: 'career',
      language: 'en',
      role: 'PARENT',
      query: 'zirconium telescope',
    });
    expect(results.length).toBeGreaterThan(0);
    expect(results[0]).toMatchObject({
      documentId: draft.id,
      title: 'Career planning basics',
      sourceTitle: 'Tookepa Integration Fixture',
      sourceVersion: '1.0',
    });
    expect(results[0].content).toContain('identifying interests and strengths');

    await knowledge.revoke(draft.id, adminId);
    await expect(knowledge.search({
      specialistId: 'career',
      language: 'en',
      role: 'PARENT',
      query: 'zirconium telescope',
    })).resolves.toEqual([]);
    const document = await pool!.query(
      'SELECT "status", "contentHash", "revokedById", "revokedAt" FROM "ExpertKnowledgeDocument" WHERE "id" = $1',
      [draft.id],
    );
    expect(document.rows[0].status).toBe('REVOKED');
    expect(document.rows[0].contentHash).toBeTruthy();
    expect(document.rows[0].revokedById).toBe(adminId);
    expect(document.rows[0].revokedAt).toBeInstanceOf(Date);
  });

  it('persists encrypted Discovery aggregate, answers, and command receipts in PostgreSQL', async () => {
    const discoveryStore = createDiscoveryStore();
    const actorId = await createOwner();
    const sessionId = randomUUID();
    const reservation = await reserveDiscoveryConversation(sessionId, actorId);
    const aggregate = makeDiscoveryAggregate(sessionId, actorId);
    const receipt = {
      commandId: randomUUID(),
      fingerprint: 'discovery-fingerprint-' + randomUUID(),
      result: { assistantMessage: 'The next discovery question.' },
    };

    await discoveryStore.withTransaction(sessionId, async () => {
      discoveryStore.create(aggregate);
      discoveryStore.saveReceipt(sessionId, receipt);
    }, 'en');

    await expect(discoveryStore.load(sessionId)).resolves.toEqual(aggregate);
    const answerRows = await pool!.query(
      'SELECT "valueCiphertext" FROM "DiscoveryAnswer" WHERE "sessionId" = $1',
      [sessionId],
    );
    expect(answerRows.rows).toHaveLength(1);
    expect(answerRows.rows[0].valueCiphertext).not.toContain('astronomy');
    const sessionRows = await pool!.query(
      'SELECT "aggregateCiphertext", "version" FROM "DiscoverySession" WHERE "id" = $1',
      [sessionId],
    );
    expect(sessionRows.rows[0].aggregateCiphertext).not.toContain('astronomy');
    expect(sessionRows.rows[0].version).toBe(1);

    await discoveryStore.withTransaction(sessionId, async () => {
      expect(discoveryStore.getReceipt(sessionId, receipt.commandId)).toEqual(receipt);
    }, 'en');
    const unchanged = await pool!.query(
      'SELECT "version" FROM "DiscoverySession" WHERE "id" = $1',
      [sessionId],
    );
    expect(unchanged.rows[0].version).toBe(1);
    await reservation.conversationStore.releaseTurn(
      sessionId,
      reservation.commandId,
      reservation.token,
    );
  });

  it('serializes Discovery updates from independent workers using PostgreSQL row locks', async () => {
    const setupStore = createDiscoveryStore();
    const firstStore = createDiscoveryStore();
    const secondStore = createDiscoveryStore();
    const actorId = await createOwner();
    const sessionId = randomUUID();
    const reservation = await reserveDiscoveryConversation(sessionId, actorId);
    const aggregate = makeDiscoveryAggregate(sessionId, actorId);
    await setupStore.withTransaction(sessionId, async () => {
      setupStore.create(aggregate);
    }, 'en');

    let release!: () => void;
    let markStarted!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const started = new Promise<void>((resolve) => { markStarted = resolve; });
    const first = firstStore.withTransaction(sessionId, async () => {
      const current = firstStore.get(sessionId)!;
      firstStore.save({ ...current, clarificationCount: 1 });
      markStarted();
      await gate;
    }, 'en');
    await started;
    const second = secondStore.withTransaction(sessionId, async () => {
      const current = secondStore.get(sessionId)!;
      secondStore.save({ ...current, clarificationCount: current.clarificationCount + 1 });
    }, 'en');
    await new Promise((resolve) => setTimeout(resolve, 50));
    release();
    await Promise.all([first, second]);

    const finalAggregate = await setupStore.load(sessionId);
    expect(finalAggregate?.clarificationCount).toBe(2);
    const sessionRows = await pool!.query(
      'SELECT "version" FROM "DiscoverySession" WHERE "id" = $1',
      [sessionId],
    );
    expect(sessionRows.rows[0].version).toBe(3);
    await reservation.conversationStore.releaseTurn(
      sessionId,
      reservation.commandId,
      reservation.token,
    );
  });

  it('serializes a burst of twelve Discovery workers without losing aggregate updates', async () => {
    const setupStore = createDiscoveryStore();
    const actorId = await createOwner();
    const sessionId = randomUUID();
    const aggregate = makeDiscoveryAggregate(sessionId, actorId);
    await setupStore.withTransaction(sessionId, async () => {
      setupStore.create(aggregate);
    }, 'en');

    const workers = Array.from({ length: 12 }, () => createDiscoveryStore());
    await Promise.all(workers.map((store) =>
      store.withTransaction(sessionId, async () => {
        const current = store.get(sessionId);
        if (!current) throw new Error('DISCOVERY_SESSION_NOT_FOUND');
        store.save({
          ...current,
          clarificationCount: current.clarificationCount + 1,
        });
      }, 'en'),
    ));

    const finalAggregate = await setupStore.load(sessionId);
    expect(finalAggregate?.clarificationCount).toBe(12);
    const sessionRows = await pool!.query(
      'SELECT "version", "clarificationCount" FROM "DiscoverySession" WHERE "id" = $1',
      [sessionId],
    );
    expect(sessionRows.rows[0].version).toBe(13);
    expect(sessionRows.rows[0].clarificationCount).toBe(12);
  });

  it('rolls back Discovery aggregate changes when normalized answer persistence violates a foreign key', async () => {
    const discoveryStore = createDiscoveryStore();
    const actorId = await createOwner();
    const sessionId = randomUUID();
    const reservation = await reserveDiscoveryConversation(sessionId, actorId);
    const aggregate = makeDiscoveryAggregate(sessionId, actorId);
    await discoveryStore.withTransaction(sessionId, async () => {
      discoveryStore.create(aggregate);
    }, 'en');

    await expect(discoveryStore.withTransaction(sessionId, async () => {
      const current = discoveryStore.get(sessionId)!;
      discoveryStore.save({
        ...current,
        clarificationCount: 9,
        answers: [...current.answers, {
          ...current.answers[0],
          id: randomUUID(),
          actorId: randomUUID(),
          value: 'This must not persist.',
        }],
      });
    }, 'en')).rejects.toThrow();

    await expect(discoveryStore.load(sessionId)).resolves.toEqual(aggregate);
    const sessionRows = await pool!.query(
      'SELECT "version", "clarificationCount" FROM "DiscoverySession" WHERE "id" = $1',
      [sessionId],
    );
    expect(sessionRows.rows[0].version).toBe(1);
    expect(sessionRows.rows[0].clarificationCount).toBe(0);
    const answerRows = await pool!.query(
      'SELECT count(*)::int AS count FROM "DiscoveryAnswer" WHERE "sessionId" = $1',
      [sessionId],
    );
    expect(answerRows.rows[0].count).toBe(1);
    await reservation.conversationStore.releaseTurn(
      sessionId,
      reservation.commandId,
      reservation.token,
    );
  });

});
