import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import {
  ConversationOutboxDispatcher,
  type ConversationOutboxDispatchResult,
} from './conversation-outbox.dispatcher.js';

import { ConversationOutboxPublisherRegistry } from './conversation-outbox.publisher-registry.js';

export interface ConversationOutboxWorkerSnapshot {
  enabled: boolean;
  running: boolean;
  batches: number;
  claimed: number;
  completed: number;
  retried: number;
  deadLettered: number;
  leaseLost: number;
  lastRunAt: string | null;
  lastErrorCode: string | null;
}

function boundedInteger(value: string | undefined, fallback: number, min: number, max: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) ? Math.max(min, Math.min(max, parsed)) : fallback;
}

function errorCode(error: unknown): string {
  if (error instanceof Error && /^[A-Z0-9_]{1,64}$/.test(error.message)) return error.message;
  return 'OUTBOX_DISPATCH_FAILED';
}

/**
 * Optional polling host for the durable outbox.
 *
 * It is deliberately disabled by default and refuses to start when enabled
 * without an explicitly registered publisher. The publisher must apply its
 * own bounded network timeout and idempotency policy. Delivery is at-least-once:
 * a crash after downstream acceptance but before acknowledgement can replay an event.
 */
@Injectable()
export class ConversationOutboxWorker implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(ConversationOutboxWorker.name);
  private readonly enabled = process.env.CONVERSATION_OUTBOX_WORKER_ENABLED === 'true';
  private readonly pollIntervalMs = boundedInteger(
    process.env.CONVERSATION_OUTBOX_POLL_INTERVAL_MS,
    2_000,
    250,
    60_000,
  );
  private readonly batchSize = boundedInteger(
    process.env.CONVERSATION_OUTBOX_BATCH_SIZE,
    10,
    1,
    100,
  );
  private stopped = true;
  private timer: NodeJS.Timeout | null = null;
  private wakeResolve: (() => void) | null = null;
  private loopPromise: Promise<void> | null = null;
  private readonly totals = {
    batches: 0,
    claimed: 0,
    completed: 0,
    retried: 0,
    deadLettered: 0,
    leaseLost: 0,
  };
  private lastRunAt: string | null = null;
  private lastErrorCode: string | null = null;

  constructor(
    private readonly dispatcher: ConversationOutboxDispatcher,
    private readonly publishers: ConversationOutboxPublisherRegistry,
  ) {}

  onApplicationBootstrap(): void {
    if (!this.enabled) return;
    if (!this.publishers.hasPublisher()) {
      throw new Error('CONVERSATION_OUTBOX_PUBLISHER_REQUIRED');
    }
    this.stopped = false;
    this.loopPromise = this.runLoop();
  }

  async onModuleDestroy(): Promise<void> {
    this.stopped = true;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    const wake = this.wakeResolve;
    this.wakeResolve = null;
    wake?.();
    await this.loopPromise;
    this.loopPromise = null;
  }

  async dispatchOnce(): Promise<ConversationOutboxDispatchResult> {
    if (!this.publishers.hasPublisher()) throw new Error('CONVERSATION_OUTBOX_PUBLISHER_REQUIRED');
    try {
      const result = await this.dispatcher.dispatchBatch(
        (event) => this.publishers.publish(event),
        this.batchSize,
      );
      this.totals.batches += 1;
      this.totals.claimed += result.claimed;
      this.totals.completed += result.completed;
      this.totals.retried += result.retried;
      this.totals.deadLettered += result.deadLettered;
      this.totals.leaseLost += result.leaseLost;
      this.lastRunAt = new Date().toISOString();
      this.lastErrorCode = null;
      this.logger.log(
        `outbox_batch claimed=${result.claimed} completed=${result.completed} retried=${result.retried} deadLettered=${result.deadLettered} leaseLost=${result.leaseLost}`,
      );
      return result;
    } catch (error) {
      this.lastRunAt = new Date().toISOString();
      this.lastErrorCode = errorCode(error);
      this.logger.error(`outbox_batch_failed code=${this.lastErrorCode}`);
      throw error;
    }
  }

  snapshot(): ConversationOutboxWorkerSnapshot {
    return {
      enabled: this.enabled,
      running: !this.stopped && this.loopPromise !== null,
      ...this.totals,
      lastRunAt: this.lastRunAt,
      lastErrorCode: this.lastErrorCode,
    };
  }

  private async runLoop(): Promise<void> {
    while (!this.stopped) {
      try {
        await this.dispatchOnce();
      } catch {
        // The durable rows remain pending/leased. The next poll retries safely.
      }
      if (this.stopped) break;
      await new Promise<void>((resolve) => {
        this.wakeResolve = resolve;
        this.timer = setTimeout(() => {
          this.timer = null;
          this.wakeResolve = null;
          resolve();
        }, this.pollIntervalMs);
      });
    }
  }
}
