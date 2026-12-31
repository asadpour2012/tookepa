import { describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ScoringService } from '../scoring/scoring.service.js';
import { AssessmentService } from './assessment.service.js';

describe('AssessmentService history', () => {
  it('returns assessment attempts newest first, scoped to the supplied owner', async () => {
    const records = [
      {
        id: 'newer',
        userId: 'user-1',
        band: 'BAND_15_18',
        status: 'COMPLETED',
        startedAt: new Date('2026-12-29T10:00:00.000Z'),
        responses: [{ itemId: 'riasec-r-1', valueNum: 4 }],
        scores: [{ dimension: 'R', value: 4, algorithmVersion: 'v1' }],
      },
      {
        id: 'older',
        userId: 'user-1',
        band: 'BAND_15_18',
        status: 'IN_PROGRESS',
        startedAt: new Date('2026-12-28T10:00:00.000Z'),
        responses: [],
        scores: [],
      },
    ];
    const query: any = {
      include: vi.fn(() => query),
      orderBy: vi.fn(() => query),
      all: vi.fn(async () => records),
    };
    const where = vi.fn((filter: Record<string, unknown>) => {
      expect(filter).toEqual({ userId: 'user-1' });
      return query;
    });
    const prisma = {
      orm: { public: { Assessment: { where } } },
    } as unknown as PrismaService;
    const service = new AssessmentService(prisma, new ScoringService());

    const history = await service.getHistoryForUser('user-1');

    expect(where).toHaveBeenCalledOnce();
    expect(query.include).toHaveBeenCalledWith('responses');
    expect(query.include).toHaveBeenCalledWith('scores');
    expect(query.orderBy).toHaveBeenCalledOnce();
    expect(history.map((item) => item.id)).toEqual(['newer', 'older']);
    expect(history[0].scores[0]).toEqual({
      dimension: 'R',
      value: 4,
      algorithmVersion: 'v1',
    });
  });
});
