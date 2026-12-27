import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ConversationEncryptionService } from '../conversation/conversation-encryption.service.js';
import { assessExternalAiEligibility } from './external-ai-data-policy.js';
import type { AssistantLocale } from './assistant-routing.service.js';

export type UserMemoryCategory =
  | 'INTEREST'
  | 'STRENGTH'
  | 'GOAL'
  | 'PREFERENCE'
  | 'LEARNING_CONTEXT'
  | 'GROWTH_CONTEXT';

export interface UserMemoryItemView {
  id: string;
  category: UserMemoryCategory;
  content: string;
  sensitivity: 'LOW' | 'MEDIUM';
  status: 'CANDIDATE' | 'CONFIRMED' | 'REJECTED' | 'DELETED' | 'EXPIRED';
  createdAt: string;
  updatedAt: string;
  expiresAt: string | null;
  confirmedAt: string | null;
}

type Query<T> = {
  first(): Promise<T | undefined>;
  all(): Promise<T[]>;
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
      UserMemoryItem: Model<Record<string, any>>;
      MemoryEvidence: Model<Record<string, any>>;
    };
  };
};

type DatabaseClient = TransactionClient & {
  transaction<T>(operation: (tx: TransactionClient) => Promise<T>): Promise<T>;
};

const CATEGORIES: readonly UserMemoryCategory[] = [
  'INTEREST',
  'STRENGTH',
  'GOAL',
  'PREFERENCE',
  'LEARNING_CONTEXT',
  'GROWTH_CONTEXT',
];

const SENSITIVITY: Record<UserMemoryCategory, 'LOW' | 'MEDIUM'> = {
  INTEREST: 'LOW',
  STRENGTH: 'LOW',
  GOAL: 'LOW',
  PREFERENCE: 'LOW',
  LEARNING_CONTEXT: 'MEDIUM',
  GROWTH_CONTEXT: 'MEDIUM',
};

/**
 * User-controlled, encrypted memory lifecycle.
 *
 * Memory is never silently promoted from a chat transcript: new items start
 * as candidates and require explicit confirmation. This API remains opt-in
 * until the persistence migration is applied in the target environment.
 */
@Injectable()
export class UserMemoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly encryption: ConversationEncryptionService,
  ) {}

  async list(userId: string): Promise<UserMemoryItemView[]> {
    this.assertEnabled();
    await this.expireDueItems(userId);
    const rows = await this.client().orm.public.UserMemoryItem
      .where({ userId })
      .all();
    return rows
      .filter((row) => row.status !== 'DELETED' && row.status !== 'EXPIRED' && row.status !== 'REJECTED')
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .map((row) => this.toView(userId, row));
  }

  async createCandidate(
    userId: string,
    category: UserMemoryCategory,
    content: string,
    locale: AssistantLocale,
  ): Promise<UserMemoryItemView> {
    this.assertEnabled();
    this.validateInput(category, content, locale);
    this.encryption.assertConfigured();

    const id = randomUUID();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const encrypted = this.encryption.encrypt(content.trim(), this.aad(userId, id));
    const client = this.client();

    await client.transaction(async (rawTx) => {
      const database = (rawTx as TransactionClient).orm.public;
      await database.UserMemoryItem.create({
        id,
        userId,
        category,
        encryptedContent: encrypted.ciphertext,
        encryptionKeyVersion: encrypted.keyVersion,
        sensitivity: SENSITIVITY[category],
        status: 'CANDIDATE',
        confidence: null,
        createdAt: now,
        updatedAt: now,
        expiresAt,
        confirmedAt: null,
        deletedAt: null,
      });
      await database.MemoryEvidence.create({
        memoryItemId: id,
        conversationMessageId: null,
        provenance: 'USER_EXPLICIT_CANDIDATE',
        sourceTimestamp: now,
        createdAt: now,
      });
    });

    return {
      id,
      category,
      content: content.trim(),
      sensitivity: SENSITIVITY[category],
      status: 'CANDIDATE',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      confirmedAt: null,
    };
  }

  async confirm(userId: string, itemId: string): Promise<UserMemoryItemView> {
    this.assertEnabled();
    await this.expireDueItems(userId);
    this.encryption.assertConfigured();
    return this.client().transaction(async (rawTx) => {
      const database = (rawTx as TransactionClient).orm.public;
      const row = await database.UserMemoryItem.where({ id: itemId, userId }).forUpdate().first();
      if (!row || row.status === 'DELETED' || row.status === 'EXPIRED' || row.status === 'REJECTED') {
        throw new Error('USER_MEMORY_ITEM_NOT_FOUND');
      }
      if (row.status !== 'CANDIDATE') throw new Error('USER_MEMORY_ITEM_NOT_CONFIRMABLE');
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 180 * 24 * 60 * 60 * 1000);
      await database.UserMemoryItem.where({ id: itemId, userId, status: 'CANDIDATE' }).update({
        status: 'CONFIRMED',
        confirmedAt: now,
        expiresAt,
        updatedAt: now,
      });
      await database.MemoryEvidence.create({
        memoryItemId: itemId,
        conversationMessageId: null,
        provenance: 'USER_CONFIRMED',
        sourceTimestamp: now,
        createdAt: now,
      });
      return this.toView(userId, {
        ...row,
        status: 'CONFIRMED',
        confirmedAt: now,
        expiresAt,
        updatedAt: now,
      });
    });
  }

  async correct(
    userId: string,
    itemId: string,
    content: string,
    locale: AssistantLocale,
  ): Promise<UserMemoryItemView> {
    this.assertEnabled();
    await this.expireDueItems(userId);
    this.encryption.assertConfigured();

    return this.client().transaction(async (rawTx) => {
      const database = (rawTx as TransactionClient).orm.public;
      const row = await database.UserMemoryItem.where({ id: itemId, userId }).forUpdate().first();
      if (!row || row.status === 'DELETED' || row.status === 'EXPIRED' || row.status === 'REJECTED') {
        throw new Error('USER_MEMORY_ITEM_NOT_FOUND');
      }
      if (row.status !== 'CANDIDATE' && row.status !== 'CONFIRMED') {
        throw new Error('USER_MEMORY_ITEM_NOT_CORRECTABLE');
      }
      this.validateInput(row.category as UserMemoryCategory, content, locale);
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      const encrypted = this.encryption.encrypt(content.trim(), this.aad(userId, itemId));
      await database.UserMemoryItem.where({ id: itemId, userId }).update({
        encryptedContent: encrypted.ciphertext,
        encryptionKeyVersion: encrypted.keyVersion,
        status: 'CANDIDATE',
        confidence: null,
        confirmedAt: null,
        expiresAt,
        updatedAt: now,
      });
      await database.MemoryEvidence.create({
        memoryItemId: itemId,
        conversationMessageId: null,
        provenance: 'USER_CORRECTION',
        sourceTimestamp: now,
        createdAt: now,
      });
      return this.toView(userId, {
        ...row,
        encryptedContent: encrypted.ciphertext,
        encryptionKeyVersion: encrypted.keyVersion,
        status: 'CANDIDATE',
        confirmedAt: null,
        expiresAt,
        updatedAt: now,
      });
    });
  }

  async deleteAll(userId: string): Promise<number> {
    this.assertEnabled();
    this.encryption.assertConfigured();
    return this.client().transaction(async (rawTx) => {
      const database = (rawTx as TransactionClient).orm.public;
      const rows = await database.UserMemoryItem.where({ userId }).forUpdate().all();
      const active = rows.filter((row) =>
        row.status !== 'DELETED' && row.status !== 'EXPIRED' && row.status !== 'REJECTED',
      );
      const now = new Date();
      for (const row of active) {
        const encrypted = this.encryption.encrypt('', this.aad(userId, row.id));
        await database.UserMemoryItem.where({ id: row.id, userId }).update({
          encryptedContent: encrypted.ciphertext,
          encryptionKeyVersion: encrypted.keyVersion,
          status: 'DELETED',
          confirmedAt: null,
          deletedAt: now,
          updatedAt: now,
        });
        await database.MemoryEvidence.create({
          memoryItemId: row.id,
          conversationMessageId: null,
          provenance: 'USER_DELETED',
          sourceTimestamp: now,
          createdAt: now,
        });
      }
      return active.length;
    });
  }

  async reject(userId: string, itemId: string): Promise<void> {
    await this.terminalize(userId, itemId, 'REJECTED');
  }

  async delete(userId: string, itemId: string): Promise<void> {
    await this.terminalize(userId, itemId, 'DELETED');
  }

  async getContextIfEnabled(userId: string): Promise<Array<{
    category: UserMemoryCategory;
    content: string;
  }>> {
    if (process.env.USER_MEMORY_ENABLED !== 'true') return [];
    return this.getConfirmedContext(userId, 10);
  }

  async getConfirmedContext(userId: string, limit = 10): Promise<Array<{
    category: UserMemoryCategory;
    content: string;
  }>> {
    this.assertEnabled();
    await this.expireDueItems(userId);
    const now = Date.now();
    const rows = await this.client().orm.public.UserMemoryItem
      .where({ userId, status: 'CONFIRMED' })
      .all();
    return rows
      .filter((row) =>
        (row.sensitivity === 'LOW' || row.sensitivity === 'MEDIUM') &&
        (!row.expiresAt || new Date(row.expiresAt).getTime() > now),
      )
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, Math.max(0, Math.min(limit, 20)))
      .map((row) => ({
        category: row.category as UserMemoryCategory,
        content: this.decrypt(userId, row),
      }));
  }

  async expireDueItems(userId: string): Promise<number> {
    this.assertEnabled();
    const now = new Date();
    const rows = await this.client().orm.public.UserMemoryItem
      .where({ userId })
      .all();
    const expired = rows.filter((row) =>
      (row.status === 'CANDIDATE' || row.status === 'CONFIRMED') &&
      row.expiresAt &&
      new Date(row.expiresAt).getTime() <= now.getTime(),
    );
    let terminalized = 0;
    for (const row of expired) {
      if (await this.terminalize(userId, row.id, 'EXPIRED')) terminalized += 1;
    }
    return terminalized;
  }

  private async terminalize(
    userId: string,
    itemId: string,
    status: 'REJECTED' | 'DELETED' | 'EXPIRED',
  ): Promise<boolean> {
    this.assertEnabled();
    this.encryption.assertConfigured();
    return this.client().transaction(async (rawTx) => {
      const database = (rawTx as TransactionClient).orm.public;
      const row = await database.UserMemoryItem.where({ id: itemId, userId }).forUpdate().first();
      if (!row) throw new Error('USER_MEMORY_ITEM_NOT_FOUND');
      if (row.status === 'DELETED' || row.status === 'EXPIRED' || row.status === 'REJECTED') {
        return false;
      }
      const now = new Date();
      const encrypted = this.encryption.encrypt('', this.aad(userId, itemId));
      await database.UserMemoryItem.where({ id: itemId, userId }).update({
        encryptedContent: encrypted.ciphertext,
        encryptionKeyVersion: encrypted.keyVersion,
        status,
        confirmedAt: null,
        deletedAt: status === 'DELETED' ? now : row.deletedAt ?? null,
        updatedAt: now,
      });
      await database.MemoryEvidence.create({
        memoryItemId: itemId,
        conversationMessageId: null,
        provenance: status === 'REJECTED'
          ? 'USER_REJECTED'
          : status === 'DELETED'
            ? 'USER_DELETED'
            : 'SYSTEM_EXPIRED',
        sourceTimestamp: now,
        createdAt: now,
      });
      return true;
    });
  }

  private validateInput(
    category: UserMemoryCategory,
    content: string,
    locale: AssistantLocale,
  ): void {
    if (!CATEGORIES.includes(category)) throw new Error('USER_MEMORY_CATEGORY_INVALID');
    if (typeof content !== 'string' || !content.trim() || content.trim().length > 2000) {
      throw new Error('USER_MEMORY_CONTENT_INVALID');
    }
    const eligibility = assessExternalAiEligibility(locale, content, 0, true);
    if (!eligibility.allowed) throw new Error('USER_MEMORY_CONTENT_RESTRICTED');
  }

  private toView(userId: string, row: Record<string, any>): UserMemoryItemView {
    return {
      id: row.id,
      category: row.category as UserMemoryCategory,
      content: this.decrypt(userId, row),
      sensitivity: row.sensitivity,
      status: row.status,
      createdAt: new Date(row.createdAt).toISOString(),
      updatedAt: new Date(row.updatedAt).toISOString(),
      expiresAt: row.expiresAt ? new Date(row.expiresAt).toISOString() : null,
      confirmedAt: row.confirmedAt ? new Date(row.confirmedAt).toISOString() : null,
    };
  }

  private decrypt(userId: string, row: Record<string, any>): string {
    return this.encryption.decrypt(
      row.encryptedContent,
      this.aad(userId, row.id),
      row.encryptionKeyVersion,
    );
  }

  private aad(userId: string, itemId: string): string {
    return `user-memory:${userId}:${itemId}:content`;
  }

  private assertEnabled(): void {
    if (process.env.USER_MEMORY_ENABLED !== 'true') {
      throw new ServiceUnavailableException('USER_MEMORY_NOT_ENABLED');
    }
  }

  private client(): DatabaseClient {
    return this.prisma.client as unknown as DatabaseClient;
  }
}
