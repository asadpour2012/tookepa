import { randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { ConversationEncryptionService } from './conversation-encryption.service.js';
import { PrismaConversationStore } from './prisma-conversation.store.js';
import type { ConversationAggregate } from './conversation.types.js';

const originalKeys = process.env.CONVERSATION_ENCRYPTION_KEYS;
const originalActive = process.env.CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION;

function makeStore() {
  const tables: Record<string, Record<string, any>[]> = {
    Conversation: [],
    ConversationMessage: [],
    ConversationTurnReceipt: [],
    ConversationOutbox: [],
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
      const row = { id: randomUUID(), ...data };
      tables[name].push(row);
      return row;
    },
  });

  const tx = {
    orm: {
      public: {
        Conversation: model('Conversation'),
        ConversationMessage: model('ConversationMessage'),
        ConversationTurnReceipt: model('ConversationTurnReceipt'),
        ConversationOutbox: model('ConversationOutbox'),
      },
    },
  };
  const prisma = {
    client: {
      ...tx,
      async transaction<T>(operation: (transaction: unknown) => Promise<T>) {
        return operation(tx);
      },
    },
  };
  const store = new PrismaConversationStore(
    prisma as never,
    new ConversationEncryptionService(),
  );
  return { store, tables };
}

const aggregate: ConversationAggregate = {
  conversationId: 'conversation-1',
  actorId: 'owner-1',
  status: 'ACTIVE',
  version: 1,
  locale: 'fa',
  specialistId: 'general',
  activeDiscoverySpecialistId: null,
  messages: [
    {
      id: 'message-1',
      role: 'USER',
      content: 'اطلاعات خصوصی کاربر',
      attachments: [{ id: 'file-1', name: 'private.pdf', url: 'https://private.invalid/file' }],
      createdAt: '2026-12-27T10:00:00.000Z',
    },
    {
      id: 'message-2',
      role: 'ASSISTANT',
      content: 'پاسخ خصوصی',
      attachments: [],
      createdAt: '2026-12-27T10:00:01.000Z',
    },
  ],
  createdAt: '2026-12-27T10:00:00.000Z',
  updatedAt: '2026-12-27T10:00:01.000Z',
};

async function reserve(store: PrismaConversationStore, commandId = 'command-1') {
  const result = await store.reserveTurn({
    conversationId: aggregate.conversationId,
    actorId: aggregate.actorId,
    commandId,
    locale: aggregate.locale,
    fingerprint: 'fingerprint-secret',
  });
  if (!result) throw new Error('TEST_RESERVATION_NOT_ACQUIRED');
  return result;
}

afterEach(() => {
  if (originalKeys === undefined) delete process.env.CONVERSATION_ENCRYPTION_KEYS;
  else process.env.CONVERSATION_ENCRYPTION_KEYS = originalKeys;
  if (originalActive === undefined) delete process.env.CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION;
  else process.env.CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION = originalActive;
});

describe('PrismaConversationStore', () => {
  it('stores message, attachment and receipt payloads only as authenticated ciphertext', async () => {
    process.env.CONVERSATION_ENCRYPTION_KEYS = JSON.stringify({
      v1: Buffer.alloc(32, 5).toString('base64'),
    });
    process.env.CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION = 'v1';
    const { store, tables } = makeStore();
    const reservation = await reserve(store);
    const preparedResult = {
      conversationId: 'conversation-1',
      assistantMessage: 'پاسخ خصوصی',
      generationMode: 'provider',
    };
    await store.savePreparedResult(
      'conversation-1',
      'command-1',
      'owner-1',
      'fingerprint-secret',
      preparedResult,
      reservation.token,
    );
    await expect(store.getPreparedResult(
      'conversation-1',
      'command-1',
      'owner-1',
      'fingerprint-secret',
    )).resolves.toEqual(preparedResult);
    const preparedEvent = tables.ConversationOutbox.find((event) => event.eventType === 'conversation.turn.prepared.v1');
    expect(preparedEvent.payload.resultCiphertext).not.toContain('پاسخ خصوصی');

    await store.commitTurn(aggregate, {
      commandId: 'command-1',
      fingerprint: 'fingerprint-secret',
      result: preparedResult,
    }, 0, reservation.token);

    expect(tables.ConversationMessage).toHaveLength(2);
    expect(tables.ConversationMessage[0].contentCiphertext).not.toContain('اطلاعات خصوصی کاربر');
    expect(tables.ConversationMessage[0].attachmentsCiphertext).not.toContain('private.pdf');
    expect(tables.ConversationTurnReceipt[0].requestFingerprint).not.toContain('fingerprint-secret');
    expect(tables.ConversationTurnReceipt[0].responseCiphertext).not.toContain('پاسخ خصوصی');
    expect(tables.ConversationOutbox.find((event) => event.eventType === 'conversation.command.reservation.v1')?.status).toBe('COMPLETED');
    expect(tables.ConversationOutbox.find((event) => event.eventType === 'conversation.turn.lock.v1')?.status).toBe('PENDING');
    expect(tables.ConversationOutbox.find((event) => event.eventType === 'conversation.turn.committed.v1')?.status).toBe('PENDING');

    const restored = await store.get('conversation-1');
    expect(restored?.version).toBe(1);
    expect(restored?.messages).toEqual(aggregate.messages);
    await expect(store.getReceipt('conversation-1', 'command-1', 'owner-1')).resolves.toEqual({
      commandId: 'command-1',
      fingerprint: 'fingerprint-secret',
      result: preparedResult,
    });
  });

  it('rejects receipt reads by a non-owner', async () => {
    process.env.CONVERSATION_ENCRYPTION_KEYS = JSON.stringify({
      v1: Buffer.alloc(32, 5).toString('base64'),
    });
    process.env.CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION = 'v1';
    const { store } = makeStore();
    const reservation = await reserve(store);
    const result = { conversationId: 'conversation-1', assistantMessage: 'reply' };
    await store.savePreparedResult(
      'conversation-1',
      'command-1',
      'owner-1',
      'fingerprint-secret',
      result,
      reservation.token,
    );
    await store.commitTurn(aggregate, {
      commandId: 'command-1',
      fingerprint: 'fingerprint-secret',
      result,
    }, 0, reservation.token);

    await expect(store.getReceipt('conversation-1', 'command-1', 'other-user'))
      .rejects.toThrow('CONVERSATION_ACCESS_DENIED');
  });

  it('renews both durable reservation and conversation lock leases only for the owner token', async () => {
    const { store, tables } = makeStore();
    const reservation = await reserve(store);
    const command = tables.ConversationOutbox.find((event) =>
      event.eventType === 'conversation.command.reservation.v1',
    )!;
    const lock = tables.ConversationOutbox.find((event) =>
      event.eventType === 'conversation.turn.lock.v1',
    )!;
    const previousCommandLease = new Date(command.availableAt).getTime();
    const previousLockLease = new Date(lock.availableAt).getTime();

    await store.renewTurn('conversation-1', 'command-1', reservation.token, 600_000);
    expect(new Date(command.availableAt).getTime()).toBeGreaterThan(previousCommandLease);
    expect(new Date(lock.availableAt).getTime()).toBeGreaterThan(previousLockLease);

    await expect(store.renewTurn('conversation-1', 'command-1', 'wrong-token', 600_000))
      .rejects.toThrow('CONVERSATION_COMMAND_RESERVATION_LOST');
  });

  it('claims committed events with a lease and acknowledges them with the same token', async () => {
    process.env.CONVERSATION_ENCRYPTION_KEYS = JSON.stringify({
      v1: Buffer.alloc(32, 5).toString('base64'),
    });
    process.env.CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION = 'v1';
    const { store, tables } = makeStore();
    const reservation = await reserve(store);
    const result = { conversationId: 'conversation-1', assistantMessage: 'reply' };
    await store.savePreparedResult(
      'conversation-1',
      'command-1',
      'owner-1',
      'fingerprint-secret',
      result,
      reservation.token,
    );
    await store.commitTurn(aggregate, {
      commandId: 'command-1',
      fingerprint: 'fingerprint-secret',
      result,
    }, 0, reservation.token);

    const claimed = await store.claimCommittedOutboxEvents(5, 60_000, 3);
    expect(claimed).toHaveLength(1);
    expect(claimed[0].eventType).toBe('conversation.turn.committed.v1');
    expect(claimed[0].payload).toEqual({
      conversationVersion: 1,
      commandId: 'command-1',
    });
    const row = tables.ConversationOutbox.find((event) =>
      event.eventType === 'conversation.turn.committed.v1',
    )!;
    expect(row.status).toBe('PROCESSING');
    expect(row.payload.dispatchTokenHash).not.toBe(claimed[0].token);

    await expect(store.completeCommittedOutboxEvent(claimed[0].id, 'wrong-token'))
      .rejects.toThrow('CONVERSATION_OUTBOX_LEASE_LOST');
    await store.completeCommittedOutboxEvent(claimed[0].id, claimed[0].token);
    expect(row.status).toBe('COMPLETED');
    expect(row.payload).not.toHaveProperty('dispatchTokenHash');
  });

  it('retries failed delivery with backoff and dead-letters after the attempt limit', async () => {
    process.env.CONVERSATION_ENCRYPTION_KEYS = JSON.stringify({
      v1: Buffer.alloc(32, 5).toString('base64'),
    });
    process.env.CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION = 'v1';
    const { store, tables } = makeStore();
    const reservation = await reserve(store);
    const result = { conversationId: 'conversation-1', assistantMessage: 'reply' };
    await store.savePreparedResult(
      'conversation-1',
      'command-1',
      'owner-1',
      'fingerprint-secret',
      result,
      reservation.token,
    );
    await store.commitTurn(aggregate, {
      commandId: 'command-1',
      fingerprint: 'fingerprint-secret',
      result,
    }, 0, reservation.token);

    const first = (await store.claimCommittedOutboxEvents(1, 60_000, 2))[0];
    await expect(store.failCommittedOutboxEvent(first.id, first.token, 'QUEUE_UNAVAILABLE', 2))
      .resolves.toBe('PENDING');
    const row = tables.ConversationOutbox.find((event) =>
      event.eventType === 'conversation.turn.committed.v1',
    )!;
    expect(row.status).toBe('PENDING');
    expect(row.payload.lastErrorCode).toBe('QUEUE_UNAVAILABLE');
    expect(await store.claimCommittedOutboxEvents(1, 60_000, 2)).toEqual([]);

    row.availableAt = new Date(Date.now() - 1);
    const second = (await store.claimCommittedOutboxEvents(1, 60_000, 2))[0];
    await expect(store.failCommittedOutboxEvent(second.id, second.token, 'QUEUE_UNAVAILABLE', 2))
      .resolves.toBe('FAILED');
    expect(row.status).toBe('FAILED');
    expect(row.payload.dispatchTokenHash).toBeUndefined();
  });

  it('rejects a second worker while the command lease is active', async () => {
    const { store } = makeStore();
    await reserve(store);
    await expect(reserve(store)).rejects.toThrow('CONVERSATION_COMMAND_IN_PROGRESS');
  });

  it('serializes different command ids for the same conversation', async () => {
    const { store } = makeStore();
    await reserve(store);
    await expect(store.reserveTurn({
      conversationId: 'conversation-1',
      actorId: 'owner-1',
      commandId: 'command-2',
      locale: 'fa',
      fingerprint: 'another-command',
    })).rejects.toThrow('CONVERSATION_COMMAND_IN_PROGRESS');
  });

  it('allows a retry after a failed handler releases its reservation', async () => {
    const { store } = makeStore();
    const first = await reserve(store);
    await store.releaseTurn('conversation-1', 'command-1', first.token);
    const second = await reserve(store);
    expect(second.token).not.toBe(first.token);
  });

  it('rejects reuse of a command id with a different request fingerprint', async () => {
    const { store } = makeStore();
    await reserve(store);
    await expect(store.reserveTurn({
      conversationId: 'conversation-1',
      actorId: 'owner-1',
      commandId: 'command-1',
      locale: 'fa',
      fingerprint: 'different-request',
    })).rejects.toThrow('CONVERSATION_COMMAND_ID_CONFLICT');
  });
});
