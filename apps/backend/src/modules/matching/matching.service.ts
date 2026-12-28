import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AssessmentService } from '../assessment/assessment.service.js';

const DIMENSIONS = ['R', 'I', 'A', 'S', 'E', 'C'] as const;
type Dimension = (typeof DIMENSIONS)[number];

const MATCHING_ALGORITHM_VERSION = 'riasec-job-alignment-v1.0.0';
const MAX_RESULTS = 12;

interface AssessmentScore {
  dimension: string;
  value: number;
}

interface JobRecord {
  id: string;
  titleFa: string;
  titleEn: string;
  cluster: string;
  description: string;
  riasecCode: string;
  keySkills: readonly string[];
  entryPath: string;
  salaryRange: unknown;
  demandStatus: string;
  tools: readonly string[];
  restrictions: string | null;
}

@Injectable()
export class MatchingService {
  constructor(
    private readonly assessments: AssessmentService,
    private readonly prisma: PrismaService,
  ) {}

  async findJobs(assessmentId: string, userId: string) {
    const assessment = await this.assessments.get(assessmentId, userId);
    if (assessment.status !== 'COMPLETED') {
      throw new ConflictException('Assessment must be completed before job matching');
    }

    const scoreRows = (assessment.scores ?? []) as AssessmentScore[];
    const scores = {} as Record<Dimension, number>;

    for (const dimension of DIMENSIONS) {
      const matching = scoreRows.filter((score) => score.dimension === dimension);
      if (
        matching.length !== 1 ||
        typeof matching[0].value !== 'number' ||
        !Number.isFinite(matching[0].value) ||
        matching[0].value < 1 ||
        matching[0].value > 5
      ) {
        throw new ConflictException('Assessment scores are incomplete or invalid');
      }
      scores[dimension] = matching[0].value;
    }

    if (scoreRows.length !== DIMENSIONS.length) {
      throw new ConflictException('Assessment scores are incomplete or invalid');
    }

    const catalog = await this.prisma.orm.public.Job.where({}).all() as JobRecord[];
    const jobs = catalog
      .map((job) => this.scoreJob(job, scores))
      .filter((job): job is NonNullable<typeof job> => job !== null)
      .sort((a, b) => b.interestScore - a.interestScore || a.titleFa.localeCompare(b.titleFa))
      .slice(0, MAX_RESULTS);

    return {
      assessmentId,
      algorithmVersion: MATCHING_ALGORITHM_VERSION,
      scoreScale: { minimum: 1, maximum: 5, aggregation: 'mean' as const },
      catalogStatus: catalog.length === 0 ? 'EMPTY' : 'READY',
      totalCatalogJobs: catalog.length,
      jobs,
    };
  }

  private scoreJob(
    job: JobRecord,
    scores: Record<Dimension, number>,
  ): {
    id: string;
    titleFa: string;
    titleEn: string;
    cluster: string;
    description: string;
    riasecCode: string;
    matchedDimensions: Dimension[];
    interestScore: number;
    keySkills: string[];
    entryPath: string;
    salaryRange: unknown;
    demandStatus: string;
    tools: string[];
    restrictions: string | null;
  } | null {
    const code = [...new Set(
      String(job.riasecCode ?? '')
        .toUpperCase()
        .replace(/[^RIASEC]/g, '')
        .split(''),
    )] as Dimension[];

    if (code.length === 0 || code.some((dimension) => !DIMENSIONS.includes(dimension))) {
      return null;
    }

    const interestScore =
      Math.round((code.reduce((total, dimension) => total + scores[dimension], 0) / code.length) * 100) / 100;

    return {
      id: job.id,
      titleFa: job.titleFa,
      titleEn: job.titleEn,
      cluster: job.cluster,
      description: job.description,
      riasecCode: code.join(''),
      matchedDimensions: code,
      interestScore,
      keySkills: Array.isArray(job.keySkills) ? [...job.keySkills] : [],
      entryPath: job.entryPath,
      salaryRange: job.salaryRange,
      demandStatus: job.demandStatus,
      tools: Array.isArray(job.tools) ? [...job.tools] : [],
      restrictions: job.restrictions ?? null,
    };
  }
}
