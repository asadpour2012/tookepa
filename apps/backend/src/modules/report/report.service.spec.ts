import { ConflictException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RIASEC_SCORING_ALGORITHM_VERSION } from '../scoring/scoring.service.js';
import type { LlmProvider } from './llm/llm.provider.js';
import { ReportService } from './report.service.js';

const validScores = [
  { dimension: 'R', value: 4.2 },
  { dimension: 'I', value: 3.8 },
  { dimension: 'A', value: 3.1 },
  { dimension: 'S', value: 4.5 },
  { dimension: 'E', value: 2.9 },
  { dimension: 'C', value: 3.6 },
].map((score) => ({ ...score, algorithmVersion: RIASEC_SCORING_ALGORITHM_VERSION }));

function createHarness() {
  const reportFirst = vi.fn();
  const reportLatestFirst = vi.fn();
  const reportOrderBy = vi.fn(() => ({ first: reportLatestFirst }));
  const assessmentFirst = vi.fn();
  const reportCreate = vi.fn();
  const reportWhere = vi.fn(() => ({ first: reportFirst, orderBy: reportOrderBy }));
  const assessmentInclude = vi.fn(() => ({ first: assessmentFirst }));
  const assessmentWhere = vi.fn(() => ({ include: assessmentInclude }));

  const prisma = {
    orm: {
      public: {
        Report: { where: reportWhere, create: reportCreate },
        Assessment: { where: assessmentWhere },
      },
    },
  } as unknown as PrismaService;

  const generate = vi.fn();
  const llm = { generate } as unknown as LlmProvider;
  const service = new ReportService(prisma, llm);

  return {
    service,
    reportFirst,
    reportLatestFirst,
    reportOrderBy,
    assessmentFirst,
    reportWhere,
    assessmentWhere,
    reportCreate,
    generate,
  };
}

describe('ReportService ownership, lifecycle and score contract', () => {
  let harness: ReturnType<typeof createHarness>;

  beforeEach(() => {
    harness = createHarness();
    harness.reportFirst.mockResolvedValue(null);
    harness.generate.mockResolvedValue({
      text: 'report text',
      model: 'test-model',
      tokensUsed: 12,
    });
    harness.reportCreate.mockResolvedValue({ id: 'report-1' });
  });

  it('scopes report generation to the authenticated assessment owner', async () => {
    harness.assessmentFirst.mockResolvedValue(null);

    await expect(
      harness.service.generate('assessment-owned-by-someone-else', 'user-1'),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(harness.reportWhere).toHaveBeenCalledWith({
      assessmentId: 'assessment-owned-by-someone-else',
      userId: 'user-1',
    });
    expect(harness.assessmentWhere).toHaveBeenCalledWith({
      id: 'assessment-owned-by-someone-else',
      userId: 'user-1',
    });
    expect(harness.generate).not.toHaveBeenCalled();
    expect(harness.reportCreate).not.toHaveBeenCalled();
  });

  it('does not generate a report for an assessment that is not completed', async () => {
    harness.assessmentFirst.mockResolvedValue({
      id: 'assessment-1',
      userId: 'user-1',
      band: 'BAND_15_18',
      status: 'IN_PROGRESS',
      scores: [],
    });

    await expect(
      harness.service.generate('assessment-1', 'user-1'),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(harness.generate).not.toHaveBeenCalled();
    expect(harness.reportCreate).not.toHaveBeenCalled();
  });

  it('sends raw 1-to-5 mean scores and their scale to the report provider', async () => {
    harness.assessmentFirst.mockResolvedValue({
      id: 'assessment-1',
      userId: 'user-1',
      band: 'BAND_15_18',
      status: 'COMPLETED',
      scores: validScores,
    });

    await harness.service.generate('assessment-1', 'user-1');

    expect(harness.generate).toHaveBeenCalledWith({
      assessmentId: 'assessment-1',
      scores: { R: 4.2, I: 3.8, A: 3.1, S: 4.5, E: 2.9, C: 3.6 },
      algorithmVersion: RIASEC_SCORING_ALGORITHM_VERSION,
      scoreScale: { minimum: 1, maximum: 5, aggregation: 'mean' },
      ageBand: '15-18',
    });
    expect(harness.reportCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        assessmentId: 'assessment-1',
        userId: 'user-1',
        algorithmVersion: RIASEC_SCORING_ALGORITHM_VERSION,
        status: 'GENERATED',
        payload: expect.objectContaining({
          scores: { R: 4.2, I: 3.8, A: 3.1, S: 4.5, E: 2.9, C: 3.6 },
          scoreScale: { minimum: 1, maximum: 5, aggregation: 'mean' },
          scoringAlgorithmVersion: RIASEC_SCORING_ALGORITHM_VERSION,
        }),
      }),
    );
  });

  it('rejects score rows from an unknown or mixed algorithm version', async () => {
    harness.assessmentFirst.mockResolvedValue({
      id: 'assessment-1',
      userId: 'user-1',
      band: 'BAND_15_18',
      status: 'COMPLETED',
      scores: validScores.map((score, index) =>
        index === 0 ? { ...score, algorithmVersion: 'unknown-v2' } : score,
      ),
    });

    await expect(
      harness.service.generate('assessment-1', 'user-1'),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(harness.generate).not.toHaveBeenCalled();
    expect(harness.reportCreate).not.toHaveBeenCalled();
  });

  it('rejects scores outside the raw 1-to-5 scale', async () => {
    harness.assessmentFirst.mockResolvedValue({
      id: 'assessment-1',
      userId: 'user-1',
      band: 'BAND_15_18',
      status: 'COMPLETED',
      scores: validScores.map((score, index) =>
        index === 0 ? { ...score, value: 70 } : score,
      ),
    });

    await expect(
      harness.service.generate('assessment-1', 'user-1'),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(harness.generate).not.toHaveBeenCalled();
    expect(harness.reportCreate).not.toHaveBeenCalled();
  });

  it('returns only the authenticated user latest report', async () => {
    const latest = { id: 'report-latest', userId: 'user-1' };
    harness.reportLatestFirst.mockResolvedValue(latest);

    await expect(harness.service.findLatestForUser('user-1')).resolves.toBe(latest);

    expect(harness.reportWhere).toHaveBeenCalledWith({ userId: 'user-1' });
    expect(harness.reportOrderBy).toHaveBeenCalledOnce();
    expect(harness.reportLatestFirst).toHaveBeenCalledOnce();
  });

  it('returns a report only when its owner matches the authenticated user', async () => {
    harness.reportFirst.mockResolvedValue(null);

    await expect(
      harness.service.findOne('report-1', 'user-2'),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(harness.reportWhere).toHaveBeenCalledWith({
      id: 'report-1',
      userId: 'user-2',
    });
  });
});
