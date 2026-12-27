import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable } from '@nestjs/common';
import type {
  DiscoveryCommandReceipt,
  DiscoverySessionAggregate,
} from './discovery.types.js';
import { DiscoverySessionStore } from './discovery-session.store.js';

interface DiscoverySessionTransaction {
  sessionId: string;
  aggregate: DiscoverySessionAggregate | null;
  receipts: Map<string, DiscoveryCommandReceipt>;
}

/**
 * Process-local repository used until a separately approved durable
 * persistence design is implemented. Transactions provide isolation and
 * rollback only inside this Node.js process; they are not durable and are
 * not suitable for multi-instance production use.
 */
@Injectable()
export class DiscoverySessionRepository extends DiscoverySessionStore {
  private readonly sessions = new Map<string, DiscoverySessionAggregate>();
  private readonly receipts = new Map<string, DiscoveryCommandReceipt>();
  private readonly locks = new Map<string, Promise<void>>();
  private readonly transactionContext =
    new AsyncLocalStorage<DiscoverySessionTransaction>();

  async load(sessionId: string): Promise<DiscoverySessionAggregate | null> {
    return this.get(sessionId);
  }

  get(sessionId: string): DiscoverySessionAggregate | null {
    const transaction = this.contextFor(sessionId);
    const aggregate = transaction
      ? transaction.aggregate
      : this.sessions.get(sessionId) ?? null;
    return aggregate ? structuredClone(aggregate) : null;
  }

  create(aggregate: DiscoverySessionAggregate): void {
    const sessionId = aggregate.state.sessionId;
    const transaction = this.contextFor(sessionId);
    const current = transaction
      ? transaction.aggregate
      : this.sessions.get(sessionId);

    if (current) throw new Error('DISCOVERY_SESSION_ALREADY_EXISTS');

    if (transaction) transaction.aggregate = structuredClone(aggregate);
    else this.sessions.set(sessionId, structuredClone(aggregate));
  }

  save(aggregate: DiscoverySessionAggregate): void {
    const sessionId = aggregate.state.sessionId;
    const transaction = this.contextFor(sessionId);
    const current = transaction
      ? transaction.aggregate
      : this.sessions.get(sessionId);

    if (!current) throw new Error('DISCOVERY_SESSION_NOT_FOUND');

    if (transaction) transaction.aggregate = structuredClone(aggregate);
    else this.sessions.set(sessionId, structuredClone(aggregate));
  }

  getReceipt<T = unknown>(
    sessionId: string,
    commandId: string,
  ): DiscoveryCommandReceipt<T> | null {
    const transaction = this.contextFor(sessionId);
    const value = transaction
      ? transaction.receipts.get(commandId)
      : this.receipts.get(this.receiptKey(sessionId, commandId));
    return value ? structuredClone(value) as DiscoveryCommandReceipt<T> : null;
  }

  saveReceipt(
    sessionId: string,
    receipt: DiscoveryCommandReceipt,
  ): void {
    const transaction = this.contextFor(sessionId);
    if (transaction) {
      transaction.receipts.set(receipt.commandId, structuredClone(receipt));
      return;
    }
    this.receipts.set(
      this.receiptKey(sessionId, receipt.commandId),
      structuredClone(receipt),
    );
  }

  async withTransaction<T>(
    sessionId: string,
    operation: () => Promise<T> | T,
    _locale = 'fa',
  ): Promise<T> {
    if (!sessionId?.trim()) {
      throw new Error('DISCOVERY_TRANSACTION_SESSION_REQUIRED');
    }

    const active = this.transactionContext.getStore();
    if (active) {
      if (active.sessionId !== sessionId) {
        throw new Error('DISCOVERY_CROSS_SESSION_TRANSACTION_NOT_SUPPORTED');
      }
      // Nested same-session calls participate in the outer unit of work.
      return operation();
    }

    return this.withLock(sessionId, async () => {
      const transaction: DiscoverySessionTransaction = {
        sessionId,
        aggregate: this.cloneAggregate(this.sessions.get(sessionId) ?? null),
        receipts: new Map(
          this.receiptEntries(sessionId).map(([commandId, receipt]) => [
            commandId,
            structuredClone(receipt),
          ]),
        ),
      };

      return this.transactionContext.run(transaction, async () => {
        // Staged changes are invisible to readers outside this async context.
        // If any step throws, no staged aggregate or receipt is published.
        const result = await operation();

        if (transaction.aggregate) {
          this.sessions.set(sessionId, structuredClone(transaction.aggregate));
        } else {
          this.sessions.delete(sessionId);
        }

        this.deleteReceiptEntries(sessionId);
        for (const [commandId, receipt] of transaction.receipts) {
          this.receipts.set(
            this.receiptKey(sessionId, commandId),
            structuredClone(receipt),
          );
        }
        return result;
      });
    });
  }

  private contextFor(sessionId: string): DiscoverySessionTransaction | null {
    const transaction = this.transactionContext.getStore();
    if (transaction && transaction.sessionId !== sessionId) {
      throw new Error('DISCOVERY_CROSS_SESSION_TRANSACTION_NOT_SUPPORTED');
    }
    return transaction ?? null;
  }

  private async withLock<T>(
    sessionId: string,
    operation: () => Promise<T>,
  ): Promise<T> {
    const previous = this.locks.get(sessionId) ?? Promise.resolve();
    let release!: () => void;
    const current = new Promise<void>((resolve) => { release = resolve; });
    const tail = previous.then(() => current);
    this.locks.set(sessionId, tail);
    await previous;
    try {
      return await operation();
    } finally {
      release();
      if (this.locks.get(sessionId) === tail) this.locks.delete(sessionId);
    }
  }

  private receiptEntries(
    sessionId: string,
  ): Array<[string, DiscoveryCommandReceipt]> {
    const entries: Array<[string, DiscoveryCommandReceipt]> = [];
    for (const [key, receipt] of this.receipts) {
      const [storedSessionId, commandId] = JSON.parse(key) as [string, string];
      if (storedSessionId === sessionId) entries.push([commandId, receipt]);
    }
    return entries;
  }

  private deleteReceiptEntries(sessionId: string): void {
    for (const key of this.receipts.keys()) {
      const [storedSessionId] = JSON.parse(key) as [string, string];
      if (storedSessionId === sessionId) this.receipts.delete(key);
    }
  }

  private receiptKey(sessionId: string, commandId: string): string {
    return JSON.stringify([sessionId, commandId]);
  }

  private cloneAggregate(
    aggregate: DiscoverySessionAggregate | null,
  ): DiscoverySessionAggregate | null {
    return aggregate ? structuredClone(aggregate) : null;
  }
}