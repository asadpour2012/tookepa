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
          forUpdate(): { first(): Promise<any> };
          update(data: Record<string, unknown>): Promise<unknown>;
        };
      };
      Score: {
        where(filter: Record<string, unknown>): { all(): Promise<any[]> };
        create(data: Record<string, unknown>): Promise<unknown>;
      };
      Response: {
        where(filter: Record<string, unknown>): {
          all(): Promise<any[]>;
          update(data: Record<string, unknown>): Promise<unknown>;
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

  async start(
    userId: string,
    band: string,
    newAttempt = false,
  ): Promise<{ id: string; items: RiasecItem[] }> {
    const bandEnum = BAND_MAP[band] ?? 'BAND_11_14';
    if (!newAttempt) {
      const existing = await this.prisma.orm.public.Assessment
        .where({ userId, band: bandEnum, formId: FORM_ID, status: 'IN_PROGRESS' })
        .orderBy((a) => a.startedAt.desc())
        .first();
      if (existing) {
        return { id: existing.id, items: this.items };
      }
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

      const responses = await database.Response.where({ assessmentId: id }).all();
      if (responses.some((response) => !this.items.some((item) => item.id === response.itemId))) {
        throw new ConflictException('Assessment contains unsupported answer records');
      }
      const countsByItem = new Map<string, number>();
      for (const response of responses) {
        countsByItem.set(response.itemId, (countsByItem.get(response.itemId) ?? 0) + 1);
      }
      if ([...countsByItem.values()].some((count) => count > 1)) {
        throw new ConflictException('Assessment contains duplicate answer records');
      }

      const existing = responses.find((response) => response.itemId === itemId);
      if (existing) {
        await database.Response
          .where({ id: existing.id, assessmentId: id })
          .update({ valueNum });
      } else {
        const answered = new Set(responses.map((response) => response.itemId));
        if (answered.size >= this.items.length) {
          throw new ConflictException('Assessment already contains all supported answers');
        }
        await database.Response.create({ assessmentId: id, itemId, valueNum });
      }

      const validAnsweredItems = responses
        .map((response) => response.itemId)
        .filter((responseItemId) => this.items.some((item) => item.id === responseItemId));
      const answeredItems = new Set(validAnsweredItems);
      answeredItems.add(itemId);
      return { ok: true, answered: answeredItems.size, total: this.items.length };
    });
  }

  async complete(id: string, userId: string): Promise<AssessmentRecord> {
    const client = this.prisma.client as unknown as TransactionCapableClient;
    return client.transaction(async (rawTx) => {
      const database = rawTx.orm.public;

      // Lock only the parent row. This ORM does not allow relation includes
      // on a locking query, so load responses and scores with separate queries
      // inside the same transaction.
      const assessment = await database.Assessment
        .where({ id, userId })
        .forUpdate()
        .first();

      if (!assessment) throw new NotFoundException('ارزیابی یافت نشد');

      const responses = await database.Response.where({ assessmentId: id }).all();
      const existingScores = await database.Score.where({ assessmentId: id }).all();
      const record = { ...assessment, responses, scores: existingScores };

      if (record.status === 'COMPLETED') return this.toRecord(record);
      if (record.status !== 'IN_PROGRESS') {
        throw new ConflictException('Assessment cannot be completed in its current state');
      }

      const answers = responses.map((response: any) => ({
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

      if (existingScores.length > 0) {
        throw new ConflictException('Assessment contains pre-existing partial scores');
      }

      const { scores, algorithmVersion } = this.scoring.calculate(answers);
      if (DIMENSIONS.some((dimension) =>
        !Number.isFinite(scores[dimension]) || scores[dimension] < 1 || scores[dimension] > 5,
      )) {
        throw new ConflictException('Assessment scores are incomplete or outside the supported scale');
      }

      const completedScores = DIMENSIONS.map((dimension) => ({
        dimension,
        value: scores[dimension],
        algorithmVersion,
      }));
      for (const score of completedScores) {
        await database.Score.create({
          assessmentId: id,
          ...score,
        });
      }

      await database.Assessment
        .where({ id, userId, status: 'IN_PROGRESS' })
        .update({ status: 'COMPLETED', completedAt: new Date() });

      this.logger.log(`Assessment ${id} completed`);
      return this.toRecord({
        ...record,
        status: 'COMPLETED',
        scores: completedScores,
      });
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