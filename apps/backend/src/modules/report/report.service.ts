import {
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { LLM_PROVIDER } from './llm/llm.provider.js';
import type { LlmProvider } from './llm/llm.provider.js';

type BandEnum = 'BAND_7_10' | 'BAND_11_14' | 'BAND_15_18';
type AgeBandStr = '7-10' | '11-14' | '15-18';
const BAND_TO_AGE: Record<BandEnum, AgeBandStr> = {
  BAND_7_10: '7-10',
  BAND_11_14: '11-14',
  BAND_15_18: '15-18',
};

const ALGORITHM_VERSION = 'scoring-v1';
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

    const scores: Record<string, number> = {};
    for (const score of assessment.scores ?? []) {
      scores[score.dimension] = score.value;
    }

    const labels: Record<string, string[]> = {};
    for (const [dimension, value] of Object.entries(scores)) {
      labels[dimension] = value >= 70 ? ['HIGH'] : value <= 30 ? ['LOW'] : ['MID'];
    }

    const ageBand = BAND_TO_AGE[assessment.band as BandEnum];
    const output = await this.llm.generate({
      assessmentId,
      scores,
      labels,
      ageBand,
    });

    const created = await this.prisma.orm.public.Report.create({
      assessmentId,
      userId,
      algorithmVersion: ALGORITHM_VERSION,
      toneProfileId: TONE_PROFILE_ID,
      modelVersion: output.model || MODEL_VERSION,
      status: 'GENERATED',
      payload: {
        text: output.text,
        model: output.model,
        tokensUsed: output.tokensUsed,
      },
    });

    this.logger.log(`Generated report ${created.id} for assessment ${assessmentId}`);
    return created;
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
