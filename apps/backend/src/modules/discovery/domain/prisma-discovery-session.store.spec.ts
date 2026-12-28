import { afterEach, describe, expect, it } from 'vitest';
import { ConversationEncryptionService } from '../../conversation/conversation-encryption.service.js';
import { PrismaDiscoverySessionStore } from './prisma-discovery-session.store.js';
import type { DiscoverySessionAggregate } from './discovery.types.js';

const originalKeys = process.env.CONVERSATION_ENCRYPTION_KEYS;
const originalActive = process.env.CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION;

function makeStore() {
  const tables: Record<string, Record<string, any>[]> = {
    Conversation: [],
    DiscoverySession: [],
    DiscoveryAnswer: [],
    DiscoveryCommandReceipt: [],
  };

  const model = (name: string) => ({
    where(filter: Record<string, unknown>) {
      const matches = () => tables[name].filter((row) =>
        Object.entries(filter).every(([key, value]) => row[key] === value),
      );
      const query: any = {
        async first() { return matches()[0]; },
        async all() { return matches(); },
        orderBy() { return query; },
        forUpdate() { return query; },
        async update(data: Record<string, unknown>) {
          for (const row of matches()) Object.assign(row, data);
        },
      };
      return query;
    },
    async create(data: Record<string, unknown>) {
      const row = { ...data };
      tables[name].push(row);
      return row;
    },
  });

  const tx = {
    orm: {
      public: {
        Conversation: model('Conversation'),
        DiscoverySession: model('DiscoverySession'),
        DiscoveryAnswer: model('DiscoveryAnswer'),
        DiscoveryCommandReceipt: model('DiscoveryCommandReceipt'),
      },
    },
  };
  const prisma = {
    client: {
      ...tx,
      async transaction<T>(operation: (transaction: unknown) => Promise<T>) {
        const snapshot = structuredClone(tables);
        try {
          return await operation(tx);
        } catch (error) {
          for (const name of Object.keys(tables)) {
            tables[name].splice(0, tables[name].length, ...snapshot[name]);
          }
          throw error;
        }
      },
    },
  };
  return {
    store: new PrismaDiscoverySessionStore(prisma as never, new ConversationEncryptionService()),
    tables,
  };
}

const aggregate: DiscoverySessionAggregate = {
  state: {
    sessionId: 'session-1',
    stage: 'S1',
    status: 'ACTIVE',
    respondentId: 'respondent-1',
    subjectId: 'respondent-1',
    thirdPartyAuthorization: null,
    summaryReview: 'PENDING',
  },
  answers: [{
    id: 'answer-1',
    sessionId: 'session-1',
    questionId: 'Q-INTENT-01',
    subjectId: 'respondent-1',
    respondentId: 'respondent-1',
    actorId: 'respondent-1',
    contributorId: null,
    status: 'ANSWERED',
    value: 'متن حساس پاسخ',
    sourceType: 'SELF_REPORTED',
    recordedAt: '2026-12-27T10:00:00.000Z',
    revision: 1,
    supersedesId: null,
    validity: 'CURRENT',
  }],
  clarificationCount: 0,
  summary: null,
};

afterEach(() => {
  if (originalKeys === undefined) delete process.env.CONVERSATION_ENCRYPTION_KEYS;
  else process.env.CONVERSATION_ENCRYPTION_KEYS = originalKeys;
  if (originalActive === undefined) delete process.env.CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION;
  else process.env.CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION = originalActive;
});

function configureKeys(): void {
  process.env.CONVERSATION_ENCRYPTION_KEYS = JSON.stringify({
    v1: Buffer.alloc(32, 4).toString('base64'),
  });
  process.env.CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION = 'v1';
}

describe('PrismaDiscoverySessionStore', () => {
  it('persists encrypted aggregate, answer, and idempotency receipt in one transaction', async () => {
    configureKeys();
    const { store, tables } = makeStore();

    await store.withTransaction('session-1', async () => {
      store.create(aggregate);
      store.saveReceipt('session-1', {
        commandId: 'command-1',
        fingerprint: '{"answer":"private"}',
        result: { state: aggregate.state, assistantMessage: 'ادامه بده' },
      });
    }, 'fa');

    expect(tables.Conversation).toHaveLength(1);
    expect(tables.DiscoverySession).toHaveLength(1);
    expect(tables.DiscoveryAnswer).toHaveLength(1);
    expect(tables.DiscoveryAnswer[0].id).not.toBe('answer-1');
    expect(tables.DiscoveryCommandReceipt).toHaveLength(1);
    expect(tables.DiscoverySession[0].aggregateCiphertext).not.toContain('متن حساس پاسخ');
    expect(tables.DiscoveryAnswer[0].valueCiphertext).not.toContain('متن حساس پاسخ');
    expect(tables.DiscoveryCommandReceipt[0].requestFingerprint).not.toContain('private');

    await expect(store.load('session-1')).resolves.toEqual(aggregate);
    await store.withTransaction('session-1', async () => {
      expect(store.get('session-1')).toEqual(aggregate);
      expect(store.getReceipt('session-1', 'command-1')).toEqual({
        commandId: 'command-1',
        fingerprint: '{"answer":"private"}',
        result: { state: aggregate.state, assistantMessage: 'ادامه بده' },
      });
    }, 'fa');
  });

  it('does not increment the durable session version for a read-only transaction', async () => {
    configureKeys();
    const { store, tables } = makeStore();
    await store.withTransaction('session-1', async () => {
      store.create(aggregate);
    }, 'fa');
    expect(tables.DiscoverySession[0].version).toBe(1);

    await store.withTransaction('session-1', async () => {
      expect(store.get('session-1')).toEqual(aggregate);
    }, 'fa');

    expect(tables.DiscoverySession[0].version).toBe(1);
  });

  it('persists a new command receipt without rewriting an unchanged aggregate', async () => {
    configureKeys();
    const { store, tables } = makeStore();
    await store.withTransaction('session-1', async () => {
      store.create(aggregate);
    }, 'fa');

    await store.withTransaction('session-1', async () => {
      store.saveReceipt('session-1', {
        commandId: 'command-2',
        fingerprint: 'fingerprint-2',
        result: { assistantMessage: 'replayed later' },
      });
    }, 'fa');

    expect(tables.DiscoverySession[0].version).toBe(1);
    expect(tables.DiscoveryCommandReceipt).toHaveLength(1);
  });

  it('reuses the Conversation row reserved by the outer turn coordinator', async () => {
    configureKeys();
    const { store, tables } = makeStore();
    const now = new Date('2026-12-27T10:00:00.000Z');
    tables.Conversation.push({
      id: 'session-1',
      ownerId: 'respondent-1',
      locale: 'fa',
      status: 'ACTIVE',
      version: 0,
      specialistId: null,
      activeDiscoverySpecialistId: null,
      createdAt: now,
      updatedAt: now,
      archivedAt: null,
    });

    await store.withTransaction('session-1', async () => {
      store.create(aggregate);
    }, 'fa');

    expect(tables.Conversation).toHaveLength(1);
    expect(tables.Conversation[0].ownerId).toBe('respondent-1');
    expect(tables.Conversation[0].specialistId).toBe('discovery');
    expect(tables.DiscoverySession).toHaveLength(1);
  });

  it('rolls back staged aggregate and receipt writes when the operation fails', async () => {
    configureKeys();
    const { store, tables } = makeStore();

    await expect(store.withTransaction('session-1', async () => {
      store.create(aggregate);
      store.saveReceipt('session-1', {
        commandId: 'command-1',
        fingerprint: 'fingerprint',
        result: { assistantMessage: 'not committed' },
      });
      throw new Error('DOMAIN_FAILED');
    }, 'fa')).rejects.toThrow('DOMAIN_FAILED');

    expect(tables.Conversation).toHaveLength(0);
    expect(tables.DiscoverySession).toHaveLength(0);
    expect(tables.DiscoveryAnswer).toHaveLength(0);
    expect(tables.DiscoveryCommandReceipt).toHaveLength(0);
  });

  it('rejects synchronous access outside the transaction boundary', () => {
    configureKeys();
    const { store } = makeStore();
    expect(() => store.get('session-1')).toThrow('DISCOVERY_TRANSACTION_REQUIRED');
  });
});
