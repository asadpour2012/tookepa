import {
  ConflictException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  RIASEC_SCORING_ALGORITHM_VERSION,
  rankRiasecScores,
  type RiasecScores,
} from '../scoring/scoring.service.js';
import type { RiasecDimension } from '../assessment/riasec-items.js';
import { REPORT_CONTENT_PROVIDER } from './llm/llm.provider.js';
import type { LlmProvider, ReportLocale } from './llm/llm.provider.js';
import { assertValidReportOutput } from './llm/report-output.validator.js';

type BandEnum = 'BAND_7_10' | 'BAND_11_14' | 'BAND_15_18';
type AgeBandStr = '7-10' | '11-14' | '15-18';
const BAND_TO_AGE: Record<BandEnum, AgeBandStr> = {
  BAND_7_10: '7-10',
  BAND_11_14: '11-14',
  BAND_15_18: '15-18',
};

const DIMENSIONS: readonly RiasecDimension[] = ['R', 'I', 'A', 'S', 'E', 'C'];
const SCORE_SCALE = {
  minimum: 1,
  maximum: 5,
  aggregation: 'mean',
} as const;
const REPORT_SCHEMA_VERSION = 'riasec-report-v1';
const TONE_PROFILE_ID = 'supportive-educational-v1';

@Injectable()
export class ReportService {
  private readonly logger = new Logger(ReportService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(REPORT_CONTENT_PROVIDER) private readonly provider: LlmProvider,
  ) {}

  async generate(
    assessmentId: string,
    userId: string,
    locale: ReportLocale = 'fa',
  ) {
    // The unique assessmentId constraint is the final idempotency guard.
    // Always scope both cache reads and assessment reads to the authenticated owner.
    const existing = await this.prisma.orm.public.Report
      .where({ assessmentId, userId })
      .first();
    const existingPayload = existing?.payload as unknown as {
      schemaVersion?: unknown;
      locale?: unknown;
    } | undefined;
    if (
      existing &&
      (existing.status === 'GENERATED' || existing.status === 'PAID') &&
      existingPayload?.schemaVersion === REPORT_SCHEMA_VERSION &&
      existingPayload.locale === locale
    ) {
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

    const scores: RiasecScores = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
    for (const score of scoreRows) {
      if (
        typeof score.value !== 'number' ||
        !Number.isFinite(score.value) ||
        score.value < SCORE_SCALE.minimum ||
        score.value > SCORE_SCALE.maximum
      ) {
        throw new ConflictException('Assessment score is outside the supported 1-to-5 scale');
      }
      scores[score.dimension as RiasecDimension] = score.value;
    }

    const ageBand = BAND_TO_AGE[assessment.band as BandEnum];
    if (!ageBand) {
      throw new ConflictException('Assessment age band is not supported for report generation');
    }

    const ranking = rankRiasecScores(scores);
    const hollandCode = ranking.slice(0, 3).map(({ dimension }) => dimension).join('');
    const output = await this.provider.generate({
      scores: { R: scores.R, I: scores.I, A: scores.A, S: scores.S, E: scores.E, C: scores.C },
      ranking: ranking.map(({ dimension, score, rank }) => ({ dimension, score, rank })),
      hollandCode,
      algorithmVersion: RIASEC_SCORING_ALGORITHM_VERSION,
      scoreScale: SCORE_SCALE,
      ageBand,
      locale,
    });

    try {
      assertValidReportOutput(output);
    } catch {
      this.logger.error('Report content provider failed output validation');
      throw new InternalServerErrorException('Report content failed quality validation');
    }

    const payload = {
      schemaVersion: REPORT_SCHEMA_VERSION,
      locale,
      text: output.text,
      sections: output.sections!.map((section) => ({
        id: section.id,
        title: section.title,
        body: section.body,
        ...(section.bullets ? { bullets: [...section.bullets] } : {}),
      })),
      model: output.model,
      tokensUsed: output.tokensUsed,
      scores: { R: scores.R, I: scores.I, A: scores.A, S: scores.S, E: scores.E, C: scores.C },
      ranking: ranking.map(({ dimension, score, rank }) => ({ dimension, score, rank })),
      hollandCode,
      scoreScale: SCORE_SCALE,
      scoringAlgorithmVersion: RIASEC_SCORING_ALGORITHM_VERSION,
    };

    if (existing) {
      // The schema supports one report per assessment. Reuse its stable ID and
      // refresh the payload when the requested locale or report schema changes.
      await this.prisma.orm.public.Report
        .where({ id: existing.id, userId })
        .update({
          algorithmVersion: RIASEC_SCORING_ALGORITHM_VERSION,
          toneProfileId: TONE_PROFILE_ID,
          modelVersion: output.model,
          status: existing.status === 'PAID' ? 'PAID' : 'GENERATED',
          payload,
        });
      const refreshed = await this.prisma.orm.public.Report
        .where({ id: existing.id, userId })
        .first();
      if (!refreshed) {
        throw new InternalServerErrorException('Updated report could not be reloaded');
      }
      return refreshed;
    }

    try {
      return await this.prisma.orm.public.Report.create({
        assessmentId,
        userId,
        algorithmVersion: RIASEC_SCORING_ALGORITHM_VERSION,
        toneProfileId: TONE_PROFILE_ID,
        modelVersion: output.model,
        status: 'GENERATED',
        payload,
      });
    } catch (error) {
      // Concurrent requests can both pass the initial cache lookup. If the
      // database's unique assessmentId constraint wins for the other request,
      // return that owner's already-created report instead of failing the client.
      try {
        const concurrent = await this.prisma.orm.public.Report
          .where({ assessmentId, userId })
          .first();
        if (concurrent) return concurrent;
      } catch {
        // Preserve the original persistence error if the follow-up read also fails.
      }
      throw error;
    }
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
