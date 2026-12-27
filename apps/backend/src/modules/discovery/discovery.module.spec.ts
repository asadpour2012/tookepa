import { describe, expect, it, vi } from 'vitest';
import { resolveDiscoverySessionStore } from './discovery.module.js';
import { ConversationEncryptionService } from '../conversation/conversation-encryption.service.js';
import { DiscoverySessionRepository } from './domain/discovery-session.repository.js';
import { PrismaDiscoverySessionStore } from './domain/prisma-discovery-session.store.js';

describe('Discovery persistence driver', () => {
  it('keeps the in-memory repository as the safe default', () => {
    const memory = {} as DiscoverySessionRepository;
    const durable = {} as PrismaDiscoverySessionStore;
    const encryption = { assertConfigured: vi.fn() } as unknown as ConversationEncryptionService;
    expect(resolveDiscoverySessionStore(undefined, memory, durable, encryption)).toBe(memory);
    expect(encryption.assertConfigured).not.toHaveBeenCalled();
  });

  it('requires a configured encryption keyring before selecting Prisma', () => {
    const memory = {} as DiscoverySessionRepository;
    const durable = {} as PrismaDiscoverySessionStore;
    const encryption = { assertConfigured: vi.fn() } as unknown as ConversationEncryptionService;
    expect(resolveDiscoverySessionStore('prisma', memory, durable, encryption)).toBe(durable);
    expect(encryption.assertConfigured).toHaveBeenCalledOnce();
  });

  it('rejects unknown persistence driver values instead of silently falling back', () => {
    expect(() => resolveDiscoverySessionStore(
      'unknown',
      {} as DiscoverySessionRepository,
      {} as PrismaDiscoverySessionStore,
      { assertConfigured: vi.fn() } as unknown as ConversationEncryptionService,
    )).toThrow('DISCOVERY_PERSISTENCE_DRIVER_INVALID');
  });
});
