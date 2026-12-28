import type {
  DiscoveryCommandReceipt,
  DiscoverySessionAggregate,
} from './discovery.types.js';

/**
 * Persistence port for Discovery.
 *
 * The in-memory repository remains the active runtime binding until the
 * durable adapter passes PostgreSQL integration, encryption, and restart tests.
 * The Prisma implementation is registered separately and is not yet bound.
 */
export abstract class DiscoverySessionStore {
  /** Synchronous access is restricted to the active withTransaction scope. */
  abstract get(sessionId: string): DiscoverySessionAggregate | null;
  abstract load(sessionId: string): Promise<DiscoverySessionAggregate | null>;
  abstract create(aggregate: DiscoverySessionAggregate): void;
  abstract save(aggregate: DiscoverySessionAggregate): void;
  abstract getReceipt<T = unknown>(
    sessionId: string,
    commandId: string,
  ): DiscoveryCommandReceipt<T> | null;
  abstract saveReceipt(
    sessionId: string,
    receipt: DiscoveryCommandReceipt,
  ): void;

  /**
   * Runs one logical session operation against an isolated working copy.
   * Implementations publish aggregate and receipt changes together only
   * after the callback succeeds, and discard them on failure.
   */
  abstract withTransaction<T>(
    sessionId: string,
    operation: () => Promise<T> | T,
    locale?: string,
  ): Promise<T>;
}