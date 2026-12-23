import type {
  DiscoveryCommandReceipt,
  DiscoverySessionAggregate,
} from './discovery.types.js';

/**
 * Persistence port for Discovery.
 *
 * The current in-memory repository implements this contract.
 * A durable adapter can replace it after the physical data design
 * and migration strategy receive separate approval.
 */
export abstract class DiscoverySessionStore {
  abstract get(sessionId: string): DiscoverySessionAggregate | null;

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
}