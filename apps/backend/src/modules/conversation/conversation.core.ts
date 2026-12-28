import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ConversationStore } from './conversation.store.js';
import type {
  ConversationAggregate,
  ConversationMessage,
  ConversationTurnHandler,
  ConversationTurnInput,
  ConversationTurnResponse,
} from './conversation.types.js';

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return Object.fromEntries(Object.keys(record).sort().map((key) => [key, canonicalize(record[key])]));
  }
  return value;
}

/**
 * Coordinates a conversation turn through a persistence-level reservation.
 * The local lock is only an optimization; durable stores provide cross-worker
 * command exclusion and atomic receipt/outbox completion.
 */
@Injectable()
export class ConversationCore {
  private readonly locks = new Map<string, Promise<void>>();

  constructor(private readonly store: ConversationStore) {}

  async executeTurn<TResult extends ConversationTurnResponse>(
    input: ConversationTurnInput,
    handler: ConversationTurnHandler<TResult>,
  ): Promise<TResult> {
    if (!input.conversationId?.trim() || !input.commandId?.trim()) {
      throw new Error('CONVERSATION_COMMAND_IDENTITY_REQUIRED');
    }
    const actorId = input.actorId;
    if (!actorId?.trim()) {
      throw new Error('CONVERSATION_ACTOR_REQUIRED');
    }

    return this.withLock(input.conversationId, async () => {
      const fingerprint = JSON.stringify(canonicalize({
        actorId,
        locale: input.locale,
        userMessage: input.userMessage,
        messageRole: input.messageRole ?? 'USER',
        attachments: input.attachments,
        specialistId: input.specialistId ?? null,
        metadata: input.metadata ?? null,
      }));
      const previous = await this.store.getReceipt<TResult>(
        input.conversationId,
        input.commandId,
        actorId,
      );
      if (previous) {
        if (previous.fingerprint !== fingerprint) {
          throw new Error('CONVERSATION_COMMAND_ID_CONFLICT');
        }
        return structuredClone(previous.result);
      }

      const leaseMs = 300_000;
      const reservation = await this.store.reserveTurn({
        conversationId: input.conversationId,
        actorId,
        commandId: input.commandId,
        locale: input.locale,
        fingerprint,
        leaseMs,
      });
      if (!reservation) {
        const completed = await this.store.getReceipt<TResult>(
          input.conversationId,
          input.commandId,
          actorId,
        );
        if (!completed || completed.fingerprint !== fingerprint) {
          throw new Error('CONVERSATION_COMMAND_RESERVATION_STATE_INVALID');
        }
        return structuredClone(completed.result);
      }

      let heartbeatError: Error | null = null;
      let heartbeatInFlight: Promise<void> | null = null;
      const heartbeatTimer = setInterval(() => {
        if (heartbeatInFlight || heartbeatError) return;
        heartbeatInFlight = this.store.renewTurn(
          input.conversationId,
          input.commandId,
          reservation.token,
          leaseMs,
        ).catch(() => {
          heartbeatError = new Error('CONVERSATION_COMMAND_RESERVATION_LOST');
        }).finally(() => {
          heartbeatInFlight = null;
        });
      }, Math.max(1_000, Math.floor(leaseMs / 3)));
      const stopHeartbeat = async (): Promise<void> => {
        clearInterval(heartbeatTimer);
        if (heartbeatInFlight) await heartbeatInFlight;
      };

      try {
        const current = await this.store.get(input.conversationId);
        if (current && current.actorId !== input.actorId) {
          throw new Error('CONVERSATION_ACCESS_DENIED');
        }
        if (current && current.status !== 'ACTIVE') {
          throw new Error('CONVERSATION_NOT_ACTIVE');
        }

        let result = await this.store.getPreparedResult<TResult>(
          input.conversationId,
          input.commandId,
          actorId,
          fingerprint,
        );
        if (!result) {
          result = await handler({
            conversation: current ? structuredClone(current) : null,
          });
          if (!result || typeof result.assistantMessage !== 'string') {
            throw new Error('CONVERSATION_INVALID_TURN_RESULT');
          }
          // Checkpoint the encrypted/durable result before the transcript commit.
          // If the process stops after this write, a retry can skip model execution.
          await this.store.savePreparedResult(
            input.conversationId,
            input.commandId,
            actorId,
            fingerprint,
            result,
            reservation.token,
          );
        }
        if (!result || typeof result.assistantMessage !== 'string') {
          throw new Error('CONVERSATION_INVALID_TURN_RESULT');
        }

        const now = new Date().toISOString();
        const userMessage: ConversationMessage = {
          id: randomUUID(),
          role: 'USER',
          content: input.userMessage,
          attachments: structuredClone(input.attachments),
          createdAt: now,
        };
        const assistantMessage: ConversationMessage = {
          id: randomUUID(),
          role: 'ASSISTANT',
          content: result.assistantMessage,
          attachments: [],
          createdAt: now,
        };
        const resultExpertId =
          'expertId' in result && typeof result.expertId === 'string'
            ? result.expertId
            : null;
        const currentExpertId = resultExpertId ?? input.specialistId ?? current?.specialistId ?? null;
        const isDiscoverySpecialist = (value: string | null): value is 'discovery-male' | 'discovery-female' =>
          value === 'discovery-male' || value === 'discovery-female';
        const requestedDiscoverySpecialistId = isDiscoverySpecialist(input.specialistId ?? null)
          ? input.specialistId!
          : null;
        const activeDiscoverySpecialistId = requestedDiscoverySpecialistId ??
          (isDiscoverySpecialist(currentExpertId)
            ? currentExpertId
            : current?.activeDiscoverySpecialistId ??
              (isDiscoverySpecialist(current?.specialistId ?? null) ? current!.specialistId : null));
        const aggregate: ConversationAggregate = {
          conversationId: input.conversationId,
          actorId,
          status: 'ACTIVE',
          version: (current?.version ?? 0) + 1,
          locale: input.locale,
          specialistId: currentExpertId,
          activeDiscoverySpecialistId,
          messages: [...(current?.messages ?? []), userMessage, assistantMessage],
          createdAt: current?.createdAt ?? now,
          updatedAt: now,
        };

        await stopHeartbeat();
        if (heartbeatError) throw heartbeatError;

        await this.store.commitTurn(
          aggregate,
          {
            commandId: input.commandId,
            fingerprint,
            result: structuredClone(result),
          },
          current?.version ?? null,
          reservation.token,
        );
        return result;
      } catch (error) {
        await stopHeartbeat().catch(() => undefined);
        await this.store.releaseTurn(
          input.conversationId,
          input.commandId,
          reservation.token,
        ).catch(() => undefined);
        throw error;
      }
    });
  }

  private async withLock<T>(
    key: string,
    operation: () => Promise<T>,
  ): Promise<T> {
    const previous = this.locks.get(key) ?? Promise.resolve();
    let release!: () => void;
    const current = new Promise<void>((resolve) => {
      release = resolve;
    });
    const tail = previous.then(() => current);
    this.locks.set(key, tail);
    await previous;
    try {
      return await operation();
    } finally {
      release();
      if (this.locks.get(key) === tail) this.locks.delete(key);
    }
  }
}
