import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RIASEC_ITEMS, type RiasecItem } from './riasec-items.js';
import { ScoringService } from '../scoring/scoring.service.js';

const FORM_ID = 'riasec-form-1';
const BAND_MAP: Record<string, 'BAND_7_10' | 'BAND_11_14' | 'BAND_15_18'> = {
  '7-10': 'BAND_7_10',
  '11-14': 'BAND_11_14',
  '15-18': 'BAND_15_18',
  BAND_7_10: 'BAND_7_10',
  BAND_11_14: 'BAND_11_14',
  BAND_15_18: 'BAND_15_18',
};
const DIMENSIONS = ['R', 'I', 'A', 'S', 'E', 'C'] as const;

export interface AssessmentRecord {
  id: string;
  userId: string;
  band: string;
  formId?: string;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED';
  startedAt: string;
  answers: { itemId: string; valueNum: number }[];
  scores: { dimension: string; value: number; algorithmVersion: string }[];
}

interface AssessmentTransactionClient {
  orm: {
    public: {
      Assessment: {
        where(filter: Record<string, unknown>): {
          forUpdate(): any;
          include(relation: string): any;
          update(data: Record<string, unknown>): Promise<unknown>;
        };
      };
      Score: {
        where(filter: Record<string, unknown>): { all(): Promise<any[]> };
        create(data: Record<string, unknown>): Promise<unknown>;
      };
      Response: {
        where(filter: Record<string, unknown>): {
          first(): Promise<any>;
          update(data: Record<string, unknown>): Promise<unknown>;
          aggregate(selector: (a: any) => any): Promise<{ n: number }>;
        };
        create(data: Record<string, unknown>): Promise<unknown>;
      };
    };
  };
}
interface TransactionCapableClient {
  transaction<T>(operation: (tx: AssessmentTransactionClient) => Promise<T>): Promise<T>;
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
    const bandEnum = BAND_MAP[band] ?? 'BAND_11_14';
    const existing = await this.prisma.orm.public.Assessment
      .where({ userId, band: bandEnum, formId: FORM_ID, status: 'IN_PROGRESS' })
      .orderBy((a) => a.startedAt.desc())
      .first();
    if (existing) {
      return { id: existing.id, items: this.items };
    }

    const created = await this.prisma.orm.public.Assessment.create({
      userId, band: bandEnum, formId: FORM_ID, status: 'IN_PROGRESS',
    });
    return { id: created.id, items: this.items };
  }

  async get(id: string, userId: string): Promise<AssessmentRecord> {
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
    const record = await this.prisma.orm.public.Assessment
      .where({ userId })
      .include('responses')
      .include('scores')
      .orderBy((a) => a.startedAt.desc())
      .first();
    return record ? this.toRecord(record) : null;
  }

  async getHistoryForUser(userId: string): Promise<AssessmentRecord[]> {
    const records = await this.prisma.orm.public.Assessment
      .where({ userId })
      .include('responses')
      .include('scores')
      .orderBy((a) => a.startedAt.desc())
      .all();
    return records.map((record: any) => this.toRecord(record));
  }

  async submitAnswer(
    id: string, userId: string, itemId: string, valueNum: number,
  ): Promise<{ ok: boolean; answered: number; total: number }> {
    if (!Number.isInteger(valueNum) || valueNum < 1 || valueNum > 5) {
      throw new ConflictException('Answer value must be an integer from 1 to 5');
    }
    if (!this.items.some((item) => item.id === itemId)) {
      throw new ConflictException('Assessment item is not part of this form');
    }

    const client = this.prisma.client as unknown as TransactionCapableClient;
    return client.transaction(async (rawTx) => {
      const database = rawTx.orm.public;
      const assessment = await database.Assessment
        .where({ id, userId })
        .forUpdate()
        .first();
      if (!assessment) throw new NotFoundException('ارزیابی یافت نشد');
      if (assessment.status !== 'IN_PROGRESS') {
        throw new ConflictException('Assessment is not accepting answers');
      }

      const existing = await database.Response.where({ assessmentId: id, itemId }).first();
      if (existing) {
        await database.Response
          .where({ id: existing.id, assessmentId: id })
          .update({ valueNum });
      } else {
        await database.Response.create({ assessmentId: id, itemId, valueNum });
      }
      const aggregate = await database.Response
        .where({ assessmentId: id })
        .aggregate((a) => ({ n: a.count() }));
      return { ok: true, answered: aggregate.n, total: this.items.length };
    });
  }

  async complete(id: string, userId: string): Promise<AssessmentRecord> {
    const client = this.prisma.client as unknown as TransactionCapableClient;
    return client.transaction(async (rawTx) => {
      const database = rawTx.orm.public;
      const record = await database.Assessment
        .where({ id, userId })
        .forUpdate()
        .include('responses')
        .include('scores')
        .first();

      if (!record) throw new NotFoundException('ارزیابی یافت نشد');
      if (record.status === 'COMPLETED') return this.toRecord(record);
      if (record.status !== 'IN_PROGRESS') {
        throw new ConflictException('Assessment cannot be completed in its current state');
      }

      const answers = (record.responses ?? []).map((response: any) => ({
        itemId: response.itemId,
        valueNum: response.valueNum,
      }));
      const answeredIds = new Set(answers.map((answer: { itemId: string }) => answer.itemId));
      if (
        answers.length !== this.items.length ||
        answeredIds.size !== this.items.length ||
        this.items.some((item) => !answeredIds.has(item.id)) ||
        answers.some(({ valueNum }: { valueNum: number }) =>
          !Number.isInteger(valueNum) || valueNum < 1 || valueNum > 5,
        )
      ) {
        throw new ConflictException('Assessment answers are incomplete');
      }

      const existingScores = await database.Score.where({ assessmentId: id }).all();
      if (existingScores.length > 0) {
        throw new ConflictException('Assessment contains pre-existing partial scores');
      }

      const { scores, algorithmVersion } = this.scoring.calculate(answers);
      if (DIMENSIONS.some((dimension) =>
        !Number.isFinite(scores[dimension]) || scores[dimension] < 1 || scores[dimension] > 5,
      )) {
        throw new ConflictException('Assessment scores are incomplete or outside the supported scale');
      }

      for (const dimension of DIMENSIONS) {
        await database.Score.create({
          assessmentId: id, dimension, value: scores[dimension], algorithmVersion,
        });
      }
      await database.Assessment
        .where({ id, userId, status: 'IN_PROGRESS' })
        .update({ status: 'COMPLETED', completedAt: new Date() });

      const completed = await database.Assessment
        .where({ id, userId })
        .include('responses')
        .include('scores')
        .first();
      if (!completed || completed.status !== 'COMPLETED') {
        throw new ConflictException('Assessment completion could not be confirmed');
      }
      this.logger.log(`Assessment ${id} completed`);
      return this.toRecord(completed);
    });
  }

  private toRecord(r: any): AssessmentRecord {
    return {
      id: r.id,
      userId: r.userId,
      band: r.band,
      formId: r.formId,
      status: r.status,
      startedAt: r.startedAt instanceof Date ? r.startedAt.toISOString() : String(r.startedAt),
      answers: (r.responses ?? []).map((response: any) => ({
        itemId: response.itemId, valueNum: response.valueNum ?? 0,
      })),
      scores: (r.scores ?? []).map((score: any) => ({
        dimension: score.dimension, value: score.value, algorithmVersion: score.algorithmVersion,
      })),
    };
  }
}