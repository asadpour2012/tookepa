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
  actorId: string;
  fingerprint: string;
  expiresAt: number;
  completed: boolean;
}

@Injectable()
export class InMemoryConversationStore extends ConversationStore {
  private readonly preparedResults = new Map<string, { actorId: string; fingerprint: string; result: unknown }>();
  private readonly conversations = new Map<string, ConversationAggregate>();
  private readonly receipts = new Map<string, ConversationReceipt>();
  private readonly reservations = new Map<string, InMemoryReservation>();
  private readonly turnLocks = new Map<string, { commandId: string; token: string; expiresAt: number }>();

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
    }

    const activeLock = this.turnLocks.get(input.conversationId);
    if (activeLock && activeLock.expiresAt > Date.now()) {
      throw new Error('CONVERSATION_COMMAND_IN_PROGRESS');
    }

    const token = randomUUID();
    const expiresAt = Date.now() + (input.leaseMs ?? 300_000);
    this.turnLocks.set(input.conversationId, {
      commandId: input.commandId,
      token,
      expiresAt,
    });
    this.reservations.set(key, {
      token,
      actorId: input.actorId,
      fingerprint: input.fingerprint,
      expiresAt,
      completed: false,
    });
    return { token };
  }

  async renewTurn(
    conversationId: string,
    commandId: string,
    reservationToken: string,
    leaseMs = 300_000,
  ): Promise<void> {
    const key = this.key(conversationId, commandId);
    const reservation = this.reservations.get(key);
    const lock = this.turnLocks.get(conversationId);
    const now = Date.now();
    if (
      !reservation ||
      reservation.completed ||
      reservation.token !== reservationToken ||
      reservation.expiresAt <= now ||
      lock?.commandId !== commandId ||
      lock.token !== reservationToken ||
      lock.expiresAt <= now
    ) {
      throw new Error('CONVERSATION_COMMAND_RESERVATION_LOST');
    }
    const expiresAt = now + leaseMs;
    reservation.expiresAt = expiresAt;
    lock.expiresAt = expiresAt;
  }

  async getPreparedResult<T = unknown>(
    conversationId: string,
    commandId: string,
    actorId: string,
    fingerprint: string,
  ): Promise<T | null> {
    const key = this.key(conversationId, commandId);
    const prepared = this.preparedResults.get(key);
    if (!prepared) return null;
    if (prepared.actorId !== actorId) throw new Error('CONVERSATION_ACCESS_DENIED');
    if (prepared.fingerprint !== fingerprint) {
      throw new Error('CONVERSATION_COMMAND_ID_CONFLICT');
    }
    return structuredClone(prepared.result) as T;
  }

  async savePreparedResult<T = unknown>(
    conversationId: string,
    commandId: string,
    actorId: string,
    fingerprint: string,
    result: T,
    reservationToken: string,
  ): Promise<void> {
    const key = this.key(conversationId, commandId);
    const reservation = this.reservations.get(key);
    const lock = this.turnLocks.get(conversationId);
    if (
      !reservation ||
      reservation.actorId !== actorId ||
      reservation.fingerprint !== fingerprint ||
      reservation.token !== reservationToken ||
      reservation.expiresAt <= Date.now() ||
      lock?.commandId !== commandId ||
      lock.token !== reservationToken
    ) {
      throw new Error('CONVERSATION_COMMAND_RESERVATION_LOST');
    }
    const existing = this.preparedResults.get(key);
    if (existing && (existing.actorId !== actorId || existing.fingerprint !== fingerprint)) {
      throw new Error('CONVERSATION_COMMAND_ID_CONFLICT');
    }
    this.preparedResults.set(key, {
      actorId,
      fingerprint,
      result: structuredClone(result),
    });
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
    const lock = this.turnLocks.get(conversationId);
    if (lock?.commandId === commandId && lock.token === reservationToken) {
      this.turnLocks.delete(conversationId);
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
      reservation.completed ||
      this.turnLocks.get(aggregate.conversationId)?.commandId !== receipt.commandId ||
      this.turnLocks.get(aggregate.conversationId)?.token !== reservationToken
    ) {
      throw new Error('CONVERSATION_COMMAND_RESERVATION_LOST');
    }

    const prepared = this.preparedResults.get(key);
    if (
      !prepared ||
      prepared.actorId !== aggregate.actorId ||
      prepared.fingerprint !== receipt.fingerprint
    ) {
      throw new Error('CONVERSATION_PREPARED_RESULT_MISSING');
    }
    if (JSON.stringify(prepared.result) !== JSON.stringify(receipt.result)) {
      throw new Error('CONVERSATION_PREPARED_RESULT_CONFLICT');
    }

    const current = this.conversations.get(aggregate.conversationId);
    if (expectedVersion === null ? Boolean(current) : current?.version !== expectedVersion) {
      throw new Error('CONVERSATION_VERSION_CONFLICT');
    }
    this.conversations.set(aggregate.conversationId, structuredClone(aggregate));
    this.receipts.set(key, structuredClone(receipt));
    this.preparedResults.delete(key);
    reservation.completed = true;
    this.turnLocks.delete(aggregate.conversationId);
  }

  private key(conversationId: string, commandId: string): string {
    return JSON.stringify([conversationId, commandId]);
  }
}
