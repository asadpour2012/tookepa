import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ScoringService } from '../scoring/scoring.service.js';
import { AssessmentService } from './assessment.service.js';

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


function createAnswerHarness(status: 'IN_PROGRESS' | 'COMPLETED') {
  const record = { id: 'assessment-1', userId: 'user-1', status };
  const assessmentQuery = {
    forUpdate: vi.fn(() => assessmentQuery),
    first: vi.fn(async () => record),
  };
  const assessmentWhere = vi.fn(() => assessmentQuery);
  const responseUpdate = vi.fn();
  const responseCreate = vi.fn();
  const responseQuery = {
    first: vi.fn(async () => ({ id: 'response-1' })),
    update: responseUpdate,
    aggregate: vi.fn(async () => ({ n: 1 })),
  };
  const responseWhere = vi.fn(() => responseQuery);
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
  };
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

  it('resumes the latest matching in-progress assessment instead of creating a duplicate', async () => {
    const harness = createHarness({ id: 'assessment-existing' });

    const result = await harness.service.start('user-1', 'BAND_15_18');

    expect(result.id).toBe('assessment-existing');
    expect(result.items).toHaveLength(60);
    expect(harness.create).not.toHaveBeenCalled();
    expect(harness.query.orderBy).toHaveBeenCalledOnce();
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

  it('rejects values outside the supported 1-to-5 integer scale before database writes', async () => {
    const harness = createAnswerHarness('IN_PROGRESS');

    await expect(
      harness.service.submitAnswer('assessment-1', 'user-1', 'r-1', 6),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(harness.assessmentQuery.forUpdate).not.toHaveBeenCalled();
    expect(harness.responseWhere).not.toHaveBeenCalled();
    expect(harness.responseCreate).not.toHaveBeenCalled();
  });

  it('rejects answer changes after completion while holding the assessment row lock', async () => {
    const harness = createAnswerHarness('COMPLETED');

    await expect(
      harness.service.submitAnswer('assessment-1', 'user-1', 'r-1', 5),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(harness.assessmentQuery.forUpdate).toHaveBeenCalledOnce();
    expect(harness.responseWhere).not.toHaveBeenCalled();
    expect(harness.responseUpdate).not.toHaveBeenCalled();
    expect(harness.responseCreate).not.toHaveBeenCalled();
  });

});
