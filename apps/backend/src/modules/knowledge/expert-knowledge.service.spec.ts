import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExpertKnowledgeService } from './expert-knowledge.service.js';

function createHarness() {
  const documents: Record<string, any>[] = [];
  const chunks: Record<string, any>[] = [];

  function model(rows: Record<string, any>[]) {
    return {
      where(filter: Record<string, unknown>) {
        const matches = () => rows.filter((row) =>
          Object.entries(filter).every(([key, value]) => row[key] === value),
        );
        const query: any = {
          async first() { return matches()[0]; },
          async all() { return matches(); },
          forUpdate() { return query; },
          async update(data: Record<string, unknown>) {
            for (const row of matches()) Object.assign(row, data);
          },
        };
        return query;
      },
      async create(data: Record<string, unknown>) {
        const row = { ...data };
        rows.push(row);
        return row;
      },
    };
  }

  const database = {
    orm: {
      public: {
        ExpertKnowledgeDocument: model(documents),
        ExpertKnowledgeChunk: model(chunks),
      },
    },
  };
  const prisma = {
    client: {
      ...database,
      async transaction<T>(operation: (tx: typeof database) => Promise<T>) {
        return operation(database);
      },
    },
  };
  const encryption = {
    assertConfigured: vi.fn(),
    encrypt: vi.fn((value: string) => ({ ciphertext: 'encrypted:' + value, keyVersion: 'v1' })),
    decrypt: vi.fn((value: string) => value.replace(/^encrypted:/u, '')),
  };
  const service = new ExpertKnowledgeService(prisma as never, encryption as never);
  return { service, documents, chunks, encryption };
}

const draft = {
  sourceKey: 'career-guide',
  title: 'Career guide',
  summary: 'A short approved career guide.',
  sourceType: 'CURATED_REFERENCE' as const,
  sourceTitle: 'Tookepa Editorial Team',
  sourceUri: 'https://example.org/career-guide',
  sourceVersion: '2026.1',
  license: 'CC BY 4.0',
  language: 'en' as const,
  specialistId: 'general' as const,
  minimumRole: 'STUDENT' as const,
  version: 1,
  content: 'Career planning starts with understanding interests and strengths. Compare options using reliable evidence and revisit the plan as circumstances change.',
};

describe('ExpertKnowledgeService', () => {
  beforeEach(() => {
    vi.stubEnv('EXPERT_KNOWLEDGE_ENABLED', 'true');
  });

  it('stores source metadata and encrypted, bounded chunks as a draft', async () => {
    const { service, documents, chunks, encryption } = createHarness();
    const result = await service.createDraft(draft, 'admin-1');

    expect(result.status).toBe('DRAFT');
    expect(result.chunkCount).toBeGreaterThan(0);
    expect(documents).toHaveLength(1);
    expect(documents[0]).toMatchObject({
      sourceKey: 'career-guide',
      sourceTitle: 'Tookepa Editorial Team',
      sourceUri: 'https://example.org/career-guide',
      status: 'DRAFT',
      specialistId: 'general',
      createdById: 'admin-1',
    });
    expect(chunks.every((chunk) => String(chunk.encryptedContent).startsWith('encrypted:'))).toBe(true);
    expect(encryption.encrypt).toHaveBeenCalled();
  });

  it('rejects insecure source URLs and licensed sources without a license', async () => {
    const { service } = createHarness();
    await expect(service.createDraft({ ...draft, sourceUri: 'http://example.org/source' }, 'admin-1'))
      .rejects.toThrow('EXPERT_KNOWLEDGE_SOURCE_URI_INVALID');
    await expect(service.createDraft({ ...draft, sourceType: 'LICENSED_DOCUMENT', license: '' }, 'admin-1'))
      .rejects.toThrow('EXPERT_KNOWLEDGE_LICENSE_REQUIRED');
  });

  it('requires explicit approval before a document becomes retrievable', async () => {
    const { service, documents } = createHarness();
    const created = await service.createDraft(draft, 'admin-1');

    const before = await service.search({
      specialistId: 'general',
      language: 'en',
      role: 'STUDENT',
      query: 'career interests strengths',
    });
    expect(before).toEqual([]);

    await service.approve(created.id, 'admin-2');
    expect(documents[0]).toMatchObject({
      status: 'ACTIVE',
      approvedById: 'admin-2',
    });

    const after = await service.search({
      specialistId: 'general',
      language: 'en',
      role: 'STUDENT',
      query: 'career interests strengths',
    });
    expect(after.length).toBeGreaterThan(0);
    expect(after[0]).toMatchObject({
      documentId: created.id,
      title: 'Career guide',
      sourceTitle: 'Tookepa Editorial Team',
      sourceVersion: '2026.1',
    });
    expect(after[0].content).toContain('Career planning');
  });

  it('enforces document role and specialist access during retrieval', async () => {
    const { service } = createHarness();
    const created = await service.createDraft({
      ...draft,
      specialistId: 'career',
      minimumRole: 'PARENT',
    }, 'admin-1');
    await service.approve(created.id, 'admin-1');

    const student = await service.search({
      specialistId: 'career',
      language: 'en',
      role: 'STUDENT',
      query: 'career planning',
    });
    const parentWrongSpecialist = await service.search({
      specialistId: 'business',
      language: 'en',
      role: 'PARENT',
      query: 'career planning',
    });
    const parent = await service.search({
      specialistId: 'career',
      language: 'en',
      role: 'PARENT',
      query: 'career planning',
    });

    expect(student).toEqual([]);
    expect(parentWrongSpecialist).toEqual([]);
    expect(parent.length).toBeGreaterThan(0);
  });

  it('removes revoked sources from retrieval without deleting their audit metadata', async () => {
    const { service, documents } = createHarness();
    const created = await service.createDraft(draft, 'admin-1');
    await service.approve(created.id, 'admin-1');
    await service.revoke(created.id, 'admin-2');
    const originalRevokedAt = documents[0].revokedAt;
    await service.revoke(created.id, 'admin-3');

    expect(documents[0]).toMatchObject({ status: 'REVOKED', revokedById: 'admin-2' });
    expect(documents[0].revokedAt).toBe(originalRevokedAt);
    expect(documents[0].revokedAt).toBeInstanceOf(Date);
    await expect(service.search({
      specialistId: 'general',
      language: 'en',
      role: 'STUDENT',
      query: 'career planning',
    })).resolves.toEqual([]);
  });

  it('requires the previous source version to be revoked before approving a newer version', async () => {
    const { service, documents } = createHarness();
    const first = await service.createDraft(draft, 'admin-1');
    await service.approve(first.id, 'admin-1');
    const second = await service.createDraft({ ...draft, version: 2, sourceVersion: '2026.2' }, 'admin-1');

    await expect(service.approve(second.id, 'admin-2'))
      .rejects.toThrow('EXPERT_KNOWLEDGE_PREVIOUS_VERSION_ACTIVE');
    await service.revoke(first.id, 'admin-2');
    await service.approve(second.id, 'admin-2');

    expect(documents.find((item) => item.id === first.id)?.status).toBe('REVOKED');
    expect(documents.find((item) => item.id === second.id)).toMatchObject({
      status: 'ACTIVE',
      approvedById: 'admin-2',
    });
  });

  it('retrieves Chinese knowledge using CJK bigram tokenization', async () => {
    const { service } = createHarness();
    const chineseDraft = {
      ...draft,
      sourceKey: 'career-guide-zh',
      title: '职业规划指南',
      sourceTitle: 'Tookepa Editorial Team',
      language: 'zh' as const,
      content: '职业规划需要了解个人兴趣与优势。比较不同职业方向，并根据可靠信息持续调整成长计划。',
    };
    const created = await service.createDraft(chineseDraft, 'admin-1');
    await service.approve(created.id, 'admin-1');

    const results = await service.search({
      specialistId: 'career',
      language: 'zh',
      role: 'STUDENT',
      query: '职业',
    });
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].content).toContain('职业规划');
  });

  it('does not expose retrieval when the feature flag is disabled', async () => {
    const { service, encryption } = createHarness();
    vi.stubEnv('EXPERT_KNOWLEDGE_ENABLED', 'false');
    await expect(service.search({
      specialistId: 'general',
      language: 'en',
      role: 'STUDENT',
      query: 'career planning',
    })).resolves.toEqual([]);
    expect(encryption.decrypt).not.toHaveBeenCalled();
  });
});
