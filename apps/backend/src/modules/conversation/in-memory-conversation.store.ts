import { Injectable } from '@nestjs/common';
import type {
  ConversationAggregate,
  ConversationReceipt,
} from './conversation.types.js';
import { ConversationStore } from './conversation.store.js';

@Injectable()
export class InMemoryConversationStore extends ConversationStore {
  private readonly conversations = new Map<string, ConversationAggregate>();
  private readonly receipts = new Map<string, ConversationReceipt>();

  async get(conversationId: string): Promise<ConversationAggregate | null> {
    const value = this.conversations.get(conversationId);
    return value ? structuredClone(value) : null;
  }

  async getReceipt<T = unknown>(
    conversationId: string,
    commandId: string,
    actorId?: string,
  ): Promise<ConversationReceipt<T> | null> {
    const conversation = this.conversations.get(conversationId);
    if (actorId && conversation && conversation.actorId !== actorId) {
      throw new Error('CONVERSATION_ACCESS_DENIED');
    }
    const value = this.receipts.get(this.key(conversationId, commandId));
    return value ? structuredClone(value) as ConversationReceipt<T> : null;
  }

  async commitTurn<T = unknown>(
    aggregate: ConversationAggregate,
    receipt: ConversationReceipt<T>,
    expectedVersion: number | null,
  ): Promise<void> {
    const current = this.conversations.get(aggregate.conversationId);
    if (expectedVersion === null ? Boolean(current) : current?.version !== expectedVersion) {
      throw new Error('CONVERSATION_VERSION_CONFLICT');
    }
    this.conversations.set(aggregate.conversationId, structuredClone(aggregate));
    this.receipts.set(
      this.key(aggregate.conversationId, receipt.commandId),
      structuredClone(receipt),
    );
  }

  private key(conversationId: string, commandId: string): string {
    return JSON.stringify([conversationId, commandId]);
  }
}
