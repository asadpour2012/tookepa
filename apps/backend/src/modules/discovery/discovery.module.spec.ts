import { describe, expect, it } from 'vitest';
import { resolveDiscoverySessionStore } from './discovery.module.js';
import { DiscoverySessionRepository } from './domain/discovery-session.repository.js';
import { PrismaDiscoverySessionStore } from './domain/prisma-discovery-session.store.js';

describe('Discovery persistence driver', () => {
  it('keeps the in-memory repository as the safe default', () => {
    const memory = {} as DiscoverySessionRepository;
    const durable = {} as PrismaDiscoverySessionStore;
    expect(resolveDiscoverySessionStore(undefined, memory, durable)).toBe(memory);
  });

  it('selects the durable repository only when explicitly requested', () => {
    const memory = {} as DiscoverySessionRepository;
    const durable = {} as PrismaDiscoverySessionStore;
    expect(resolveDiscoverySessionStore('prisma', memory, durable)).toBe(durable);
  });

  it('rejects unknown persistence driver values instead of silently falling back', () => {
    expect(() => resolveDiscoverySessionStore(
      'unknown',
      {} as DiscoverySessionRepository,
      {} as PrismaDiscoverySessionStore,
    )).toThrow('DISCOVERY_PERSISTENCE_DRIVER_INVALID');
  });
});
