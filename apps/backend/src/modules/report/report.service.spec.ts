import { ConflictException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { LlmProvider } from './llm/llm.provider.js';
import { ReportService } from './report.service.js';

function createHarness() {
  const reportFirst = vi.fn();
  const assessmentFirst = vi.fn();
  const reportCreate = vi.fn();
  const reportWhere = vi.fn(() => ({ first: reportFirst }));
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
    assessmentFirst,
    reportWhere,
    assessmentWhere,
    reportCreate,
    generate,
  };
}

describe('ReportService ownership and lifecycle', () => {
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

  it('creates a report with the authenticated owner id for a completed assessment', async () => {
    harness.assessmentFirst.mockResolvedValue({
      id: 'assessment-1',
      userId: 'user-1',
      band: 'BAND_15_18',
      status: 'COMPLETED',
      scores: [{ dimension: 'R', value: 4.2 }],
    });

    await harness.service.generate('assessment-1', 'user-1');

    expect(harness.reportCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        assessmentId: 'assessment-1',
        userId: 'user-1',
        status: 'GENERATED',
      }),
    );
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
