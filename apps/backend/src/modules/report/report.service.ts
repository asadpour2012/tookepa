import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { LLM_PROVIDER } from './llm/llm.provider.js';
import type { LlmProvider } from './llm/llm.provider.js';

// P128a-fix2: Prisma 8 delegate access — db.orm.public.<Model> (طبق contract.d.ts)
// PrismaService.orm → db.orm → public schema delegates

/**
 * ReportService — تصمیم ۱۰: تولید یک‌بار + ذخیره دائمی در DB (کش).
 * تصمیم ۲۱: فقط نمرات عددی و برچسب‌ها به LLM — هرگز متن آزاد کودک.
 * L117: PrismaService با onModuleInit.
 * P128a: هم‌راستاسازی با contract.prisma — Score[], band, userId, algorithmVersion.
 */

// نقشه Band enum → ageBand رشته‌ای (تصمیم ۲۱ — فقط برچسب)
type BandEnum = 'BAND_7_10' | 'BAND_11_14' | 'BAND_15_18';
type AgeBandStr = '7-10' | '11-14' | '15-18';
const BAND_TO_AGE: Record<BandEnum, AgeBandStr> = {
  BAND_7_10: '7-10',
  BAND_11_14: '11-14',
  BAND_15_18: '15-18',
};

// نسخه‌های ثابت برای تولید — تصمیم ۴ (پروفایل لحن نسخه‌دار)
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

  async generate(assessmentId: string) {
    // تصمیم ۱۰: کش — اگر گزارش موجود است، دوباره تولید نکن
    // P128a-fix3: Prisma 8 — findFirst → .where().first()
    const existing = await this.prisma.orm.public.Report
      .where({ assessmentId })
      .first();
    if (existing) {
      this.logger.log(`Cache hit for assessmentId=${assessmentId}`);
      return existing;
    }

    // P128a-fix3: Prisma 8 — findUnique({id}) → .first({id}) + include scores
    const assessment = await this.prisma.orm.public.Assessment
      .include('scores')
      .first({ id: assessmentId });
    if (!assessment) {
      throw new NotFoundException(`Assessment ${assessmentId} not found`);
    }

    // P128a: scores از relation Score[] به Record<string, number> تبدیل می‌شود
    const scores: Record<string, number> = {};
    for (const s of assessment.scores) {
      scores[s.dimension] = s.value;
    }

    // labels وجود ندارد — از scores مشتق می‌شود (برچسب بالا/پایین)
    const labels: Record<string, string[]> = {};
    for (const [dim, val] of Object.entries(scores)) {
      labels[dim] = val >= 70 ? ['HIGH'] : val <= 30 ? ['LOW'] : ['MID'];
    }

    // P128a-fix: Prisma 8 نوع band را any استنتاج می‌کند (L105/L233) — type assertion صریح
    const band = assessment.band as BandEnum;
    const ageBand = BAND_TO_AGE[band];

    const output = await this.llm.generate({
      assessmentId,
      scores,
      labels,
      ageBand,
    });

    // P128a: Report نیاز به userId, algorithmVersion, toneProfileId, modelVersion دارد
    // P128a-fix3: Prisma 8 — create({data}) → create({...}) بدون data
    const created = await this.prisma.orm.public.Report.create({
      assessmentId,
      userId: assessment.userId,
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

  async findOne(id: string) {
    // P128a-fix3: Prisma 8 — findUnique({id}) → .first({id})
    const report = await this.prisma.orm.public.Report.first({ id });
    if (!report) {
      throw new NotFoundException(`Report ${id} not found`);
    }
    return report;
  }
}