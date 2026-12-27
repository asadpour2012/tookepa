import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type {
  ConversationAggregate,
  ConversationReceipt,
} from './conversation.types.js';
import {
  ConversationStore,
  type ConversationTurnReservation,
  type ConversationTurnReservationInput,
} from './conversation.store.js';

interface InMemoryReservation extends ConversationTurnReservation {
  fingerprint: string;
  expiresAt: number;
  completed: boolean;
}

@Injectable()
export class InMemoryConversationStore extends ConversationStore {
  private readonly conversations = new Map<string, ConversationAggregate>();
  private readonly receipts = new Map<string, ConversationReceipt>();
  private readonly reservations = new Map<string, InMemoryReservation>();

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

  async reserveTurn(
    input: ConversationTurnReservationInput,
  ): Promise<ConversationTurnReservation | null> {
    const conversation = this.conversations.get(input.conversationId);
    if (conversation && conversation.actorId !== input.actorId) {
      throw new Error('CONVERSATION_ACCESS_DENIED');
    }
    if (conversation && conversation.status !== 'ACTIVE') {
      throw new Error('CONVERSATION_NOT_ACTIVE');
    }

    const key = this.key(input.conversationId, input.commandId);
    const existing = this.reservations.get(key);
    if (existing) {
      if (existing.fingerprint !== input.fingerprint) {
        throw new Error('CONVERSATION_COMMAND_ID_CONFLICT');
      }
      if (existing.completed) return null;
      if (existing.expiresAt > Date.now()) {
        throw new Error('CONVERSATION_COMMAND_IN_PROGRESS');
      }
    }

    const reservation: InMemoryReservation = {
      token: randomUUID(),
      fingerprint: input.fingerprint,
      expiresAt: Date.now() + (input.leaseMs ?? 300_000),
      completed: false,
    };
    this.reservations.set(key, reservation);
    return { token: reservation.token };
  }

  async releaseTurn(
    conversationId: string,
    commandId: string,
    reservationToken: string,
  ): Promise<void> {
    const key = this.key(conversationId, commandId);
    const reservation = this.reservations.get(key);
    if (reservation?.token === reservationToken && !reservation.completed) {
      this.reservations.delete(key);
    }
  }

  async commitTurn<T = unknown>(
    aggregate: ConversationAggregate,
    receipt: ConversationReceipt<T>,
    expectedVersion: number | null,
    reservationToken: string,
  ): Promise<void> {
    const key = this.key(aggregate.conversationId, receipt.commandId);
    const reservation = this.reservations.get(key);
    if (
      !reservation ||
      reservation.token !== reservationToken ||
      reservation.fingerprint !== receipt.fingerprint ||
      reservation.expiresAt <= Date.now() ||
      reservation.completed
    ) {
      throw new Error('CONVERSATION_COMMAND_RESERVATION_LOST');
    }

    const current = this.conversations.get(aggregate.conversationId);
    if (expectedVersion === null ? Boolean(current) : current?.version !== expectedVersion) {
      throw new Error('CONVERSATION_VERSION_CONFLICT');
    }
    this.conversations.set(aggregate.conversationId, structuredClone(aggregate));
    this.receipts.set(key, structuredClone(receipt));
    reservation.completed = true;
  }

  private key(conversationId: string, commandId: string): string {
    return JSON.stringify([conversationId, commandId]);
  }
}
