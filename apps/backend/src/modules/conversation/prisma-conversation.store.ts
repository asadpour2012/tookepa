import { Injectable } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ConversationEncryptionService } from './conversation-encryption.service.js';
import {
  ConversationStore,
  type ConversationTurnReservation,
  type ConversationTurnReservationInput,
} from './conversation.store.js';
import type {
  ConversationAggregate,
  ConversationMessage,
  ConversationReceipt,
} from './conversation.types.js';

type Query<T> = {
  first(): Promise<T | undefined>;
  all(): Promise<T[]>;
  orderBy(order: (row: any) => unknown): Query<T>;
  forUpdate(): Query<T>;
  update(data: Record<string, unknown>): Promise<unknown>;
};

type Model<T> = {
  where(filter: Record<string, unknown>): Query<T>;
  create(data: Record<string, unknown>): Promise<T>;
};

type TransactionClient = {
  orm: {
    public: {
      Conversation: Model<Record<string, any>>;
      ConversationMessage: Model<Record<string, any>>;
      ConversationTurnReceipt: Model<Record<string, any>>;
      ConversationOutbox: Model<Record<string, any>>;
    };
  };
};

type DatabaseClient = TransactionClient & {
  transaction<T>(operation: (tx: TransactionClient) => Promise<T>): Promise<T>;
};

const RESERVATION_EVENT = 'conversation.command.reservation.v1';
const PREPARED_EVENT = 'conversation.turn.prepared.v1';
const TURN_LOCK_EVENT = 'conversation.turn.lock.v1';
const TURN_LOCK_COMMAND_ID = '__conversation_turn_lock__';
const COMMITTED_EVENT = 'conversation.turn.committed.v1';
const DEFAULT_LEASE_MS = 300_000;

function sha256(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

function payloadOf(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const value = error as { code?: string; message?: string };
  return value.code === 'P2002' ||
    value.code === '23505' ||
    Boolean(value.message?.toLowerCase().includes('unique constraint'));
}

/**
 * Durable, encrypted conversation store.
 *
 * A command reservation is claimed under a PostgreSQL row lock before the
 * handler (and any model call) is invoked. The turn receipt, transcript,
 * reservation completion and a minimal outbox event commit atomically.
 * Expired leases can be reclaimed after a crashed worker; model generation is
 * therefore at-least-once across crashes, but never concurrently claimed while
 * a valid lease is held.
 */
@Injectable()
export class PrismaConversationStore extends ConversationStore {
  constructor(
    private readonly prisma: PrismaService,
    private readonly encryption: ConversationEncryptionService,
  ) {
    super();
  }

  async get(conversationId: string): Promise<ConversationAggregate | null> {
    const client = this.client();
    const row = await client.orm.public.Conversation.where({ id: conversationId }).first();
    if (!row) return null;

    const rows = await client.orm.public.ConversationMessage
      .where({ conversationId, deletedAt: null })
      .orderBy((message: any) => message.sequence.asc())
      .all();

    const messages = rows.map((message) => this.decryptMessage(row.ownerId, conversationId, message));
    return {
      conversationId: row.id,
      actorId: row.ownerId,
      status: row.status,
      version: row.version,
      locale: row.locale,
      specialistId: row.specialistId ?? null,
      activeDiscoverySpecialistId: row.activeDiscoverySpecialistId ?? null,
      messages,
      createdAt: new Date(row.createdAt).toISOString(),
      updatedAt: new Date(row.updatedAt).toISOString(),
    };
  }

  async getReceipt<T = unknown>(
    conversationId: string,
    commandId: string,
    actorId?: string,
  ): Promise<ConversationReceipt<T> | null> {
    const client = this.client();
    const conversation = await client.orm.public.Conversation
      .where({ id: conversationId })
      .first();
    if (!conversation) return null;
    if (!actorId || conversation.ownerId !== actorId) {
      throw new Error('CONVERSATION_ACCESS_DENIED');
    }

    const row = await client.orm.public.ConversationTurnReceipt
      .where({ conversationId, commandId })
      .first();
    if (!row) return null;

    const aad = this.receiptAad(conversation.ownerId, conversationId, commandId);
    const fingerprint = this.encryption.decrypt(
      row.requestFingerprint,
      `${aad}:fingerprint`,
      row.encryptionKeyVersion,
    );
    const resultJson = this.encryption.decrypt(
      row.responseCiphertext,
      `${aad}:response`,
      row.encryptionKeyVersion,
    );

    return {
      commandId: row.commandId,
      fingerprint,
      result: JSON.parse(resultJson) as T,
    };
  }

  async reserveTurn(
    input: ConversationTurnReservationInput,
  ): Promise<ConversationTurnReservation | null> {
    // A concurrent first-turn insert can race before a conversation row exists.
    // Retry once after a unique-key conflict; the retry will lock the winner.
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        return await this.client().transaction(async (rawTx) => {
          const tx = rawTx as TransactionClient;
          const database = tx.orm.public;
          const now = new Date();
          const leaseUntil = new Date(now.getTime() + (input.leaseMs ?? DEFAULT_LEASE_MS));
          let conversation = await database.Conversation
            .where({ id: input.conversationId })
            .forUpdate()
            .first();

          if (!conversation) {
            await database.Conversation.create({
              id: input.conversationId,
              ownerId: input.actorId,
              locale: input.locale,
              status: 'ACTIVE',
              version: 0,
              specialistId: null,
              activeDiscoverySpecialistId: null,
              createdAt: now,
              updatedAt: now,
              archivedAt: null,
            });
            conversation = await database.Conversation
              .where({ id: input.conversationId })
              .forUpdate()
              .first();
          }

          if (!conversation || conversation.ownerId !== input.actorId) {
            throw new Error('CONVERSATION_ACCESS_DENIED');
          }
          if (conversation.status !== 'ACTIVE') {
            throw new Error('CONVERSATION_NOT_ACTIVE');
          }

          const command = await database.ConversationOutbox
            .where({
              conversationId: input.conversationId,
              commandId: input.commandId,
              eventType: RESERVATION_EVENT,
            })
            .forUpdate()
            .first();
          const fingerprintHash = sha256(input.fingerprint);

          if (command) {
            const commandPayload = payloadOf(command.payload);
            if (commandPayload.fingerprintHash !== fingerprintHash) {
              throw new Error('CONVERSATION_COMMAND_ID_CONFLICT');
            }
            if (command.status === 'COMPLETED') return null;
          }

          // One active turn per conversation prevents different command IDs
          // from running model handlers against the same stale version.
          const lock = await database.ConversationOutbox
            .where({
              conversationId: input.conversationId,
              commandId: TURN_LOCK_COMMAND_ID,
              eventType: TURN_LOCK_EVENT,
            })
            .forUpdate()
            .first();
          const token = randomUUID();

          if (!lock) {
            await database.ConversationOutbox.create({
              conversationId: input.conversationId,
              commandId: TURN_LOCK_COMMAND_ID,
              eventType: TURN_LOCK_EVENT,
              payload: {
                commandId: input.commandId,
                tokenHash: sha256(token),
              },
              status: 'PROCESSING',
              attempts: 1,
              availableAt: leaseUntil,
              createdAt: now,
              updatedAt: now,
              processedAt: null,
            });
          } else {
            if (
              lock.status === 'PROCESSING' &&
              new Date(lock.availableAt).getTime() > now.getTime()
            ) {
              throw new Error('CONVERSATION_COMMAND_IN_PROGRESS');
            }
            await database.ConversationOutbox.where({ id: lock.id }).update({
              payload: {
                commandId: input.commandId,
                tokenHash: sha256(token),
              },
              status: 'PROCESSING',
              attempts: Number(lock.attempts ?? 0) + 1,
              availableAt: leaseUntil,
              updatedAt: now,
              processedAt: null,
            });
          }

          if (!command) {
            await database.ConversationOutbox.create({
              conversationId: input.conversationId,
              commandId: input.commandId,
              eventType: RESERVATION_EVENT,
              payload: { fingerprintHash, tokenHash: sha256(token) },
              status: 'PROCESSING',
              attempts: 1,
              availableAt: leaseUntil,
              createdAt: now,
              updatedAt: now,
              processedAt: null,
            });
          } else {
            await database.ConversationOutbox.where({ id: command.id }).update({
              payload: { fingerprintHash, tokenHash: sha256(token) },
              status: 'PROCESSING',
              attempts: Number(command.attempts ?? 0) + 1,
              availableAt: leaseUntil,
              updatedAt: now,
              processedAt: null,
            });
          }

          return { token };
        });
      } catch (error) {
        if (attempt === 0 && isUniqueViolation(error)) continue;
        throw error;
      }
    }
    throw new Error('CONVERSATION_COMMAND_RESERVATION_FAILED');
  }

  async renewTurn(
    conversationId: string,
    commandId: string,
    reservationToken: string,
    leaseMs = DEFAULT_LEASE_MS,
  ): Promise<void> {
    await this.client().transaction(async (rawTx) => {
      const database = (rawTx as TransactionClient).orm.public;
      const now = new Date();
      const command = await database.ConversationOutbox
        .where({ conversationId, commandId, eventType: RESERVATION_EVENT })
        .forUpdate()
        .first();
      const lock = await database.ConversationOutbox
        .where({
          conversationId,
          commandId: TURN_LOCK_COMMAND_ID,
          eventType: TURN_LOCK_EVENT,
        })
        .forUpdate()
        .first();
      const expectedTokenHash = sha256(reservationToken);
      if (
        !command ||
        !lock ||
        command.status !== 'PROCESSING' ||
        lock.status !== 'PROCESSING' ||
        new Date(command.availableAt).getTime() <= now.getTime() ||
        new Date(lock.availableAt).getTime() <= now.getTime() ||
        payloadOf(command.payload).tokenHash !== expectedTokenHash ||
        payloadOf(lock.payload).tokenHash !== expectedTokenHash ||
        payloadOf(lock.payload).commandId !== commandId
      ) {
        throw new Error('CONVERSATION_COMMAND_RESERVATION_LOST');
      }
      const leaseUntil = new Date(now.getTime() + leaseMs);
      await database.ConversationOutbox.where({ id: command.id }).update({
        availableAt: leaseUntil,
        updatedAt: now,
      });
      await database.ConversationOutbox.where({ id: lock.id }).update({
        availableAt: leaseUntil,
        updatedAt: now,
      });
    });
  }

  async getPreparedResult<T = unknown>(
    conversationId: string,
    commandId: string,
    actorId: string,
    fingerprint: string,
  ): Promise<T | null> {
    const database = this.client().orm.public;
    const conversation = await database.Conversation.where({ id: conversationId }).first();
    if (!conversation) return null;
    if (conversation.ownerId !== actorId) throw new Error('CONVERSATION_ACCESS_DENIED');

    const row = await database.ConversationOutbox.where({
      conversationId,
      commandId,
      eventType: PREPARED_EVENT,
    }).first();
    if (!row) return null;

    const payload = payloadOf(row.payload);
    if (payload.fingerprintHash !== sha256(fingerprint)) {
      throw new Error('CONVERSATION_COMMAND_ID_CONFLICT');
    }
    if (
      row.status !== 'COMPLETED' ||
      typeof payload.resultCiphertext !== 'string' ||
      typeof payload.encryptionKeyVersion !== 'string'
    ) {
      throw new Error('CONVERSATION_PREPARED_RESULT_INVALID');
    }

    const plaintext = this.encryption.decrypt(
      payload.resultCiphertext,
      this.preparedResultAad(actorId, conversationId, commandId),
      payload.encryptionKeyVersion,
    );
    return JSON.parse(plaintext) as T;
  }

  async savePreparedResult<T = unknown>(
    conversationId: string,
    commandId: string,
    actorId: string,
    fingerprint: string,
    result: T,
    reservationToken: string,
  ): Promise<void> {
    const client = this.client();
    await client.transaction(async (rawTx) => {
      const database = (rawTx as TransactionClient).orm.public;
      const conversation = await database.Conversation
        .where({ id: conversationId })
        .forUpdate()
        .first();
      if (!conversation || conversation.ownerId !== actorId) {
        throw new Error('CONVERSATION_ACCESS_DENIED');
      }

      const turnLock = await database.ConversationOutbox.where({
        conversationId,
        commandId: TURN_LOCK_COMMAND_ID,
        eventType: TURN_LOCK_EVENT,
      }).forUpdate().first();
      const reservation = await database.ConversationOutbox.where({
        conversationId,
        commandId,
        eventType: RESERVATION_EVENT,
      }).forUpdate().first();
      const tokenHash = sha256(reservationToken);
      const now = new Date();
      if (
        !turnLock ||
        turnLock.status !== 'PROCESSING' ||
        payloadOf(turnLock.payload).commandId !== commandId ||
        payloadOf(turnLock.payload).tokenHash !== tokenHash ||
        new Date(turnLock.availableAt).getTime() <= now.getTime() ||
        !reservation ||
        reservation.status !== 'PROCESSING' ||
        payloadOf(reservation.payload).fingerprintHash !== sha256(fingerprint) ||
        payloadOf(reservation.payload).tokenHash !== tokenHash ||
        new Date(reservation.availableAt).getTime() <= now.getTime()
      ) {
        throw new Error('CONVERSATION_COMMAND_RESERVATION_LOST');
      }

      const existing = await database.ConversationOutbox.where({
        conversationId,
        commandId,
        eventType: PREPARED_EVENT,
      }).forUpdate().first();
      if (existing) {
        if (payloadOf(existing.payload).fingerprintHash !== sha256(fingerprint)) {
          throw new Error('CONVERSATION_COMMAND_ID_CONFLICT');
        }
        return;
      }

      const encrypted = this.encryption.encrypt(
        JSON.stringify(result),
        this.preparedResultAad(actorId, conversationId, commandId),
      );
      await database.ConversationOutbox.create({
        conversationId,
        commandId,
        eventType: PREPARED_EVENT,
        payload: {
          fingerprintHash: sha256(fingerprint),
          resultCiphertext: encrypted.ciphertext,
          encryptionKeyVersion: encrypted.keyVersion,
        },
        status: 'COMPLETED',
        attempts: 1,
        availableAt: now,
        createdAt: now,
        updatedAt: now,
        processedAt: now,
      });
    });
  }

  async releaseTurn(
    conversationId: string,
    commandId: string,
    reservationToken: string,
  ): Promise<void> {
    const client = this.client();
    await client.transaction(async (rawTx) => {
      const database = (rawTx as TransactionClient).orm.public;
      const now = new Date();
      const reservation = await database.ConversationOutbox
        .where({
          conversationId,
          commandId,
          eventType: RESERVATION_EVENT,
        })
        .forUpdate()
        .first();
      if (reservation?.status === 'PROCESSING') {
        const payload = payloadOf(reservation.payload);
        if (payload.tokenHash === sha256(reservationToken)) {
          await database.ConversationOutbox.where({ id: reservation.id }).update({
            payload: { fingerprintHash: payload.fingerprintHash, tokenHash: null },
            status: 'FAILED',
            availableAt: now,
            updatedAt: now,
          });
        }
      }

      const lock = await database.ConversationOutbox
        .where({
          conversationId,
          commandId: TURN_LOCK_COMMAND_ID,
          eventType: TURN_LOCK_EVENT,
        })
        .forUpdate()
        .first();
      if (lock?.status === 'PROCESSING') {
        const payload = payloadOf(lock.payload);
        if (payload.commandId === commandId && payload.tokenHash === sha256(reservationToken)) {
          await database.ConversationOutbox.where({ id: lock.id }).update({
            payload: { commandId: null, tokenHash: null },
            status: 'PENDING',
            availableAt: now,
            updatedAt: now,
          });
        }
      }
    });
  }

  async commitTurn<T = unknown>(
    aggregate: ConversationAggregate,
    receipt: ConversationReceipt<T>,
    expectedVersion: number | null,
    reservationToken: string,
  ): Promise<void> {
    if (aggregate.messages.length < 2) {
      throw new Error('CONVERSATION_TURN_MESSAGES_REQUIRED');
    }

    const client = this.client();
    await client.transaction(async (rawTx) => {
      const tx = rawTx as TransactionClient;
      const database = tx.orm.public;
      const current = await database.Conversation
        .where({ id: aggregate.conversationId })
        .forUpdate()
        .first();
      if (
        !current ||
        current.ownerId !== aggregate.actorId ||
        current.version !== expectedVersion ||
        aggregate.version !== (expectedVersion ?? 0) + 1
      ) {
        throw new Error('CONVERSATION_VERSION_CONFLICT');
      }

      const turnLock = await database.ConversationOutbox
        .where({
          conversationId: aggregate.conversationId,
          commandId: TURN_LOCK_COMMAND_ID,
          eventType: TURN_LOCK_EVENT,
        })
        .forUpdate()
        .first();
      if (
        !turnLock ||
        turnLock.status !== 'PROCESSING' ||
        payloadOf(turnLock.payload).commandId !== receipt.commandId ||
        payloadOf(turnLock.payload).tokenHash !== sha256(reservationToken) ||
        new Date(turnLock.availableAt).getTime() <= Date.now()
      ) {
        throw new Error('CONVERSATION_COMMAND_RESERVATION_LOST');
      }

      const prepared = await database.ConversationOutbox
        .where({
          conversationId: aggregate.conversationId,
          commandId: receipt.commandId,
          eventType: PREPARED_EVENT,
        })
        .forUpdate()
        .first();
      if (
        !prepared ||
        prepared.status !== 'COMPLETED' ||
        payloadOf(prepared.payload).fingerprintHash !== sha256(receipt.fingerprint) ||
        typeof payloadOf(prepared.payload).resultCiphertext !== 'string' ||
        typeof payloadOf(prepared.payload).encryptionKeyVersion !== 'string'
      ) {
        throw new Error('CONVERSATION_PREPARED_RESULT_MISSING');
      }
      const preparedJson = this.encryption.decrypt(
        payloadOf(prepared.payload).resultCiphertext as string,
        this.preparedResultAad(aggregate.actorId, aggregate.conversationId, receipt.commandId),
        payloadOf(prepared.payload).encryptionKeyVersion as string,
      );
      if (preparedJson !== JSON.stringify(receipt.result)) {
        throw new Error('CONVERSATION_PREPARED_RESULT_CONFLICT');
      }

      const reservation = await database.ConversationOutbox
        .where({
          conversationId: aggregate.conversationId,
          commandId: receipt.commandId,
          eventType: RESERVATION_EVENT,
        })
        .forUpdate()
        .first();
      if (
        !reservation ||
        reservation.status !== 'PROCESSING' ||
        payloadOf(reservation.payload).tokenHash !== sha256(reservationToken) ||
        new Date(reservation.availableAt).getTime() <= Date.now()
      ) {
        throw new Error('CONVERSATION_COMMAND_RESERVATION_LOST');
      }

      await database.Conversation.where({
        id: aggregate.conversationId,
        version: expectedVersion,
        ownerId: aggregate.actorId,
      }).update({
        locale: aggregate.locale,
        status: aggregate.status,
        version: aggregate.version,
        specialistId: aggregate.specialistId,
        activeDiscoverySpecialistId: aggregate.activeDiscoverySpecialistId ?? null,
        updatedAt: new Date(aggregate.updatedAt),
      });

      const newMessages = aggregate.messages.slice(-2);
      const firstSequence = aggregate.messages.length - newMessages.length + 1;
      for (const [index, message] of newMessages.entries()) {
        await this.persistMessage(
          tx,
          aggregate.actorId,
          aggregate.conversationId,
          firstSequence + index,
          message,
          aggregate.locale,
        );
      }

      const receiptAad = this.receiptAad(
        aggregate.actorId,
        aggregate.conversationId,
        receipt.commandId,
      );
      const encryptedFingerprint = this.encryption.encrypt(
        receipt.fingerprint,
        `${receiptAad}:fingerprint`,
      );
      const encryptedResult = this.encryption.encrypt(
        JSON.stringify(receipt.result),
        `${receiptAad}:response`,
      );
      if (encryptedFingerprint.keyVersion !== encryptedResult.keyVersion) {
        throw new Error('CONVERSATION_ENCRYPTION_KEY_ROTATED_DURING_TURN');
      }

      await database.ConversationTurnReceipt.create({
        conversationId: aggregate.conversationId,
        commandId: receipt.commandId,
        requestFingerprint: encryptedFingerprint.ciphertext,
        responseCiphertext: encryptedResult.ciphertext,
        encryptionKeyVersion: encryptedResult.keyVersion,
      });

      const now = new Date();
      await database.ConversationOutbox.where({ id: reservation.id }).update({
        status: 'COMPLETED',
        payload: {
          fingerprintHash: payloadOf(reservation.payload).fingerprintHash,
          tokenHash: null,
        },
        availableAt: now,
        updatedAt: now,
        processedAt: now,
      });
      await database.ConversationOutbox.where({ id: turnLock.id }).update({
        payload: { commandId: null, tokenHash: null },
        status: 'PENDING',
        availableAt: now,
        updatedAt: now,
      });
      await database.ConversationOutbox.create({
        conversationId: aggregate.conversationId,
        commandId: receipt.commandId,
        eventType: COMMITTED_EVENT,
        payload: {
          conversationVersion: aggregate.version,
          commandId: receipt.commandId,
        },
        status: 'PENDING',
        attempts: 0,
        availableAt: now,
        createdAt: now,
        updatedAt: now,
        processedAt: null,
      });
    });
  }

  async claimCommittedOutboxEvents(
    limit = 10,
    leaseMs = 60_000,
    maxAttempts = 8,
  ): Promise<Array<{
    id: string;
    conversationId: string;
    commandId: string;
    eventType: string;
    payload: Record<string, unknown>;
    token: string;
    attempts: number;
  }>> {
    return this.client().transaction(async (rawTx) => {
      const database = (rawTx as TransactionClient).orm.public;
      const now = new Date();
      const [pending, processing] = await Promise.all([
        database.ConversationOutbox
          .where({ eventType: COMMITTED_EVENT, status: 'PENDING' })
          .forUpdate()
          .orderBy((row: any) => row.availableAt.asc())
          .all(),
        database.ConversationOutbox
          .where({ eventType: COMMITTED_EVENT, status: 'PROCESSING' })
          .forUpdate()
          .orderBy((row: any) => row.availableAt.asc())
          .all(),
      ]);
      const candidates = [...pending, ...processing]
        .filter((row) => new Date(row.availableAt).getTime() <= now.getTime())
        .sort((a, b) => new Date(a.availableAt).getTime() - new Date(b.availableAt).getTime())
        .slice(0, Math.max(1, Math.min(limit, 100)));
      const claimed: Array<{
        id: string;
        conversationId: string;
        commandId: string;
        eventType: string;
        payload: Record<string, unknown>;
        token: string;
        attempts: number;
      }> = [];

      for (const row of candidates) {
        const attempts = Number(row.attempts ?? 0);
        if (attempts >= maxAttempts) {
          await database.ConversationOutbox.where({ id: row.id }).update({
            status: 'FAILED',
            payload: { ...payloadOf(row.payload), dispatchTokenHash: null, deadLetterReason: 'MAX_ATTEMPTS' },
            updatedAt: now,
            processedAt: now,
          });
          continue;
        }
        const token = randomUUID();
        const payload = payloadOf(row.payload);
        const nextAttempts = attempts + 1;
        await database.ConversationOutbox.where({ id: row.id }).update({
          status: 'PROCESSING',
          attempts: nextAttempts,
          availableAt: new Date(now.getTime() + leaseMs),
          payload: { ...payload, dispatchTokenHash: sha256(token) },
          updatedAt: now,
          processedAt: null,
        });
        const { dispatchTokenHash: _dispatchTokenHash, ...publicPayload } = payload;
        claimed.push({
          id: row.id,
          conversationId: row.conversationId,
          commandId: row.commandId,
          eventType: row.eventType,
          payload: publicPayload,
          token,
          attempts: nextAttempts,
        });
      }
      return claimed;
    });
  }

  async completeCommittedOutboxEvent(id: string, token: string): Promise<void> {
    await this.client().transaction(async (rawTx) => {
      const database = (rawTx as TransactionClient).orm.public;
      const row = await database.ConversationOutbox.where({
        id,
        eventType: COMMITTED_EVENT,
      }).forUpdate().first();
      if (
        !row ||
        row.status !== 'PROCESSING' ||
        payloadOf(row.payload).dispatchTokenHash !== sha256(token) ||
        new Date(row.availableAt).getTime() <= Date.now()
      ) {
        throw new Error('CONVERSATION_OUTBOX_LEASE_LOST');
      }
      const { dispatchTokenHash: _dispatchTokenHash, ...payload } = payloadOf(row.payload);
      const now = new Date();
      await database.ConversationOutbox.where({ id }).update({
        status: 'COMPLETED',
        payload,
        availableAt: now,
        updatedAt: now,
        processedAt: now,
      });
    });
  }

  async failCommittedOutboxEvent(
    id: string,
    token: string,
    errorCode: string,
    maxAttempts = 8,
  ): Promise<'PENDING' | 'FAILED'> {
    return this.client().transaction(async (rawTx) => {
      const database = (rawTx as TransactionClient).orm.public;
      const row = await database.ConversationOutbox.where({
        id,
        eventType: COMMITTED_EVENT,
      }).forUpdate().first();
      if (
        !row ||
        row.status !== 'PROCESSING' ||
        payloadOf(row.payload).dispatchTokenHash !== sha256(token)
      ) {
        throw new Error('CONVERSATION_OUTBOX_LEASE_LOST');
      }
      const attempts = Number(row.attempts ?? 0);
      const failed = attempts >= maxAttempts;
      const now = new Date();
      const backoffMs = Math.min(1_000 * (2 ** Math.max(0, attempts - 1)), 300_000);
      const { dispatchTokenHash: _dispatchTokenHash, ...payload } = payloadOf(row.payload);
      await database.ConversationOutbox.where({ id }).update({
        status: failed ? 'FAILED' : 'PENDING',
        payload: {
          ...payload,
          lastErrorCode: /^[A-Z0-9_]{1,64}$/.test(errorCode) ? errorCode : 'OUTBOX_PUBLISH_FAILED',
        },
        availableAt: new Date(now.getTime() + (failed ? 0 : backoffMs)),
        updatedAt: now,
        processedAt: failed ? now : null,
      });
      return failed ? 'FAILED' : 'PENDING';
    });
  }

  private async persistMessage(
    tx: TransactionClient,
    ownerId: string,
    conversationId: string,
    sequence: number,
    message: ConversationMessage,
    locale: string,
  ): Promise<void> {
    const base = `conversation:${ownerId}:${conversationId}:message:${message.id}`;
    const encryptedContent = this.encryption.encrypt(message.content, `${base}:content`);
    const encryptedAttachments = this.encryption.encrypt(
      JSON.stringify(message.attachments),
      `${base}:attachments`,
    );
    if (encryptedContent.keyVersion !== encryptedAttachments.keyVersion) {
      throw new Error('CONVERSATION_ENCRYPTION_KEY_ROTATED_DURING_TURN');
    }

    await tx.orm.public.ConversationMessage.create({
      id: message.id,
      conversationId,
      sequence,
      role: message.role,
      contentCiphertext: encryptedContent.ciphertext,
      encryptionKeyVersion: encryptedContent.keyVersion,
      locale,
      attachmentsCiphertext: encryptedAttachments.ciphertext,
      createdAt: new Date(message.createdAt),
      deletedAt: null,
    });
  }

  private decryptMessage(
    ownerId: string,
    conversationId: string,
    row: Record<string, any>,
  ): ConversationMessage {
    const base = `conversation:${ownerId}:${conversationId}:message:${row.id}`;
    const content = this.encryption.decrypt(
      row.contentCiphertext,
      `${base}:content`,
      row.encryptionKeyVersion,
    );
    const attachmentsJson = this.encryption.decrypt(
      row.attachmentsCiphertext,
      `${base}:attachments`,
      row.encryptionKeyVersion,
    );

    return {
      id: row.id,
      role: row.role,
      content,
      attachments: JSON.parse(attachmentsJson) as ConversationMessage['attachments'],
      createdAt: new Date(row.createdAt).toISOString(),
    };
  }

  private receiptAad(ownerId: string, conversationId: string, commandId: string): string {
    return `conversation:${ownerId}:${conversationId}:receipt:${commandId}`;
  }

  private preparedResultAad(ownerId: string, conversationId: string, commandId: string): string {
    return `conversation:${ownerId}:${conversationId}:prepared:${commandId}`;
  }

  private client(): DatabaseClient {
    return this.prisma.client as unknown as DatabaseClient;
  }
}
