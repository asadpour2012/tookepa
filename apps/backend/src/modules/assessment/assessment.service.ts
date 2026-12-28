import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RIASEC_ITEMS, type RiasecItem } from './riasec-items.js';
import { ScoringService } from '../scoring/scoring.service.js';

// P136a: Prisma 8 + `db.orm.public.Assessment` (L237)
// L238: `algorithmVersion`, `toneProfileId`, `modelVersion` در Report — ولی این‌جا `algorithmVersion` در Score
const FORM_ID = 'riasec-form-1';
const BAND_MAP: Record<string, 'BAND_7_10' | 'BAND_11_14' | 'BAND_15_18'> = {
  '7-10': 'BAND_7_10',
  '11-14': 'BAND_11_14',
  '15-18': 'BAND_15_18',
};

export interface AssessmentRecord {
  id: string;
  userId: string;
  band: string;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED';
  startedAt: string;
  answers: { itemId: string; valueNum: number }[];
  scores: { dimension: string; value: number; algorithmVersion: string }[];
}

@Injectable()
export class AssessmentService {
  private readonly logger = new Logger(AssessmentService.name);
  private readonly items: RiasecItem[] = RIASEC_ITEMS;

  constructor(
    private readonly prisma: PrismaService,
    private readonly scoring: ScoringService,
  ) {}

  async start(userId: string, band: string): Promise<{ id: string; items: RiasecItem[] }> {
    // P136a: Prisma 8 — `.create({...})` بدون `data` (L236)
    const bandEnum = BAND_MAP[band] ?? 'BAND_11_14';
    const created = await this.prisma.orm.public.Assessment.create({
      userId,
      band: bandEnum,
      formId: FORM_ID,
      status: 'IN_PROGRESS',
    });
    return { id: created.id, items: this.items };
  }

  async get(id: string, userId: string): Promise<AssessmentRecord> {
    // Scope the database lookup to the authenticated owner to prevent cross-account access.
    const record = await this.prisma.orm.public.Assessment
      .where({ id, userId })
      .include('responses')
      .include('scores')
      .first();
    if (!record) {
      throw new NotFoundException('ارزیابی یافت نشد');
    }
    return this.toRecord(record);
  }

  async getLatestForUser(userId: string): Promise<AssessmentRecord | null> {
    // P136a: Prisma 8 — `.where({...}).orderBy(...).first()`
    const record = await this.prisma.orm.public.Assessment
      .where({ userId })
      .include('responses')
      .include('scores')
      .orderBy((a) => a.startedAt.desc())
      .first();
    return record ? this.toRecord(record) : null;
  }

  async submitAnswer(
    id: string,
    userId: string,
    itemId: string,
    valueNum: number,
  ): Promise<{ ok: boolean; answered: number; total: number }> {
    await this.get(id, userId); // ownership check
    // P136a: upsert — Prisma 8 `.where().first()` + `.update()` یا `.create()`
    const existing = await this.prisma.orm.public.Response
      .where({ assessmentId: id, itemId })
      .first();
    if (existing) {
      await this.prisma.orm.public.Response
        .where({ id: existing.id })
        .update({ valueNum });
    } else {
      await this.prisma.orm.public.Response.create({
        assessmentId: id,
        itemId,
        valueNum,
      });
    }
    const aggregate = await this.prisma.orm.public.Response
      .where({ assessmentId: id })
      .aggregate((a) => ({ n: a.count() }));
    return { ok: true, answered: aggregate.n, total: this.items.length };
  }

  async complete(id: string, userId: string): Promise<AssessmentRecord> {
    const record = await this.get(id, userId);
    // P136a: محاسبه scores با ScoringService (P86c)
    const answers = record.answers;
    const { scores, algorithmVersion } = this.scoring.calculate(answers);

    // P136a: Score.createMany — Prisma 8 (اگر createMany نبود، حلقه create)
    for (const dim of Object.keys(scores) as Array<keyof typeof scores>) {
      await this.prisma.orm.public.Score.create({
        assessmentId: id,
        dimension: dim,
        value: scores[dim],
        algorithmVersion,
      });
    }

    // P136a: Assessment.update — Prisma 8
    await this.prisma.orm.public.Assessment
      .where({ id })
      .update({ status: 'COMPLETED', completedAt: new Date() });

    this.logger.log(`Assessment ${id} completed — top dimension computed`);
    return this.get(id, userId);
  }

  // P136a: تبدیل رکورد Prisma 8 به AssessmentRecord
  private toRecord(r: any): AssessmentRecord {
    return {
      id: r.id,
      userId: r.userId,
      band: r.band,
      status: r.status,
      startedAt: r.startedAt instanceof Date ? r.startedAt.toISOString() : String(r.startedAt),
      answers: (r.responses ?? []).map((resp: any) => ({
        itemId: resp.itemId,
        valueNum: resp.valueNum ?? 0,
      })),
      scores: (r.scores ?? []).map((s: any) => ({
        dimension: s.dimension,
        value: s.value,
        algorithmVersion: s.algorithmVersion,
      })),
    };
  }
}