import type {
  ConversationAggregate,
  ConversationReceipt,
} from './conversation.types.js';

export abstract class ConversationStore {
  abstract get(conversationId: string): Promise<ConversationAggregate | null>;
  abstract getReceipt<T = unknown>(
    conversationId: string,
    commandId: string,
    actorId?: string,
  ): Promise<ConversationReceipt<T> | null>;
  abstract commitTurn<T = unknown>(
    aggregate: ConversationAggregate,
    receipt: ConversationReceipt<T>,
    expectedVersion: number | null,
  ): Promise<void>;
}
