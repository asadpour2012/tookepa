import { randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConversationEncryptionService } from '../conversation/conversation-encryption.service.js';
import { UserMemoryService } from './user-memory.service.js';

const originalKeys = process.env.CONVERSATION_ENCRYPTION_KEYS;
const originalActive = process.env.CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION;
const originalEnabled = process.env.USER_MEMORY_ENABLED;

function makeService() {
  const tables: Record<string, Record<string, any>[]> = {
    UserMemoryItem: [],
    MemoryEvidence: [],
  };
  const model = (name: string) => ({
    where(filter: Record<string, unknown>) {
      const matches = () => tables[name].filter((row) =>
        Object.entries(filter).every(([key, value]) => row[key] === value),
      );
      const query: any = {
        async first() { return matches()[0]; },
        async all() { return matches(); },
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
        UserMemoryItem: model('UserMemoryItem'),
        MemoryEvidence: model('MemoryEvidence'),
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
    service: new UserMemoryService(prisma as never, new ConversationEncryptionService()),
    tables,
  };
}

function configure(): void {
  vi.stubEnv('USER_MEMORY_ENABLED', 'true');
  vi.stubEnv('CONVERSATION_ENCRYPTION_KEYS', JSON.stringify({
    v1: Buffer.alloc(32, 7).toString('base64'),
  }));
  vi.stubEnv('CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION', 'v1');
}

afterEach(() => {
  if (originalKeys === undefined) delete process.env.CONVERSATION_ENCRYPTION_KEYS;
  else process.env.CONVERSATION_ENCRYPTION_KEYS = originalKeys;
  if (originalActive === undefined) delete process.env.CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION;
  else process.env.CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION = originalActive;
  if (originalEnabled === undefined) delete process.env.USER_MEMORY_ENABLED;
  else process.env.USER_MEMORY_ENABLED = originalEnabled;
});

describe('UserMemoryService', () => {
  it('fails closed until durable memory is explicitly enabled', async () => {
    vi.stubEnv('USER_MEMORY_ENABLED', 'false');
    const { service } = makeService();
    await expect(service.list('user-1')).rejects.toThrow('USER_MEMORY_NOT_ENABLED');
  });

  it('creates encrypted candidates and requires explicit confirmation', async () => {
    configure();
    const { service, tables } = makeService();
    const candidate = await service.createCandidate('user-1', 'INTEREST', 'I enjoy astronomy.', 'en');

    expect(candidate.status).toBe('CANDIDATE');
    expect(candidate.content).toBe('I enjoy astronomy.');
    expect(tables.UserMemoryItem).toHaveLength(1);
    expect(tables.MemoryEvidence).toHaveLength(1);
    expect(tables.UserMemoryItem[0].encryptedContent).not.toContain('astronomy');
    expect(tables.MemoryEvidence[0].provenance).toBe('USER_EXPLICIT_CANDIDATE');
    await expect(service.getContextIfEnabled('user-1')).resolves.toEqual([]);

    const confirmed = await service.confirm('user-1', candidate.id);
    expect(confirmed.status).toBe('CONFIRMED');
    expect(confirmed.confirmedAt).not.toBeNull();
    await expect(service.getConfirmedContext('user-1')).resolves.toEqual([
      { category: 'INTEREST', content: 'I enjoy astronomy.' },
    ]);
    await expect(service.getContextIfEnabled('user-1')).resolves.toEqual([
      { category: 'INTEREST', content: 'I enjoy astronomy.' },
    ]);
  });

  it('resets corrected memory to candidate until the user confirms again', async () => {
    configure();
    const { service, tables } = makeService();
    const candidate = await service.createCandidate('user-1', 'GOAL', 'I want to learn design.', 'en');
    await service.confirm('user-1', candidate.id);

    const corrected = await service.correct('user-1', candidate.id, 'I want to learn product design.', 'en');
    expect(corrected.status).toBe('CANDIDATE');
    expect(corrected.confirmedAt).toBeNull();
    expect(tables.MemoryEvidence.map((item) => item.provenance)).toEqual([
      'USER_EXPLICIT_CANDIDATE',
      'USER_CONFIRMED',
      'USER_CORRECTION',
    ]);
  });

  it('rejects identity and child-related content from memory candidates', async () => {
    configure();
    const { service } = makeService();
    await expect(service.createCandidate('user-1', 'PREFERENCE', 'My phone number is +1 555 123 4567.', 'en'))
      .rejects.toThrow('USER_MEMORY_CONTENT_RESTRICTED');
    await expect(service.createCandidate('user-1', 'LEARNING_CONTEXT', 'My child is in school.', 'en'))
      .rejects.toThrow('USER_MEMORY_CONTENT_RESTRICTED');
  });

  it('clears encrypted content when a candidate is rejected', async () => {
    configure();
    const { service, tables } = makeService();
    const candidate = await service.createCandidate('user-1', 'PREFERENCE', 'I prefer concise explanations.', 'en');
    await service.reject('user-1', candidate.id);

    expect(tables.UserMemoryItem[0].status).toBe('REJECTED');
    expect(tables.MemoryEvidence[tables.MemoryEvidence.length - 1].provenance).toBe('USER_REJECTED');
    expect(await service.list('user-1')).toEqual([]);
    const plaintext = new ConversationEncryptionService().decrypt(
      tables.UserMemoryItem[0].encryptedContent,
      `user-memory:user-1:${candidate.id}:content`,
      tables.UserMemoryItem[0].encryptionKeyVersion,
    );
    expect(plaintext).toBe('');
  });

  it('soft-deletes only the authenticated owner memory item', async () => {
    configure();
    const { service, tables } = makeService();
    const candidate = await service.createCandidate('user-1', 'INTEREST', 'I enjoy astronomy.', 'en');
    await expect(service.delete('another-user', candidate.id)).rejects.toThrow('USER_MEMORY_ITEM_NOT_FOUND');
    await service.delete('user-1', candidate.id);
    expect(tables.UserMemoryItem[0].status).toBe('DELETED');
    expect(tables.UserMemoryItem[0].deletedAt).toBeInstanceOf(Date);
    expect(tables.MemoryEvidence[tables.MemoryEvidence.length - 1].provenance).toBe('USER_DELETED');
  });

  it('deletes every active memory item for one owner and leaves other owners untouched', async () => {
    configure();
    const { service, tables } = makeService();
    const first = await service.createCandidate('user-1', 'INTEREST', 'I enjoy astronomy.', 'en');
    const second = await service.createCandidate('user-1', 'GOAL', 'I want to learn drawing.', 'en');
    await service.createCandidate('user-2', 'PREFERENCE', 'I prefer concise explanations.', 'en');

    await expect(service.deleteAll('user-1')).resolves.toBe(2);
    expect(tables.UserMemoryItem.filter((item) => item.userId === 'user-1').every((item) => item.status === 'DELETED')).toBe(true);
    expect(tables.UserMemoryItem.find((item) => item.id !== first.id && item.id !== second.id)?.status).toBe('CANDIDATE');
  });

  it('cannot confirm a candidate after its expiry deadline, even before a list or cleanup request', async () => {
    configure();
    const { service, tables } = makeService();
    const candidate = await service.createCandidate('user-1', 'GOAL', 'I want to learn drawing.', 'en');
    tables.UserMemoryItem[0].expiresAt = new Date(Date.now() - 1000);

    await expect(service.confirm('user-1', candidate.id)).rejects.toThrow('USER_MEMORY_ITEM_NOT_FOUND');
    expect(tables.UserMemoryItem[0].status).toBe('EXPIRED');
    expect(tables.MemoryEvidence[tables.MemoryEvidence.length - 1].provenance).toBe('SYSTEM_EXPIRED');
  });

  it('expires candidates after their retention deadline', async () => {
    configure();
    const { service, tables } = makeService();
    const candidate = await service.createCandidate('user-1', 'GOAL', 'I want to learn drawing.', 'en');
    tables.UserMemoryItem[0].expiresAt = new Date(Date.now() - 1000);

    await expect(service.expireDueItems('user-1')).resolves.toBe(1);
    expect(tables.UserMemoryItem[0].status).toBe('EXPIRED');
    expect(tables.MemoryEvidence[tables.MemoryEvidence.length - 1].provenance).toBe('SYSTEM_EXPIRED');
    await expect(service.confirm('user-1', candidate.id)).rejects.toThrow('USER_MEMORY_ITEM_NOT_FOUND');
  });
});
