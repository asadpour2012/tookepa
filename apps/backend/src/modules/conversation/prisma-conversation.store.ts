import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ConversationEncryptionService } from './conversation-encryption.service.js';
import { ConversationStore } from './conversation.store.js';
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
    };
  };
};

type DatabaseClient = TransactionClient & {
  transaction<T>(operation: (tx: TransactionClient) => Promise<T>): Promise<T>;
};

/**
 * Durable, encrypted conversation store.
 *
 * Each turn's conversation row, messages and idempotency receipt are written
 * in one PostgreSQL transaction. The row lock serializes turns across backend
 * instances; version checks remain as a defensive optimistic-concurrency gate.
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

  async commitTurn<T = unknown>(
    aggregate: ConversationAggregate,
    receipt: ConversationReceipt<T>,
    expectedVersion: number | null,
  ): Promise<void> {
    if (aggregate.messages.length < 2) {
      throw new Error('CONVERSATION_TURN_MESSAGES_REQUIRED');
    }

    const client = this.client();
    await client.transaction(async (rawTx) => {
      const tx = rawTx as TransactionClient;
      const conversations = tx.orm.public.Conversation;
      const current = await conversations
        .where({ id: aggregate.conversationId })
        .forUpdate()
        .first();

      if (expectedVersion === null) {
        if (current) throw new Error('CONVERSATION_VERSION_CONFLICT');
        if (aggregate.version !== 1) {
          throw new Error('CONVERSATION_INITIAL_VERSION_INVALID');
        }
        await conversations.create({
          id: aggregate.conversationId,
          ownerId: aggregate.actorId,
          locale: aggregate.locale,
          status: aggregate.status,
          version: aggregate.version,
          specialistId: aggregate.specialistId,
          activeDiscoverySpecialistId: aggregate.activeDiscoverySpecialistId ?? null,
          createdAt: new Date(aggregate.createdAt),
          updatedAt: new Date(aggregate.updatedAt),
          archivedAt: null,
        });
      } else {
        if (
          !current ||
          current.ownerId !== aggregate.actorId ||
          current.version !== expectedVersion ||
          aggregate.version !== expectedVersion + 1
        ) {
          throw new Error('CONVERSATION_VERSION_CONFLICT');
        }

        await conversations.where({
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
      }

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

      await tx.orm.public.ConversationTurnReceipt.create({
        conversationId: aggregate.conversationId,
        commandId: receipt.commandId,
        requestFingerprint: encryptedFingerprint.ciphertext,
        responseCiphertext: encryptedResult.ciphertext,
        encryptionKeyVersion: encryptedResult.keyVersion,
      });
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

  private client(): DatabaseClient {
    return this.prisma.client as unknown as DatabaseClient;
  }
}
