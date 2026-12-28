import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ScoringService } from '../scoring/scoring.service.js';
import { AssessmentService } from './assessment.service.js';
import { RIASEC_ITEMS } from './riasec-items.js';

function createHarness(existing: { id: string } | null = null) {
  const query = {
    orderBy: vi.fn(() => query),
    first: vi.fn(async () => existing),
  };
  const where = vi.fn(() => query);
  const create = vi.fn(async () => ({ id: 'assessment-new' }));
  const prisma = {
    orm: { public: { Assessment: { where, create } } },
  } as unknown as PrismaService;
  const scoring = { calculate: vi.fn() } as unknown as ScoringService;
  return { service: new AssessmentService(prisma, scoring), where, create, query };
}


function createAnswerHarness(
  status: 'IN_PROGRESS' | 'COMPLETED',
  initialResponses: any[] = [{ id: 'response-1', itemId: RIASEC_ITEMS[0].id, valueNum: 2 }],
) {
  const record = { id: 'assessment-1', userId: 'user-1', status };
  const responses = [...initialResponses];
  const assessmentQuery = {
    forUpdate: vi.fn(() => assessmentQuery),
    first: vi.fn(async () => record),
  };
  const assessmentWhere = vi.fn(() => assessmentQuery);
  const responseUpdate = vi.fn(async (data: any) => {
    const row = responses.find((item) => item.id === 'response-1');
    if (row) Object.assign(row, data);
    return 1;
  });
  const responseCreate = vi.fn(async (data: any) => {
    responses.push({ id: 'response-new-' + responses.length, ...data });
    return data;
  });
  const responseWhere = vi.fn((filter: any) => ({
    all: vi.fn(async () => responses.filter((row) =>
      filter.assessmentId === 'assessment-1' &&
      (!filter.id || filter.id === row.id)
    )),
    update: responseUpdate,
  }));
  const publicClient = {
    Assessment: { where: assessmentWhere },
    Response: { where: responseWhere, create: responseCreate },
  };
  const prisma = {
    orm: { public: publicClient },
    client: {
      transaction: vi.fn(async (operation: (tx: any) => Promise<unknown>) =>
        operation({ orm: { public: publicClient } }),
      ),
    },
  } as unknown as PrismaService;
  const scoring = { calculate: vi.fn() } as unknown as ScoringService;
  return {
    service: new AssessmentService(prisma, scoring),
    assessmentQuery,
    responseWhere,
    responseUpdate,
    responseCreate,
    responses,
  };
}


function createCompletionHarness(
  initialStatus: 'IN_PROGRESS' | 'COMPLETED' = 'IN_PROGRESS',
  calculatedScores = { R: 3, I: 3, A: 3, S: 3, E: 3, C: 3 },
) {
  const record: any = {
    id: 'assessment-1',
    userId: 'user-1',
    band: 'BAND_15_18',
    status: initialStatus,
    startedAt: new Date('2026-01-01T00:00:00.000Z'),
    responses: RIASEC_ITEMS.map((item) => ({ itemId: item.id, valueNum: 3 })),
    scores: initialStatus === 'COMPLETED'
      ? Object.entries(calculatedScores).map(([dimension, value]) => ({
          dimension, value, algorithmVersion: 'riasec-v1.0.0',
        }))
      : [],
  };
  const scoreRows: any[] = record.scores;
  const assessmentQuery = {
    forUpdate: vi.fn(() => ({
      first: vi.fn(async () => record),
    })),
    update: vi.fn(async (data: any) => {
      Object.assign(record, data);
      return record;
    }),
  };
  const assessmentWhere = vi.fn(() => assessmentQuery);
  const responseWhere = vi.fn(() => ({
    all: vi.fn(async () => record.responses),
  }));
  const scoreQuery = { all: vi.fn(async () => scoreRows) };
  const scoreWhere = vi.fn(() => scoreQuery);
  const scoreCreate = vi.fn(async (data: any) => {
    scoreRows.push(data);
    return data;
  });
  const publicClient = {
    Assessment: { where: assessmentWhere },
    Response: { where: responseWhere },
    Score: { where: scoreWhere, create: scoreCreate },
  };
  const prisma = {
    orm: { public: publicClient },
    client: {
      transaction: vi.fn(async (operation: (tx: any) => Promise<unknown>) =>
        operation({ orm: { public: publicClient } }),
      ),
    },
  } as unknown as PrismaService;
  const scoring = {
    calculate: vi.fn(() => ({
      scores: calculatedScores,
      topDimension: 'R',
      algorithmVersion: 'riasec-v1.0.0',
    })),
  } as unknown as ScoringService;
  return { service: new AssessmentService(prisma, scoring), record, assessmentQuery, scoreWhere, scoreCreate, scoring };
}

describe('AssessmentService lifecycle', () => {
  it('creates a new assessment when the user has no matching in-progress assessment', async () => {
    const harness = createHarness();

    const result = await harness.service.start('user-1', 'BAND_15_18');

    expect(harness.where).toHaveBeenCalledWith({
      userId: 'user-1',
      band: 'BAND_15_18',
      formId: 'riasec-form-1',
      status: 'IN_PROGRESS',
    });
    expect(harness.create).toHaveBeenCalledWith({
      userId: 'user-1',
      band: 'BAND_15_18',
      formId: 'riasec-form-1',
      status: 'IN_PROGRESS',
    });
    expect(result.id).toBe('assessment-new');
    expect(result.items).toHaveLength(60);
  });

  it('resumes the latest matching in-progress assessment by default', async () => {
    const harness = createHarness({ id: 'assessment-existing' });

    const result = await harness.service.start('user-1', 'BAND_15_18');

    expect(result.id).toBe('assessment-existing');
    expect(result.items).toHaveLength(60);
    expect(harness.create).not.toHaveBeenCalled();
    expect(harness.query.orderBy).toHaveBeenCalledOnce();
  });

  it('creates a separate assessment when the user explicitly requests a new attempt', async () => {
    const harness = createHarness({ id: 'assessment-existing' });

    const result = await harness.service.start('user-1', 'BAND_15_18', true);

    expect(result.id).toBe('assessment-new');
    expect(harness.create).toHaveBeenCalledOnce();
    expect(harness.query.orderBy).not.toHaveBeenCalled();
  });

  it('maps the supported age-band values without falling back to another band', async () => {
    const harness = createHarness();

    await harness.service.start('user-1', 'BAND_7_10');

    expect(harness.where).toHaveBeenCalledWith({
      userId: 'user-1',
      band: 'BAND_7_10',
      formId: 'riasec-form-1',
      status: 'IN_PROGRESS',
    });
    expect(harness.create).toHaveBeenCalledWith({
      userId: 'user-1',
      band: 'BAND_7_10',
      formId: 'riasec-form-1',
      status: 'IN_PROGRESS',
    });
  });

  it('updates the same response row for repeated submissions and counts distinct questions', async () => {
    const harness = createAnswerHarness('IN_PROGRESS');

    for (let index = 0; index < 151; index += 1) {
      const result = await harness.service.submitAnswer(
        'assessment-1', 'user-1', RIASEC_ITEMS[0].id, (index % 5) + 1,
      );
      expect(result.answered).toBe(1);
      expect(result.total).toBe(60);
    }

    expect(harness.responseCreate).not.toHaveBeenCalled();
    expect(harness.responseUpdate).toHaveBeenCalledTimes(151);
    expect(harness.responses).toHaveLength(1);
  });

  it('creates one row for a newly answered question and reports unique answered count', async () => {
    const harness = createAnswerHarness('IN_PROGRESS', []);

    const result = await harness.service.submitAnswer(
      'assessment-1', 'user-1', RIASEC_ITEMS[0].id, 4,
    );

    expect(harness.responseCreate).toHaveBeenCalledOnce();
    expect(result.answered).toBe(1);
  });

  it('rejects pre-existing duplicate rows for the same question', async () => {
    const duplicateRows = [
      { id: 'response-1', itemId: RIASEC_ITEMS[0].id, valueNum: 2 },
      { id: 'response-2', itemId: RIASEC_ITEMS[0].id, valueNum: 4 },
    ];
    const harness = createAnswerHarness('IN_PROGRESS', duplicateRows);

    await expect(
      harness.service.submitAnswer('assessment-1', 'user-1', RIASEC_ITEMS[0].id, 5),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(harness.responseCreate).not.toHaveBeenCalled();
    expect(harness.responseUpdate).not.toHaveBeenCalled();
  });

  it('rejects pre-existing answers for unsupported question IDs', async () => {
    const harness = createAnswerHarness('IN_PROGRESS', [
      { id: 'response-corrupt', itemId: 'unknown-question', valueNum: 3 },
    ]);

    await expect(
      harness.service.submitAnswer('assessment-1', 'user-1', RIASEC_ITEMS[0].id, 4),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(harness.responseCreate).not.toHaveBeenCalled();
    expect(harness.responseUpdate).not.toHaveBeenCalled();
  });

  it('rejects values outside the supported 1-to-5 integer scale before database writes', async () => {
    const harness = createAnswerHarness('IN_PROGRESS');

    await expect(
      harness.service.submitAnswer('assessment-1', 'user-1', RIASEC_ITEMS[0].id, 6),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(harness.assessmentQuery.forUpdate).not.toHaveBeenCalled();
    expect(harness.responseWhere).not.toHaveBeenCalled();
    expect(harness.responseCreate).not.toHaveBeenCalled();
  });

  it('rejects answer changes after completion while holding the assessment row lock', async () => {
    const harness = createAnswerHarness('COMPLETED');

    await expect(
      harness.service.submitAnswer('assessment-1', 'user-1', RIASEC_ITEMS[0].id, 5),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(harness.assessmentQuery.forUpdate).toHaveBeenCalledOnce();
    expect(harness.responseWhere).not.toHaveBeenCalled();
    expect(harness.responseUpdate).not.toHaveBeenCalled();
    expect(harness.responseCreate).not.toHaveBeenCalled();
  });


  it('creates exactly six dimension scores and completes only after all answers are valid', async () => {
    const harness = createCompletionHarness();

    const result = await harness.service.complete('assessment-1', 'user-1');

    expect(harness.assessmentQuery.forUpdate).toHaveBeenCalledOnce();
    expect(harness.scoring.calculate).toHaveBeenCalledWith(
      RIASEC_ITEMS.map((item) => ({ itemId: item.id, valueNum: 3 })),
    );
    expect(harness.scoreCreate).toHaveBeenCalledTimes(6);
    expect(harness.scoreCreate.mock.calls.map(([score]) => score.dimension).sort())
      .toEqual(['A', 'C', 'E', 'I', 'R', 'S']);
    expect(result.status).toBe('COMPLETED');
    expect(result.scores).toHaveLength(6);
  });

  it('returns an already completed assessment without recalculating or duplicating scores', async () => {
    const harness = createCompletionHarness('COMPLETED');

    const result = await harness.service.complete('assessment-1', 'user-1');

    expect(result.status).toBe('COMPLETED');
    expect(result.scores).toHaveLength(6);
    expect(harness.scoreWhere).toHaveBeenCalledOnce();
    expect(harness.scoring.calculate).not.toHaveBeenCalled();
    expect(harness.scoreCreate).not.toHaveBeenCalled();
    expect(harness.scoreWhere).toHaveBeenCalledOnce();
  });

  it('does not persist partial scores when the scoring result is invalid', async () => {
    const harness = createCompletionHarness('IN_PROGRESS', {
      R: 3, I: 3, A: 3, S: 3, E: 3, C: 0,
    });

    await expect(
      harness.service.complete('assessment-1', 'user-1'),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(harness.scoreCreate).not.toHaveBeenCalled();
    expect(harness.record.status).toBe('IN_PROGRESS');
  });

});
