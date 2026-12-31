import { ConflictException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RIASEC_ITEMS } from './riasec-items.js';
import { AssessmentService } from './assessment.service.js';
import { ScoringService } from '../scoring/scoring.service.js';

function createHarness() {
  const record: any = {
    id: 'assessment-1',
    userId: 'user-1',
    band: 'BAND_15_18',
    status: 'IN_PROGRESS',
    startedAt: new Date('2026-12-28T10:00:00.000Z'),
    responses: RIASEC_ITEMS.map((item) => ({ itemId: item.id, valueNum: 4 })),
    scores: [],
  };
  const scores: any[] = [];
  const assessmentWhere = vi.fn((filter: Record<string, unknown>) => {
    const query: any = {
      forUpdate: () => ({
        first: vi.fn(async () => (
          filter.id === record.id && filter.userId === record.userId
            ? { ...record }
            : null
        )),
      }),
      update: vi.fn(async (data: Record<string, unknown>) => {
        Object.assign(record, data);
        return 1;
      }),
    };
    return query;
  });
  const scoreCreate = vi.fn(async (data: any) => {
    scores.push(data);
    return data;
  });
  const database = {
    Assessment: { where: assessmentWhere },
    Response: {
      where: vi.fn(() => ({ all: async () => [...record.responses] })),
    },
    Score: {
      where: vi.fn(() => ({ all: async () => [...scores] })),
      create: scoreCreate,
    },
  };
  const transaction = vi.fn(async (operation: (tx: any) => Promise<unknown>) =>
    operation({ orm: { public: database } }),
  );
  const prisma = { client: { transaction } } as unknown as PrismaService;
  const service = new AssessmentService(prisma, new ScoringService());
  return { service, record, scores, scoreCreate, transaction };
}

describe('AssessmentService completion lifecycle', () => {
  let harness: ReturnType<typeof createHarness>;

  beforeEach(() => {
    harness = createHarness();
  });

  it('creates exactly six scores and completes within one transaction', async () => {
    const result = await harness.service.complete('assessment-1', 'user-1');

    expect(harness.transaction).toHaveBeenCalledOnce();
    expect(harness.scoreCreate).toHaveBeenCalledTimes(6);
    expect(harness.scores).toHaveLength(6);
    expect(new Set(harness.scores.map((score) => score.dimension)).size).toBe(6);
    expect(result.status).toBe('COMPLETED');
    expect(result.scores).toHaveLength(6);
  });

  it('is idempotent when the same completed assessment is submitted again', async () => {
    await harness.service.complete('assessment-1', 'user-1');
    const firstCount = harness.scoreCreate.mock.calls.length;

    await harness.service.complete('assessment-1', 'user-1');

    expect(harness.scoreCreate).toHaveBeenCalledTimes(firstCount);
    expect(harness.scores).toHaveLength(6);
  });

  it('rejects incomplete answers without creating any scores', async () => {
    harness.record.responses.pop();

    await expect(
      harness.service.complete('assessment-1', 'user-1'),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(harness.scoreCreate).not.toHaveBeenCalled();
    expect(harness.record.status).toBe('IN_PROGRESS');
  });

  it('conceals an assessment that belongs to another user', async () => {
    await expect(
      harness.service.complete('assessment-1', 'user-2'),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(harness.scoreCreate).not.toHaveBeenCalled();
  });
});
