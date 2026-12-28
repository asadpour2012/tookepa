import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AssessmentService } from './assessment.service.js';
import { ScoringService } from '../scoring/scoring.service.js';

function createHarness(ownerId = 'user-1') {
  const record = {
    id: 'assessment-1',
    userId: ownerId,
    band: 'BAND_15_18',
    status: 'IN_PROGRESS' as const,
    startedAt: new Date('2026-12-28T10:00:00.000Z'),
    responses: [{ itemId: 'r-1', valueNum: 4 }],
    scores: [],
  };

  let lastAssessmentFilter: Record<string, unknown> | undefined;
  const assessmentQuery = {
    include: vi.fn(() => assessmentQuery),
    orderBy: vi.fn(() => assessmentQuery),
    forUpdate: vi.fn(() => assessmentQuery),
    first: vi.fn(async () => (
      lastAssessmentFilter?.id === record.id &&
      lastAssessmentFilter?.userId === record.userId
        ? { ...record, responses: [...record.responses], scores: [...record.scores] }
        : null
    )),
    update: vi.fn(),
  };
  const assessmentWhere = vi.fn((filter: Record<string, unknown>) => {
    lastAssessmentFilter = filter;
    return assessmentQuery;
  });

  const responseUpdate = vi.fn();
  const responseWhere = vi.fn((filter: Record<string, unknown>) => ({
    all: vi.fn(async () => (
      filter.assessmentId === 'assessment-1'
        ? [{ id: 'response-1', itemId: 'r-1', valueNum: 4 }]
        : []
    )),
    first: vi.fn(async () => (
      filter.itemId === 'r-1' ? { id: 'response-1' } : null
    )),
    aggregate: vi.fn(async () => ({ n: 1 })),
    update: responseUpdate,
  }));
  const responseCreate = vi.fn();
  const scoreCreate = vi.fn();
  const scoringCalculate = vi.fn(() => ({
    scores: { R: 1, I: 1, A: 1, S: 1, E: 1, C: 1 },
    algorithmVersion: 'test-v1',
  }));

  const publicClient = {
    Assessment: { where: assessmentWhere },
    Response: { where: responseWhere, create: responseCreate },
    Score: { create: scoreCreate },
  };
  const prisma = {
    orm: { public: publicClient },
    client: {
      transaction: vi.fn(async (operation: (tx: any) => Promise<unknown>) =>
        operation({ orm: { public: publicClient } }),
      ),
    },
  } as unknown as PrismaService;
  const scoring = { calculate: scoringCalculate } as unknown as ScoringService;
  const service = new AssessmentService(prisma, scoring);

  return {
    service,
    assessmentWhere,
    responseWhere,
    responseUpdate,
    responseCreate,
    scoreCreate,
    scoringCalculate,
    assessmentQuery,
  };
}

describe('AssessmentService ownership boundaries', () => {
  it('scopes an assessment read to both its id and authenticated owner', async () => {
    const harness = createHarness();

    const result = await harness.service.get('assessment-1', 'user-1');

    expect(harness.assessmentWhere).toHaveBeenCalledWith({
      id: 'assessment-1',
      userId: 'user-1',
    });
    expect(result.id).toBe('assessment-1');
    expect(result.userId).toBe('user-1');
  });

  it('returns not found when another account requests the assessment', async () => {
    const harness = createHarness('user-1');

    await expect(
      harness.service.get('assessment-1', 'user-2'),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(harness.assessmentWhere).toHaveBeenCalledWith({
      id: 'assessment-1',
      userId: 'user-2',
    });
  });

  it('does not inspect or write answers for an assessment owned by another account', async () => {
    const harness = createHarness('user-1');

    await expect(
      harness.service.submitAnswer('assessment-1', 'user-2', 'r-1', 5),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(harness.responseWhere).not.toHaveBeenCalled();
    expect(harness.responseCreate).not.toHaveBeenCalled();
  });

  it('scopes an existing answer update to its parent assessment', async () => {
    const harness = createHarness();

    await harness.service.submitAnswer('assessment-1', 'user-1', 'r-1', 5);

    expect(harness.responseWhere).toHaveBeenCalledWith({
      assessmentId: 'assessment-1',
      itemId: 'r-1',
    });
    expect(harness.responseWhere).toHaveBeenCalledWith({
      id: 'response-1',
      assessmentId: 'assessment-1',
    });
    expect(harness.responseUpdate).toHaveBeenCalledWith({ valueNum: 5 });
  });

});
