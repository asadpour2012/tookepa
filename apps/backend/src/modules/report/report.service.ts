import {
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  RIASEC_SCORING_ALGORITHM_VERSION,
} from '../scoring/scoring.service.js';
import { LLM_PROVIDER } from './llm/llm.provider.js';
import type { LlmProvider } from './llm/llm.provider.js';

type BandEnum = 'BAND_7_10' | 'BAND_11_14' | 'BAND_15_18';
type AgeBandStr = '7-10' | '11-14' | '15-18';
const BAND_TO_AGE: Record<BandEnum, AgeBandStr> = {
  BAND_7_10: '7-10',
  BAND_11_14: '11-14',
  BAND_15_18: '15-18',
};

const DIMENSIONS = ['R', 'I', 'A', 'S', 'E', 'C'] as const;
const SCORE_SCALE = {
  minimum: 1,
  maximum: 5,
  aggregation: 'mean',
} as const;
const TONE_PROFILE_ID = 'default-fa-v1';
const MODEL_VERSION = 'mock-v1';

@Injectable()
export class ReportService {
  private readonly logger = new Logger(ReportService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(LLM_PROVIDER) private readonly llm: LlmProvider,
  ) {}

  async generate(assessmentId: string, userId: string) {
    // Cache lookup is owner-scoped; never return another user's report.
    const existing = await this.prisma.orm.public.Report
      .where({ assessmentId, userId })
      .first();
    if (existing) {
      this.logger.log(`Cache hit for assessmentId=${assessmentId}`);
      return existing;
    }

    const assessment = await this.prisma.orm.public.Assessment
      .where({ id: assessmentId, userId })
      .include('scores')
      .first();

    // Deliberately conceal whether an assessment owned by someone else exists.
    if (!assessment) {
      throw new NotFoundException('Assessment not found');
    }
    if (assessment.status !== 'COMPLETED') {
      throw new ConflictException('Assessment must be completed before report generation');
    }

    const scoreRows = assessment.scores ?? [];
    const dimensions = new Set(scoreRows.map((score: { dimension: string }) => score.dimension));
    const algorithmVersions = new Set(
      scoreRows.map((score: { algorithmVersion: string }) => score.algorithmVersion),
    );

    if (
      scoreRows.length !== DIMENSIONS.length ||
      dimensions.size !== DIMENSIONS.length ||
      DIMENSIONS.some((dimension) => !dimensions.has(dimension)) ||
      algorithmVersions.size !== 1 ||
      !algorithmVersions.has(RIASEC_SCORING_ALGORITHM_VERSION)
    ) {
      throw new ConflictException(
        'Assessment scores are incomplete or use an unsupported scoring version',
      );
    }

    const scores: Record<string, number> = {};
    for (const score of scoreRows) {
      if (
        typeof score.value !== 'number' ||
        !Number.isFinite(score.value) ||
        score.value < SCORE_SCALE.minimum ||
        score.value > SCORE_SCALE.maximum
      ) {
        throw new ConflictException('Assessment score is outside the supported 1-to-5 scale');
      }
      scores[score.dimension] = score.value;
    }

    const ageBand = BAND_TO_AGE[assessment.band as BandEnum];
    const output = await this.llm.generate({
      assessmentId,
      scores,
      algorithmVersion: RIASEC_SCORING_ALGORITHM_VERSION,
      scoreScale: SCORE_SCALE,
      ageBand,
    });

    const created = await this.prisma.orm.public.Report.create({
      assessmentId,
      userId,
      algorithmVersion: RIASEC_SCORING_ALGORITHM_VERSION,
      toneProfileId: TONE_PROFILE_ID,
      modelVersion: output.model || MODEL_VERSION,
      status: 'GENERATED',
      payload: {
        text: output.text,
        model: output.model,
        tokensUsed: output.tokensUsed,
        scores,
        scoreScale: SCORE_SCALE,
        scoringAlgorithmVersion: RIASEC_SCORING_ALGORITHM_VERSION,
      },
    });

    this.logger.log(`Generated report ${created.id} for assessment ${assessmentId}`);
    return created;
  }

  async findLatestForUser(userId: string) {
    const report = await this.prisma.orm.public.Report
      .where({ userId })
      .orderBy((report) => report.createdAt.desc())
      .first();
    return report ?? null;
  }

  async findOne(id: string, userId: string) {
    const report = await this.prisma.orm.public.Report
      .where({ id, userId })
      .first();
    if (!report) {
      throw new NotFoundException('Report not found');
    }
    return report;
  }
}
