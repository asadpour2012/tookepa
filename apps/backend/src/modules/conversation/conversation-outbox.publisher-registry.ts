import { Injectable } from '@nestjs/common';
import type { ConversationOutboxPublisher } from './conversation-outbox.dispatcher.js';

/**
 * Single durable-outbox sink registry. A consuming module registers one
 * publisher during module initialization; the worker starts only after all
 * modules have had a chance to register it.
 */
@Injectable()
export class ConversationOutboxPublisherRegistry {
  private publisher: ConversationOutboxPublisher | null = null;

  register(publisher: ConversationOutboxPublisher): () => void {
    if (typeof publisher !== 'function') {
      throw new Error('CONVERSATION_OUTBOX_PUBLISHER_INVALID');
    }
    if (this.publisher && this.publisher !== publisher) {
      throw new Error('CONVERSATION_OUTBOX_PUBLISHER_ALREADY_REGISTERED');
    }
    this.publisher = publisher;
    return () => {
      if (this.publisher === publisher) this.publisher = null;
    };
  }

  hasPublisher(): boolean {
    return this.publisher !== null;
  }

  async publish(event: Parameters<ConversationOutboxPublisher>[0]): Promise<void> {
    if (!this.publisher) throw new Error('CONVERSATION_OUTBOX_PUBLISHER_REQUIRED');
    await this.publisher(event);
  }
}
