import { Injectable } from '@nestjs/common';
import type {
  DiscoveryCommandReceipt,
  DiscoverySessionAggregate,
} from './discovery.types.js';

/**
 * Process-local repository used until a separately approved durable
 * persistence design is implemented. It is server-side (never client state),
 * but is not durable and is not suitable for multi-instance production use.
 */
@Injectable()
export class DiscoverySessionRepository {
  private readonly sessions = new Map<string, DiscoverySessionAggregate>();
  private readonly receipts = new Map<string, DiscoveryCommandReceipt>();

  get(sessionId: string): DiscoverySessionAggregate | null {
    const aggregate = this.sessions.get(sessionId);
    return aggregate ? this.cloneAggregate(aggregate) : null;
  }

  create(aggregate: DiscoverySessionAggregate): void {
    const sessionId = aggregate.state.sessionId;
    if (this.sessions.has(sessionId)) {
      throw new Error('DISCOVERY_SESSION_ALREADY_EXISTS');
    }
    this.sessions.set(sessionId, this.cloneAggregate(aggregate));
  }

  save(aggregate: DiscoverySessionAggregate): void {
    if (!this.sessions.has(aggregate.state.sessionId)) {
      throw new Error('DISCOVERY_SESSION_NOT_FOUND');
    }
    this.sessions.set(
      aggregate.state.sessionId,
      this.cloneAggregate(aggregate),
    );
  }

  getReceipt(
    sessionId: string,
    commandId: string,
  ): DiscoveryCommandReceipt | null {
    const receipt = this.receipts.get(this.receiptKey(sessionId, commandId));
    return receipt ? structuredClone(receipt) : null;
  }

  saveReceipt(
    sessionId: string,
    receipt: DiscoveryCommandReceipt,
  ): void {
    this.receipts.set(
      this.receiptKey(sessionId, receipt.commandId),
      structuredClone(receipt),
    );
  }

  private receiptKey(sessionId: string, commandId: string): string {
    return `${sessionId}:${commandId}`;
  }

  private cloneAggregate(
    aggregate: DiscoverySessionAggregate,
  ): DiscoverySessionAggregate {
    return structuredClone(aggregate);
  }
}