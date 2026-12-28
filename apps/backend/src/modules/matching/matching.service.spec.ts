import { ConflictException } from '@nestjs/common';
import { MatchingService } from './matching.service.js';
import type { AssessmentService } from '../assessment/assessment.service.js';
import type { PrismaService } from '../../prisma/prisma.service.js';

const completeScores = [
  { dimension: 'R', value: 4 },
  { dimension: 'I', value: 5 },
  { dimension: 'A', value: 3 },
  { dimension: 'S', value: 2 },
  { dimension: 'E', value: 2 },
  { dimension: 'C', value: 3 },
];

const jobCatalog = [
  {
    id: 'job-ria',
    titleFa: 'طراح محصول',
    titleEn: 'Product Designer',
    cluster: 'Design',
    description: 'Designs useful digital products.',
    riasecCode: 'RIA',
    keySkills: ['research', 'design'],
    entryPath: 'Portfolio and relevant training',
    salaryRange: {},
    demandStatus: 'UNKNOWN',
    tools: ['Figma'],
    restrictions: null,
  },
  {
    id: 'job-sce',
    titleFa: 'هماهنگ‌کننده خدمات',
    titleEn: 'Service Coordinator',
    cluster: 'Services',
    description: 'Coordinates service delivery.',
    riasecCode: 'SCE',
    keySkills: ['organization'],
    entryPath: 'Relevant experience',
    salaryRange: {},
    demandStatus: 'UNKNOWN',
    tools: [],
    restrictions: null,
  },
];

describe('MatchingService', () => {
  let get: ReturnType<typeof vi.fn>;
  let all: ReturnType<typeof vi.fn>;
  let where: ReturnType<typeof vi.fn>;
  let service: MatchingService;

  beforeEach(() => {
    get = vi.fn(async () => ({ id: 'assessment-1', status: 'COMPLETED', scores: completeScores }));
    all = vi.fn(async () => jobCatalog);
    where = vi.fn(() => ({ all }));
    const assessments = { get } as unknown as AssessmentService;
    const prisma = {
      orm: { public: { Job: { where } } },
    } as unknown as PrismaService;
    service = new MatchingService(assessments, prisma);
  });

  it('ranks jobs using the mean of the RIASEC dimensions in each job code', async () => {
    const result = await service.findJobs('assessment-1', 'user-1');

    expect(get).toHaveBeenCalledWith('assessment-1', 'user-1');
    expect(where).toHaveBeenCalledWith({});
    expect(all).toHaveBeenCalled();
    expect(result.catalogStatus).toBe('READY');
    expect(result.jobs[0]).toMatchObject({
      id: 'job-ria',
      interestScore: 4,
      matchedDimensions: ['R', 'I', 'A'],
    });
    expect(result.jobs[1].interestScore).toBeCloseTo(2.33, 2);
    expect(result.algorithmVersion).toBe('riasec-job-alignment-v1.0.0');
  });

  it('rejects assessments that are not completed', async () => {
    get.mockResolvedValue({ id: 'assessment-1', status: 'IN_PROGRESS', scores: [] });

    await expect(service.findJobs('assessment-1', 'user-1'))
      .rejects.toBeInstanceOf(ConflictException);
    expect(all).not.toHaveBeenCalled();
  });

  it('rejects incomplete or invalid dimension scores', async () => {
    get.mockResolvedValue({
      id: 'assessment-1',
      status: 'COMPLETED',
      scores: completeScores.filter((score) => score.dimension !== 'C'),
    });

    await expect(service.findJobs('assessment-1', 'user-1'))
      .rejects.toBeInstanceOf(ConflictException);
    expect(all).not.toHaveBeenCalled();
  });

  it('reports an empty catalog without fabricating recommendations', async () => {
    all.mockResolvedValue([]);

    const result = await service.findJobs('assessment-1', 'user-1');

    expect(result.catalogStatus).toBe('EMPTY');
    expect(result.totalCatalogJobs).toBe(0);
    expect(result.jobs).toEqual([]);
  });
});
