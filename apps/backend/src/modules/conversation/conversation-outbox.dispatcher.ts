import { Injectable } from '@nestjs/common';
import { PrismaConversationStore } from './prisma-conversation.store.js';

export interface ConversationCommittedEvent {
  id: string;
  conversationId: string;
  commandId: string;
  eventType: string;
  payload: Record<string, unknown>;
  attempts: number;
}

export type ConversationOutboxPublisher = (
  event: ConversationCommittedEvent,
) => Promise<void>;

export interface ConversationOutboxDispatchResult {
  claimed: number;
  completed: number;
  retried: number;
  deadLettered: number;
  leaseLost: number;
}

/**
 * Pull-based dispatcher for committed conversation events.
 *
 * The publisher is supplied by the worker that owns the downstream delivery
 * contract. No webhook, external queue, or implicit consumer is configured by
 * default. Events remain durable until a publisher acknowledges them.
 */
@Injectable()
export class ConversationOutboxDispatcher {
  constructor(private readonly store: PrismaConversationStore) {}

  async dispatchBatch(
    publish: ConversationOutboxPublisher,
    limit = 10,
  ): Promise<ConversationOutboxDispatchResult> {
    const claimed = await this.store.claimCommittedOutboxEvents(limit);
    const result: ConversationOutboxDispatchResult = {
      claimed: claimed.length,
      completed: 0,
      retried: 0,
      deadLettered: 0,
      leaseLost: 0,
    };

    for (const event of claimed) {
      try {
        await publish({
          id: event.id,
          conversationId: event.conversationId,
          commandId: event.commandId,
          eventType: event.eventType,
          payload: event.payload,
          attempts: event.attempts,
        });
        await this.store.completeCommittedOutboxEvent(event.id, event.token);
        result.completed += 1;
      } catch (error) {
        const errorCode = error instanceof Error && /^[A-Z0-9_]{1,64}$/.test(error.message)
          ? error.message
          : 'OUTBOX_PUBLISH_FAILED';
        try {
          const state = await this.store.failCommittedOutboxEvent(
            event.id,
            event.token,
            errorCode,
          );
          if (state === 'FAILED') result.deadLettered += 1;
          else result.retried += 1;
        } catch {
          // A different worker may have reclaimed the lease. Do not acknowledge
          // or overwrite its delivery state.
          result.leaseLost += 1;
        }
      }
    }
    return result;
  }
}
