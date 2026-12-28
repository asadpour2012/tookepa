import { describe, expect, it, vi } from 'vitest';
import { resolveConversationStore } from './conversation.module.js';
import { ConversationEncryptionService } from './conversation-encryption.service.js';
import { InMemoryConversationStore } from './in-memory-conversation.store.js';
import { PrismaConversationStore } from './prisma-conversation.store.js';

describe('Conversation persistence driver', () => {
  it('keeps the in-memory adapter as the safe default', () => {
    const memory = {} as InMemoryConversationStore;
    const durable = {} as PrismaConversationStore;
    const encryption = { assertConfigured: vi.fn() } as unknown as ConversationEncryptionService;

    expect(resolveConversationStore(undefined, memory, durable, encryption)).toBe(memory);
    expect(encryption.assertConfigured).not.toHaveBeenCalled();
  });

  it('requires a configured encryption keyring before selecting Prisma', () => {
    const memory = {} as InMemoryConversationStore;
    const durable = {} as PrismaConversationStore;
    const encryption = { assertConfigured: vi.fn() } as unknown as ConversationEncryptionService;

    expect(resolveConversationStore('prisma', memory, durable, encryption)).toBe(durable);
    expect(encryption.assertConfigured).toHaveBeenCalledOnce();
  });

  it('rejects unknown persistence driver values instead of silently falling back', () => {
    expect(() => resolveConversationStore(
      'unknown',
      {} as InMemoryConversationStore,
      {} as PrismaConversationStore,
      { assertConfigured: vi.fn() } as unknown as ConversationEncryptionService,
    )).toThrow('CONVERSATION_PERSISTENCE_DRIVER_INVALID');
  });
});
