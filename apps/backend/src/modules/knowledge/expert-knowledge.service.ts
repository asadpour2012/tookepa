import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ConversationEncryptionService } from '../conversation/conversation-encryption.service.js';

export type ExpertKnowledgeSpecialist =
  | 'general'
  | 'discovery'
  | 'educational'
  | 'career'
  | 'business'
  | 'personal-growth';

export type ExpertKnowledgeRole = 'STUDENT' | 'PARENT' | 'SCHOOL' | 'ADMIN';
export type ExpertKnowledgeSourceType =
  | 'INTERNAL_CONTENT'
  | 'LICENSED_DOCUMENT'
  | 'OFFICIAL_WEB_SOURCE'
  | 'CURATED_REFERENCE';

export interface ExpertKnowledgeDraftInput {
  sourceKey: string;
  title: string;
  summary?: string;
  sourceType: ExpertKnowledgeSourceType;
  sourceTitle: string;
  sourceUri?: string;
  sourceVersion?: string;
  license?: string;
  language: 'fa' | 'en' | 'ar' | 'zh';
  specialistId: ExpertKnowledgeSpecialist;
  minimumRole: ExpertKnowledgeRole;
  version: number;
  content: string;
  sourceAccessedAt?: string;
  validFrom?: string;
  validUntil?: string;
}

export interface ExpertKnowledgeCitation {
  documentId: string;
  title: string;
  sourceTitle: string;
  sourceUri: string | null;
  sourceVersion: string | null;
  version: number;
  locator: string | null;
  content: string;
  score: number;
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
      ExpertKnowledgeDocument: Model<Record<string, any>>;
      ExpertKnowledgeChunk: Model<Record<string, any>>;
    };
  };
};

type DatabaseClient = TransactionClient & {
  transaction<T>(operation: (tx: TransactionClient) => Promise<T>): Promise<T>;
};

const SPECIALISTS: readonly ExpertKnowledgeSpecialist[] = [
  'general', 'discovery', 'educational', 'career', 'business', 'personal-growth',
];
const ROLES: readonly ExpertKnowledgeRole[] = ['STUDENT', 'PARENT', 'SCHOOL', 'ADMIN'];
const SOURCE_TYPES: readonly ExpertKnowledgeSourceType[] = [
  'INTERNAL_CONTENT', 'LICENSED_DOCUMENT', 'OFFICIAL_WEB_SOURCE', 'CURATED_REFERENCE',
];
const MAX_CONTENT_CHARS = 500_000;
const MAX_CHUNKS = 200;
const CHUNK_CHARS = 1_800;

function sha256(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

function normalize(value: string): string {
  return value.normalize('NFKC')
    .replace(/[\u200c\u200d\u200e\u200f\u064b-\u065f\u0670]/gu, '')
    .toLocaleLowerCase()
    .replace(/ي/gu, 'ی')
    .replace(/ك/gu, 'ک')
    .replace(/\s+/gu, ' ')
    .trim();
}

function tokens(value: string): string[] {
  const segments = normalize(value).match(/[\p{Script=Han}]+|[\p{L}\p{N}]+/gu) ?? [];
  return segments.flatMap((segment) => {
    if (!/\p{Script=Han}/u.test(segment)) {
      return segment.match(/[\p{L}\p{N}]{2,}/gu) ?? [];
    }
    const grams: string[] = [];
    for (let size = 2; size <= Math.min(3, segment.length); size += 1) {
      for (let index = 0; index + size <= segment.length; index += 1) {
        grams.push(segment.slice(index, index + size));
      }
    }
    return grams.length > 0 ? grams : [segment];
  });
}

function splitIntoChunks(content: string): string[] {
  const paragraphs = content.replace(/\r\n?/gu, '\n').split(/\n{2,}/gu);
  const chunks: string[] = [];
  let current = '';

  for (const paragraph of paragraphs) {
    const value = paragraph.trim();
    if (!value) continue;
    const pieces = value.match(new RegExp('[\\s\\S]{1,' + CHUNK_CHARS + '}', 'gu')) ?? [];
    for (const piece of pieces) {
      if (current && current.length + piece.length + 2 > CHUNK_CHARS) {
        chunks.push(current);
        current = '';
      }
      current = current ? current + '\n\n' + piece : piece;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

/**
 * Versioned, permission-aware expert knowledge with encrypted chunks.
 *
 * Ingestion is admin-controlled and always creates a DRAFT. Only explicitly
 * approved, currently valid documents can be retrieved. Retrieval is lexical
 * and source-traceable; it never fetches a source URL or sends knowledge to an
 * external model provider.
 */
@Injectable()
export class ExpertKnowledgeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly encryption: ConversationEncryptionService,
  ) {}

  async createDraft(input: ExpertKnowledgeDraftInput, actorId: string): Promise<{ id: string; status: string; chunkCount: number }> {
    this.assertEnabled();
    this.validateDraft(input);
    this.encryption.assertConfigured();

    const documentId = randomUUID();
    const now = new Date();
    const chunks = splitIntoChunks(input.content);
    if (chunks.length === 0 || chunks.length > MAX_CHUNKS) {
      throw new Error('EXPERT_KNOWLEDGE_CHUNK_LIMIT');
    }

    const client = this.client();
    await client.transaction(async (rawTx) => {
      const database = (rawTx as TransactionClient).orm.public;
      await database.ExpertKnowledgeDocument.create({
        id: documentId,
        sourceKey: input.sourceKey.trim(),
        title: input.title.trim(),
        summary: input.summary?.trim() || null,
        sourceType: input.sourceType,
        sourceTitle: input.sourceTitle.trim(),
        sourceUri: input.sourceUri?.trim() || null,
        sourceVersion: input.sourceVersion?.trim() || null,
        license: input.license?.trim() || null,
        language: input.language,
        specialistId: input.specialistId,
        minimumRole: input.minimumRole,
        status: 'DRAFT',
        version: input.version,
        contentHash: sha256(input.content),
        sourceAccessedAt: input.sourceAccessedAt ? new Date(input.sourceAccessedAt) : null,
        validFrom: input.validFrom ? new Date(input.validFrom) : null,
        validUntil: input.validUntil ? new Date(input.validUntil) : null,
        createdById: actorId,
        approvedById: null,
        approvedAt: null,
        createdAt: now,
        updatedAt: now,
      });

      for (let ordinal = 0; ordinal < chunks.length; ordinal += 1) {
        const chunk = chunks[ordinal];
        const encrypted = this.encryption.encrypt(chunk, this.chunkAad(documentId, ordinal));
        await database.ExpertKnowledgeChunk.create({
          id: randomUUID(),
          documentId,
          ordinal,
          encryptedContent: encrypted.ciphertext,
          encryptionKeyVersion: encrypted.keyVersion,
          contentHash: sha256(chunk),
          sourceLocator: 'chunk:' + String(ordinal + 1),
          tokenCount: tokens(chunk).length,
          metadata: { language: input.language },
          createdAt: now,
        });
      }
    });

    return { id: documentId, status: 'DRAFT', chunkCount: chunks.length };
  }

  async approve(documentId: string, actorId: string): Promise<void> {
    this.assertEnabled();
    await this.client().transaction(async (rawTx) => {
      const database = (rawTx as TransactionClient).orm.public;
      const initial = await database.ExpertKnowledgeDocument.where({ id: documentId }).first();
      if (!initial) throw new Error('EXPERT_KNOWLEDGE_DOCUMENT_NOT_FOUND');
      // Lock every version for the same source in one consistent query before
      // checking or activating one; concurrent approvals cannot both go ACTIVE.
      const candidates = await database.ExpertKnowledgeDocument
        .where({ sourceKey: initial.sourceKey })
        .all();
      // Lock each version with a single-row SELECT FOR UPDATE in stable order.
      // Refresh each row after the lock is acquired so a concurrent approval
      // is observed before checking the active-version invariant.
      const sourceVersions: Record<string, any>[] = [];
      for (const candidate of [...candidates].sort((a, b) => String(a.id).localeCompare(String(b.id)))) {
        const locked = await database.ExpertKnowledgeDocument
          .where({ id: candidate.id })
          .forUpdate()
          .first();
        if (locked) sourceVersions.push(locked);
      }
      const row = sourceVersions.find((item) => item.id === documentId);
      if (!row) throw new Error('EXPERT_KNOWLEDGE_DOCUMENT_NOT_FOUND');
      if (row.status !== 'DRAFT') throw new Error('EXPERT_KNOWLEDGE_DOCUMENT_NOT_APPROVABLE');
      const chunks = await database.ExpertKnowledgeChunk.where({ documentId }).all();
      if (chunks.length === 0) throw new Error('EXPERT_KNOWLEDGE_DOCUMENT_EMPTY');
      if (sourceVersions.some((item) => item.id !== documentId && item.status === 'ACTIVE')) {
        throw new Error('EXPERT_KNOWLEDGE_PREVIOUS_VERSION_ACTIVE');
      }
      if (sourceVersions.some((item) => item.id !== documentId && Number(item.version) > Number(row.version))) {
        throw new Error('EXPERT_KNOWLEDGE_VERSION_NOT_MONOTONIC');
      }
      const now = new Date();
      await database.ExpertKnowledgeDocument.where({ id: documentId, status: 'DRAFT' }).update({
        status: 'ACTIVE',
        approvedById: actorId,
        approvedAt: now,
        updatedAt: now,
      });
    });
  }

  async revoke(documentId: string, actorId: string): Promise<void> {
    this.assertEnabled();
    await this.client().transaction(async (rawTx) => {
      const database = (rawTx as TransactionClient).orm.public;
      const row = await database.ExpertKnowledgeDocument
        .where({ id: documentId })
        .forUpdate()
        .first();
      if (!row) throw new Error('EXPERT_KNOWLEDGE_DOCUMENT_NOT_FOUND');
      if (row.status === 'ARCHIVED') throw new Error('EXPERT_KNOWLEDGE_DOCUMENT_ARCHIVED');
      if (row.status === 'REVOKED') return;
      const now = new Date();
      await database.ExpertKnowledgeDocument.where({ id: documentId }).update({
        status: 'REVOKED',
        revokedById: actorId,
        revokedAt: now,
        updatedAt: now,
      });
    });
  }

  async listDocuments(): Promise<Array<Record<string, unknown>>> {
    this.assertEnabled();
    const rows = await this.client().orm.public.ExpertKnowledgeDocument.where({}).all();
    return rows
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .map((row) => ({
        id: row.id,
        title: row.title,
        sourceTitle: row.sourceTitle,
        sourceUri: row.sourceUri ?? null,
        sourceVersion: row.sourceVersion ?? null,
        sourceType: row.sourceType,
        language: row.language,
        specialistId: row.specialistId,
        minimumRole: row.minimumRole,
        status: row.status,
        version: row.version,
        contentHash: row.contentHash,
        createdAt: new Date(row.createdAt).toISOString(),
        approvedAt: row.approvedAt ? new Date(row.approvedAt).toISOString() : null,
        revokedAt: row.revokedAt ? new Date(row.revokedAt).toISOString() : null,
      }));
  }

  async search(input: {
    specialistId: ExpertKnowledgeSpecialist;
    language: 'fa' | 'en' | 'ar' | 'zh';
    role: ExpertKnowledgeRole;
    query: string;
    limit?: number;
  }): Promise<ExpertKnowledgeCitation[]> {
    if (!this.isEnabled()) return [];
    this.encryption.assertConfigured();

    if (typeof input.query !== 'string' || input.query.length > 5000) {
      throw new Error('EXPERT_KNOWLEDGE_QUERY_INVALID');
    }
    const queryTerms = [...new Set(tokens(input.query))].slice(0, 80);
    if (queryTerms.length === 0) return [];
    const now = Date.now();
    const documents = await this.client().orm.public.ExpertKnowledgeDocument
      .where({ status: 'ACTIVE', language: input.language })
      .all();

    const eligible = documents.filter((document) =>
      (document.specialistId === input.specialistId || document.specialistId === 'general') &&
      this.canAccess(input.role, document.minimumRole) &&
      (!document.validFrom || new Date(document.validFrom).getTime() <= now) &&
      (!document.validUntil || new Date(document.validUntil).getTime() > now),
    );

    const candidates: ExpertKnowledgeCitation[] = [];
    for (const document of eligible.slice(0, 100)) {
      const chunks = await this.client().orm.public.ExpertKnowledgeChunk
        .where({ documentId: document.id })
        .all();
      for (const chunk of chunks) {
        const content = this.encryption.decrypt(
          chunk.encryptedContent,
          this.chunkAad(document.id, chunk.ordinal),
          chunk.encryptionKeyVersion,
        );
        const normalizedContent = normalize(content);
        let score = 0;
        for (const term of queryTerms) {
          const escaped = term.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
          const occurrences = normalizedContent.match(new RegExp(escaped, 'gu'))?.length ?? 0;
          score += Math.min(occurrences, 4) * Math.min(term.length / 5, 2);
        }
        if (score > 0) {
          candidates.push({
            documentId: document.id,
            title: document.title,
            sourceTitle: document.sourceTitle,
            sourceUri: document.sourceUri ?? null,
            sourceVersion: document.sourceVersion ?? null,
            version: document.version,
            locator: chunk.sourceLocator ?? null,
            content,
            score,
          });
        }
      }
    }

    return candidates
      .sort((a, b) => b.score - a.score)
      .slice(0, Math.min(8, Math.max(1, input.limit ?? 5)));
  }

  private validateDraft(input: ExpertKnowledgeDraftInput): void {
    if (!input.sourceKey.trim() || input.sourceKey.length > 180) throw new Error('EXPERT_KNOWLEDGE_SOURCE_KEY_INVALID');
    if (!input.title.trim() || input.title.length > 180) throw new Error('EXPERT_KNOWLEDGE_TITLE_INVALID');
    if (!input.sourceTitle.trim() || input.sourceTitle.length > 180) throw new Error('EXPERT_KNOWLEDGE_SOURCE_TITLE_INVALID');
    if (!SOURCE_TYPES.includes(input.sourceType)) throw new Error('EXPERT_KNOWLEDGE_SOURCE_TYPE_INVALID');
    if (!SPECIALISTS.includes(input.specialistId)) throw new Error('EXPERT_KNOWLEDGE_SPECIALIST_INVALID');
    if (!ROLES.includes(input.minimumRole)) throw new Error('EXPERT_KNOWLEDGE_ROLE_INVALID');
    if (!['fa', 'en', 'ar', 'zh'].includes(input.language)) throw new Error('EXPERT_KNOWLEDGE_LANGUAGE_INVALID');
    if (!Number.isInteger(input.version) || input.version < 1) throw new Error('EXPERT_KNOWLEDGE_VERSION_INVALID');
    if (typeof input.content !== 'string' || input.content.trim().length < 20 || input.content.length > MAX_CONTENT_CHARS) {
      throw new Error('EXPERT_KNOWLEDGE_CONTENT_INVALID');
    }
    if ((input.sourceType === 'LICENSED_DOCUMENT' || input.sourceType === 'OFFICIAL_WEB_SOURCE') && !input.license?.trim()) {
      throw new Error('EXPERT_KNOWLEDGE_LICENSE_REQUIRED');
    }
    if (input.sourceUri) {
      let uri: URL;
      try { uri = new URL(input.sourceUri); } catch { throw new Error('EXPERT_KNOWLEDGE_SOURCE_URI_INVALID'); }
      if (uri.protocol !== 'https:' || uri.username || uri.password) throw new Error('EXPERT_KNOWLEDGE_SOURCE_URI_INVALID');
    }
    for (const value of [input.sourceAccessedAt, input.validFrom, input.validUntil]) {
      if (value && !Number.isFinite(Date.parse(value))) throw new Error('EXPERT_KNOWLEDGE_DATE_INVALID');
    }
    if (input.validFrom && input.validUntil && Date.parse(input.validUntil) <= Date.parse(input.validFrom)) {
      throw new Error('EXPERT_KNOWLEDGE_VALIDITY_RANGE_INVALID');
    }
  }

  private canAccess(role: ExpertKnowledgeRole, minimumRole: ExpertKnowledgeRole): boolean {
    if (minimumRole === 'STUDENT') return true;
    if (minimumRole === 'ADMIN') return role === 'ADMIN';
    return role === minimumRole || role === 'ADMIN';
  }

  private chunkAad(documentId: string, ordinal: number): string {
    return 'expert-knowledge:' + documentId + ':' + ordinal;
  }

  private isEnabled(): boolean {
    return process.env.EXPERT_KNOWLEDGE_ENABLED === 'true';
  }

  private assertEnabled(): void {
    if (!this.isEnabled()) throw new ServiceUnavailableException('EXPERT_KNOWLEDGE_NOT_ENABLED');
  }

  private client(): DatabaseClient {
    return this.prisma.client as unknown as DatabaseClient;
  }
}
