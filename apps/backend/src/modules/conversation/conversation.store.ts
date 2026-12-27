import type {
  ConversationAggregate,
  ConversationReceipt,
} from './conversation.types.js';

export interface ConversationTurnReservationInput {
  conversationId: string;
  actorId: string;
  commandId: string;
  locale: string;
  fingerprint: string;
  leaseMs?: number;
}

export interface ConversationTurnReservation {
  token: string;
}

/**
 * Persistence port for conversation turns.
 *
 * Durable implementations must reserve a command before invoking its handler,
 * then atomically commit the transcript, receipt and completion outbox event.
 */
export abstract class ConversationStore {
  abstract get(conversationId: string): Promise<ConversationAggregate | null>;
  abstract getReceipt<T = unknown>(
    conversationId: string,
    commandId: string,
    actorId?: string,
  ): Promise<ConversationReceipt<T> | null>;
  abstract reserveTurn(
    input: ConversationTurnReservationInput,
  ): Promise<ConversationTurnReservation | null>;
  abstract renewTurn(
    conversationId: string,
    commandId: string,
    reservationToken: string,
    leaseMs?: number,
  ): Promise<void>;
  abstract getPreparedResult<T = unknown>(
    conversationId: string,
    commandId: string,
    actorId: string,
    fingerprint: string,
  ): Promise<T | null>;
  abstract savePreparedResult<T = unknown>(
    conversationId: string,
    commandId: string,
    actorId: string,
    fingerprint: string,
    result: T,
    reservationToken: string,
  ): Promise<void>;
  abstract releaseTurn(
    conversationId: string,
    commandId: string,
    reservationToken: string,
  ): Promise<void>;
  abstract commitTurn<T = unknown>(
    aggregate: ConversationAggregate,
    receipt: ConversationReceipt<T>,
    expectedVersion: number | null,
    reservationToken: string,
  ): Promise<void>;
}
