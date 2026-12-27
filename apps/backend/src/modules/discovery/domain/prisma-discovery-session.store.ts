import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { ConversationEncryptionService } from '../../conversation/conversation-encryption.service.js';
import { DiscoverySessionStore } from './discovery-session.store.js';
import type {
  DiscoveryCommandReceipt,
  DiscoverySessionAggregate,
} from './discovery.types.js';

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
      DiscoverySession: Model<Record<string, any>>;
      DiscoveryAnswer: Model<Record<string, any>>;
      DiscoveryCommandReceipt: Model<Record<string, any>>;
    };
  };
};

type DatabaseClient = TransactionClient & {
  transaction<T>(operation: (tx: TransactionClient) => Promise<T>): Promise<T>;
};

interface DiscoveryTransaction {
  sessionId: string;
  respondentId: string | null;
  aggregate: DiscoverySessionAggregate | null;
  receipts: Map<string, DiscoveryCommandReceipt>;
  originalReceiptIds: Set<string>;
  originalAggregateJson: string | null;
  tx: TransactionClient;
}

/**
 * PostgreSQL-backed Discovery repository. The full domain aggregate is stored
 * as authenticated ciphertext; normalized answer rows support indexed audit
 * and analytics without exposing answer values or attribution payloads.
 */
@Injectable()
export class PrismaDiscoverySessionStore extends DiscoverySessionStore {
  private readonly context = new AsyncLocalStorage<DiscoveryTransaction>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly encryption: ConversationEncryptionService,
  ) {
    super();
  }

  get(sessionId: string): DiscoverySessionAggregate | null {
    const transaction = this.transactionFor(sessionId);
    return transaction.aggregate ? structuredClone(transaction.aggregate) : null;
  }

  async load(sessionId: string): Promise<DiscoverySessionAggregate | null> {
    const row = await this.client().orm.public.DiscoverySession
      .where({ id: sessionId })
      .first();
    if (!row) return null;
    return this.decryptAggregate(row);
  }

  create(aggregate: DiscoverySessionAggregate): void {
    const transaction = this.transactionFor(aggregate.state.sessionId);
    if (transaction.aggregate) throw new Error('DISCOVERY_SESSION_ALREADY_EXISTS');
    transaction.aggregate = structuredClone(aggregate);
  }

  save(aggregate: DiscoverySessionAggregate): void {
    const transaction = this.transactionFor(aggregate.state.sessionId);
    if (!transaction.aggregate) throw new Error('DISCOVERY_SESSION_NOT_FOUND');
    transaction.aggregate = structuredClone(aggregate);
  }

  getReceipt<T = unknown>(
    sessionId: string,
    commandId: string,
  ): DiscoveryCommandReceipt<T> | null {
    const value = this.transactionFor(sessionId).receipts.get(commandId);
    return value ? structuredClone(value) as DiscoveryCommandReceipt<T> : null;
  }

  saveReceipt(sessionId: string, receipt: DiscoveryCommandReceipt): void {
    this.transactionFor(sessionId).receipts.set(
      receipt.commandId,
      structuredClone(receipt),
    );
  }

  async withTransaction<T>(
    sessionId: string,
    operation: () => Promise<T> | T,
    locale = 'fa',
  ): Promise<T> {
    if (!sessionId?.trim()) throw new Error('DISCOVERY_TRANSACTION_SESSION_REQUIRED');

    const active = this.context.getStore();
    if (active) {
      if (active.sessionId !== sessionId) {
        throw new Error('DISCOVERY_CROSS_SESSION_TRANSACTION_NOT_SUPPORTED');
      }
      return operation();
    }

    return this.client().transaction(async (tx) => {
      const sessionRow = await tx.orm.public.DiscoverySession
        .where({ id: sessionId })
        .forUpdate()
        .first();

      const respondentId = sessionRow?.respondentId ?? null;
      const aggregate = sessionRow ? this.decryptAggregate(sessionRow) : null;
      const receiptRows = sessionRow
        ? await tx.orm.public.DiscoveryCommandReceipt.where({ sessionId }).all()
        : [];
      const receipts = new Map<string, DiscoveryCommandReceipt>();
      for (const row of receiptRows) {
        if (!respondentId) throw new Error('DISCOVERY_SESSION_OWNER_MISSING');
        receipts.set(row.commandId, this.decryptReceipt(respondentId, sessionId, row));
      }

      const transaction: DiscoveryTransaction = {
        sessionId,
        respondentId,
        aggregate,
        receipts,
        originalReceiptIds: new Set(receipts.keys()),
        originalAggregateJson: aggregate ? JSON.stringify(aggregate) : null,
        tx,
      };

      return this.context.run(transaction, async () => {
        const result = await operation();
        if (!transaction.aggregate) {
          throw new Error('DISCOVERY_TRANSACTION_AGGREGATE_REQUIRED');
        }
        const aggregateChanged =
          JSON.stringify(transaction.aggregate) !== transaction.originalAggregateJson;
        const receiptsChanged = [...transaction.receipts.keys()]
          .some((commandId) => !transaction.originalReceiptIds.has(commandId));
        if (aggregateChanged) {
          await this.persistAggregate(transaction, locale);
          await this.persistAnswers(transaction);
        }
        if (receiptsChanged) {
          await this.persistNewReceipts(transaction);
        }
        return result;
      });
    });
  }

  private async persistAggregate(
    transaction: DiscoveryTransaction,
    locale: string,
  ): Promise<void> {
    const aggregate = transaction.aggregate!;
    const state = aggregate.state;
    const sessionId = transaction.sessionId;
    const respondentId = state.respondentId;
    const subjectId = state.subjectId ?? respondentId;
    const aad = this.aggregateAad(respondentId, sessionId);
    const encrypted = this.encryption.encrypt(JSON.stringify(aggregate), aad);
    const now = new Date();
    const database = transaction.tx.orm.public;

    if (!transaction.respondentId) {
      const existingConversation = await database.Conversation
        .where({ id: sessionId })
        .first();
      if (existingConversation) {
        if (existingConversation.ownerId !== respondentId) {
          throw new Error('DISCOVERY_SESSION_OWNER_IMMUTABLE');
        }
        await database.Conversation.where({ id: sessionId }).update({
          locale,
          status: state.status === 'PAUSED' ? 'PAUSED' : state.status === 'ACTIVE' ? 'ACTIVE' : 'CLOSED',
          specialistId: 'discovery',
          updatedAt: now,
        });
      } else {
        await database.Conversation.create({
          id: sessionId,
          ownerId: respondentId,
          locale,
          status: state.status === 'PAUSED' ? 'PAUSED' : state.status === 'ACTIVE' ? 'ACTIVE' : 'CLOSED',
          version: 0,
          specialistId: 'discovery',
          activeDiscoverySpecialistId: null,
          createdAt: now,
          updatedAt: now,
          archivedAt: null,
        });
      }
      await database.DiscoverySession.create({
        id: sessionId,
        conversationId: sessionId,
        respondentId,
        subjectId,
        stage: state.stage,
        status: state.status,
        summaryReview: state.summaryReview,
        version: 1,
        clarificationCount: aggregate.clarificationCount,
        locale,
        aggregateCiphertext: encrypted.ciphertext,
        encryptionKeyVersion: encrypted.keyVersion,
        createdAt: now,
        updatedAt: now,
        completedAt: state.status === 'COMPLETED' ? now : null,
      });
      transaction.respondentId = respondentId;
      return;
    }

    if (transaction.respondentId !== respondentId) {
      throw new Error('DISCOVERY_SESSION_OWNER_IMMUTABLE');
    }

    const current = await database.DiscoverySession.where({ id: sessionId }).first();
    if (!current) throw new Error('DISCOVERY_SESSION_NOT_FOUND');
    await database.DiscoverySession.where({ id: sessionId, version: current.version }).update({
      subjectId,
      stage: state.stage,
      status: state.status,
      summaryReview: state.summaryReview,
      version: current.version + 1,
      clarificationCount: aggregate.clarificationCount,
      locale,
      aggregateCiphertext: encrypted.ciphertext,
      encryptionKeyVersion: encrypted.keyVersion,
      updatedAt: now,
      completedAt: state.status === 'COMPLETED' ? now : null,
    });
    await database.Conversation.where({ id: sessionId }).update({
      locale,
      status: state.status === 'PAUSED' ? 'PAUSED' : state.status === 'ACTIVE' ? 'ACTIVE' : 'CLOSED',
      updatedAt: now,
    });
  }

  private async persistAnswers(transaction: DiscoveryTransaction): Promise<void> {
    const aggregate = transaction.aggregate!;
    const database = transaction.tx.orm.public.DiscoveryAnswer;
    const existing = await database.where({ sessionId: transaction.sessionId }).all();
    const existingIds = new Set(existing.map((row) => row.id));

    for (const answer of aggregate.answers) {
      const storageId = this.answerStorageId(transaction.sessionId, answer.id);
      const aad = this.answerAad(
        aggregate.state.respondentId,
        transaction.sessionId,
        storageId,
      );
      const encrypted = this.encryption.encrypt(JSON.stringify({
        value: answer.value ?? null,
        attribution: answer.attribution ?? null,
      }), aad);
      const data = {
        questionId: answer.questionId,
        subjectId: answer.subjectId ?? aggregate.state.respondentId,
        respondentId: answer.respondentId,
        actorId: answer.actorId,
        status: answer.status,
        valueCiphertext: encrypted.ciphertext,
        encryptionKeyVersion: encrypted.keyVersion,
        sourceType: answer.sourceType,
        revision: answer.revision,
        supersedesId: answer.supersedesId
          ? this.answerStorageId(transaction.sessionId, answer.supersedesId)
          : null,
        validity: answer.validity,
        recordedAt: new Date(answer.recordedAt),
      };

      if (existingIds.has(storageId)) {
        await database.where({ id: storageId, sessionId: transaction.sessionId }).update(data);
      } else {
        await database.create({
          id: storageId,
          sessionId: transaction.sessionId,
          ...data,
        });
      }
    }
  }

  private async persistNewReceipts(transaction: DiscoveryTransaction): Promise<void> {
    const aggregate = transaction.aggregate!;
    const database = transaction.tx.orm.public.DiscoveryCommandReceipt;
    for (const [commandId, receipt] of transaction.receipts) {
      if (transaction.originalReceiptIds.has(commandId)) continue;
      const aad = this.receiptAad(aggregate.state.respondentId, transaction.sessionId, commandId);
      const fingerprint = this.encryption.encrypt(receipt.fingerprint, `${aad}:fingerprint`);
      const response = this.encryption.encrypt(JSON.stringify(receipt.result), `${aad}:response`);
      if (fingerprint.keyVersion !== response.keyVersion) {
        throw new Error('DISCOVERY_ENCRYPTION_KEY_ROTATED_DURING_TURN');
      }
      await database.create({
        sessionId: transaction.sessionId,
        commandId,
        requestFingerprint: fingerprint.ciphertext,
        responseCiphertext: response.ciphertext,
        encryptionKeyVersion: response.keyVersion,
      });
    }
  }

  private decryptAggregate(row: Record<string, any>): DiscoverySessionAggregate {
    const plaintext = this.encryption.decrypt(
      row.aggregateCiphertext,
      this.aggregateAad(row.respondentId, row.id),
      row.encryptionKeyVersion,
    );
    const aggregate = JSON.parse(plaintext) as DiscoverySessionAggregate;
    if (
      aggregate.state.sessionId !== row.id ||
      aggregate.state.respondentId !== row.respondentId
    ) {
      throw new Error('DISCOVERY_AGGREGATE_IDENTITY_MISMATCH');
    }
    return aggregate;
  }

  private decryptReceipt(
    respondentId: string,
    sessionId: string,
    row: Record<string, any>,
  ): DiscoveryCommandReceipt {
    const aad = this.receiptAad(respondentId, sessionId, row.commandId);
    const fingerprint = this.encryption.decrypt(
      row.requestFingerprint,
      `${aad}:fingerprint`,
      row.encryptionKeyVersion,
    );
    const result = this.encryption.decrypt(
      row.responseCiphertext,
      `${aad}:response`,
      row.encryptionKeyVersion,
    );
    return {
      commandId: row.commandId,
      fingerprint,
      result: JSON.parse(result),
    };
  }

  private transactionFor(sessionId: string): DiscoveryTransaction {
    const transaction = this.context.getStore();
    if (!transaction || transaction.sessionId !== sessionId) {
      throw new Error('DISCOVERY_TRANSACTION_REQUIRED');
    }
    return transaction;
  }

  private aggregateAad(respondentId: string, sessionId: string): string {
    return `discovery:${respondentId}:${sessionId}:aggregate`;
  }

  private answerStorageId(sessionId: string, answerId: string): string {
    return createHash('sha256')
      .update(`tookepa:discovery-answer:${sessionId}:${answerId}`, 'utf8')
      .digest('hex');
  }

  private answerAad(respondentId: string, sessionId: string, answerId: string): string {
    return `discovery:${respondentId}:${sessionId}:answer:${answerId}`;
  }

  private receiptAad(respondentId: string, sessionId: string, commandId: string): string {
    return `discovery:${respondentId}:${sessionId}:receipt:${commandId}`;
  }

  private client(): DatabaseClient {
    return this.prisma.client as unknown as DatabaseClient;
  }
}
