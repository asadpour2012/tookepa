import {
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RIASEC_SCORING_ALGORITHM_VERSION } from '../scoring/scoring.service.js';
import { DeterministicReportProvider } from './llm/deterministic-report.provider.js';
import type { LlmProvider, LlmReportInput } from './llm/llm.provider.js';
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
  const reportUpdate = vi.fn();
  const reportWhere = vi.fn(() => ({ first: reportFirst, orderBy: reportOrderBy, update: reportUpdate }));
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
  const provider = { generate } as unknown as LlmProvider;
  const service = new ReportService(prisma, provider);

  return {
    service, reportFirst, reportLatestFirst, reportOrderBy, assessmentFirst,
    reportWhere, assessmentWhere, reportCreate, reportUpdate, generate,
  };
}

function completedAssessment(overrides: Record<string, unknown> = {}) {
  return {
    id: 'assessment-1',
    userId: 'user-1',
    band: 'BAND_15_18',
    status: 'COMPLETED',
    scores: validScores,
    ...overrides,
  };
}

describe('ReportService ownership, lifecycle and quality contract', () => {
  let harness: ReturnType<typeof createHarness>;

  beforeEach(async () => {
    harness = createHarness();
    harness.reportFirst.mockResolvedValue(null);
    const deterministic = new DeterministicReportProvider();
    harness.generate.mockImplementation((input: LlmReportInput) => deterministic.generate(input));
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

  it('returns an existing owner-scoped report without regenerating content', async () => {
    const existing = {
      id: 'report-existing',
      userId: 'user-1',
      status: 'GENERATED',
      payload: { schemaVersion: 'riasec-report-v1', locale: 'fa' },
    };
    harness.reportFirst.mockResolvedValue(existing);

    await expect(harness.service.generate('assessment-1', 'user-1', 'fa')).resolves.toBe(existing);

    expect(harness.assessmentFirst).not.toHaveBeenCalled();
    expect(harness.generate).not.toHaveBeenCalled();
    expect(harness.reportCreate).not.toHaveBeenCalled();
    expect(harness.reportUpdate).not.toHaveBeenCalled();
  });

  it('refreshes the same report when the requested locale changes', async () => {
    const existing = {
      id: 'report-existing',
      userId: 'user-1',
      status: 'PAID',
      payload: { schemaVersion: 'riasec-report-v1', locale: 'fa' },
    };
    const updated = { id: 'report-existing', userId: 'user-1', payload: { locale: 'en' } };
    harness.reportFirst.mockResolvedValueOnce(existing).mockResolvedValueOnce(updated);
    harness.assessmentFirst.mockResolvedValue(completedAssessment());
    harness.reportUpdate.mockResolvedValue(undefined);

    await expect(harness.service.generate('assessment-1', 'user-1', 'en')).resolves.toBe(updated);

    expect(harness.reportUpdate).toHaveBeenCalledWith(expect.objectContaining({
      algorithmVersion: RIASEC_SCORING_ALGORITHM_VERSION,
      modelVersion: 'deterministic-report-v1',
      status: 'PAID',
      payload: expect.objectContaining({ locale: 'en', schemaVersion: 'riasec-report-v1' }),
    }));
    expect(harness.reportCreate).not.toHaveBeenCalled();
  });

  it('rebuilds failed or legacy report payloads instead of returning them as cached', async () => {
    const existing = {
      id: 'report-legacy',
      userId: 'user-1',
      status: 'FAILED',
      payload: { schemaVersion: 'riasec-report-v0', locale: 'fa' },
    };
    const updated = {
      id: 'report-legacy',
      userId: 'user-1',
      status: 'GENERATED',
      payload: { schemaVersion: 'riasec-report-v1', locale: 'fa' },
    };
    harness.reportFirst.mockResolvedValueOnce(existing).mockResolvedValueOnce(updated);
    harness.assessmentFirst.mockResolvedValue(completedAssessment());
    harness.reportUpdate.mockResolvedValue(undefined);

    await expect(harness.service.generate('assessment-1', 'user-1', 'fa')).resolves.toBe(updated);

    expect(harness.generate).toHaveBeenCalledOnce();
    expect(harness.reportUpdate).toHaveBeenCalledWith(expect.objectContaining({
      status: 'GENERATED',
      payload: expect.objectContaining({ schemaVersion: 'riasec-report-v1', locale: 'fa' }),
    }));
  });

  it('does not generate a report for an assessment that is not completed', async () => {
    harness.assessmentFirst.mockResolvedValue(completedAssessment({ status: 'IN_PROGRESS', scores: [] }));

    await expect(harness.service.generate('assessment-1', 'user-1')).rejects
      .toBeInstanceOf(ConflictException);

    expect(harness.generate).not.toHaveBeenCalled();
    expect(harness.reportCreate).not.toHaveBeenCalled();
  });

  it('sends canonical ranking, Holland code, locale and validated scores to the provider', async () => {
    harness.assessmentFirst.mockResolvedValue(completedAssessment());

    await harness.service.generate('assessment-1', 'user-1', 'en');

    expect(harness.generate).toHaveBeenCalledWith({
      scores: { R: 4.2, I: 3.8, A: 3.1, S: 4.5, E: 2.9, C: 3.6 },
      ranking: [
        { dimension: 'S', score: 4.5, rank: 1 },
        { dimension: 'R', score: 4.2, rank: 2 },
        { dimension: 'I', score: 3.8, rank: 3 },
        { dimension: 'C', score: 3.6, rank: 4 },
        { dimension: 'A', score: 3.1, rank: 5 },
        { dimension: 'E', score: 2.9, rank: 6 },
      ],
      hollandCode: 'SRI',
      algorithmVersion: RIASEC_SCORING_ALGORITHM_VERSION,
      scoreScale: { minimum: 1, maximum: 5, aggregation: 'mean' },
      ageBand: '15-18',
      locale: 'en',
    });
    expect(harness.reportCreate).toHaveBeenCalledWith(expect.objectContaining({
      assessmentId: 'assessment-1',
      userId: 'user-1',
      algorithmVersion: RIASEC_SCORING_ALGORITHM_VERSION,
      toneProfileId: 'supportive-educational-v1',
      modelVersion: 'deterministic-report-v1',
      status: 'GENERATED',
      payload: expect.objectContaining({
        schemaVersion: 'riasec-report-v1',
        locale: 'en',
        hollandCode: 'SRI',
        ranking: expect.any(Array),
        sections: expect.any(Array),
        scoreScale: { minimum: 1, maximum: 5, aggregation: 'mean' },
        scoringAlgorithmVersion: RIASEC_SCORING_ALGORITHM_VERSION,
      }),
    }));
  });

  it('rejects score rows from an unknown or mixed algorithm version', async () => {
    harness.assessmentFirst.mockResolvedValue(completedAssessment({
      scores: validScores.map((score, index) =>
        index === 0 ? { ...score, algorithmVersion: 'unknown-v2' } : score),
    }));

    await expect(harness.service.generate('assessment-1', 'user-1')).rejects
      .toBeInstanceOf(ConflictException);
    expect(harness.generate).not.toHaveBeenCalled();
    expect(harness.reportCreate).not.toHaveBeenCalled();
  });

  it('rejects scores outside the raw 1-to-5 scale', async () => {
    harness.assessmentFirst.mockResolvedValue(completedAssessment({
      scores: validScores.map((score, index) => index === 0 ? { ...score, value: 70 } : score),
    }));

    await expect(harness.service.generate('assessment-1', 'user-1')).rejects
      .toBeInstanceOf(ConflictException);
    expect(harness.generate).not.toHaveBeenCalled();
    expect(harness.reportCreate).not.toHaveBeenCalled();
  });

  it('rejects incomplete or duplicate score dimensions', async () => {
    harness.assessmentFirst.mockResolvedValue(completedAssessment({
      scores: [...validScores.slice(0, 5), { ...validScores[0], value: 4.1 }],
    }));

    await expect(harness.service.generate('assessment-1', 'user-1')).rejects
      .toBeInstanceOf(ConflictException);
    expect(harness.generate).not.toHaveBeenCalled();
  });

  it('rejects unsupported assessment age bands', async () => {
    harness.assessmentFirst.mockResolvedValue(completedAssessment({ band: 'UNKNOWN' }));

    await expect(harness.service.generate('assessment-1', 'user-1')).rejects
      .toBeInstanceOf(ConflictException);
    expect(harness.generate).not.toHaveBeenCalled();
  });

  it('does not persist malformed provider output', async () => {
    harness.assessmentFirst.mockResolvedValue(completedAssessment());
    harness.generate.mockResolvedValue({ text: 'bad', model: 'bad', tokensUsed: 0, sections: [] });

    await expect(harness.service.generate('assessment-1', 'user-1')).rejects
      .toBeInstanceOf(InternalServerErrorException);
    expect(harness.reportCreate).not.toHaveBeenCalled();
  });

  it('returns the concurrent owner-scoped report when another request wins the unique insert', async () => {
    const concurrent = { id: 'report-created-by-parallel-request', userId: 'user-1' };
    harness.reportFirst.mockResolvedValueOnce(null).mockResolvedValueOnce(concurrent);
    harness.assessmentFirst.mockResolvedValue(completedAssessment());
    harness.reportCreate.mockRejectedValue(new Error('unique constraint'));

    await expect(harness.service.generate('assessment-1', 'user-1')).resolves.toBe(concurrent);
    expect(harness.reportWhere).toHaveBeenNthCalledWith(2, {
      assessmentId: 'assessment-1',
      userId: 'user-1',
    });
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

    await expect(harness.service.findOne('report-1', 'user-2')).rejects
      .toBeInstanceOf(NotFoundException);

    expect(harness.reportWhere).toHaveBeenCalledWith({ id: 'report-1', userId: 'user-2' });
  });
});
