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
    if (!input.actorId?.trim()) {
      throw new Error('CONVERSATION_ACTOR_REQUIRED');
    }

    return this.withLock(input.conversationId, async () => {
      const fingerprint = JSON.stringify({
        actorId: input.actorId,
        locale: input.locale,
        userMessage: input.userMessage,
        attachments: input.attachments,
        specialistId: input.specialistId ?? null,
        metadata: input.metadata ?? null,
      });
      const previous = await this.store.getReceipt<TResult>(
        input.conversationId,
        input.commandId,
      );
      if (previous) {
        if (previous.fingerprint !== fingerprint) {
          throw new Error('CONVERSATION_COMMAND_ID_CONFLICT');
        }
        return structuredClone(previous.result);
      }

      const current = await this.store.get(input.conversationId);
      if (current && current.actorId !== input.actorId) {
        throw new Error('CONVERSATION_ACCESS_DENIED');
      }
      if (current && current.status !== 'ACTIVE') {
        throw new Error('CONVERSATION_NOT_ACTIVE');
      }

      const result = await handler();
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
      const aggregate: ConversationAggregate = {
        conversationId: input.conversationId,
        actorId: input.actorId,
        status: 'ACTIVE',
        version: (current?.version ?? 0) + 1,
        locale: input.locale,
        specialistId: input.specialistId ?? current?.specialistId ?? null,
        messages: [...(current?.messages ?? []), userMessage, assistantMessage],
        createdAt: current?.createdAt ?? now,
        updatedAt: now,
      };

      await this.store.commitTurn(
        aggregate,
        {
          commandId: input.commandId,
          fingerprint,
          result: structuredClone(result),
        },
        current?.version ?? null,
      );
      return result;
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
