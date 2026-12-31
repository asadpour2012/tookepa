import {
  BadRequestException,
  Inject,
  Injectable,
  Optional,
  NotFoundException,
  OnModuleDestroy,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { IdentityContextEvaluator } from './identity-context-evaluator.js';
import type { IdentityConversationContext } from './identity-context.types.js';
import {
  IDENTITY_SEMANTIC_CLASSIFIER,
  type IdentitySemanticClassifier,
  type IdentityField,
  type IdentityAnalysis,
} from './identity-semantic-analyzer.js';

export interface UserProfile {
  id: string;
  phone: string;
  role: string;
  firstName: string | null;
  lastName: string | null;
}

export interface IdentityStatus {
  complete: boolean;
  missingFields: IdentityField[];
  firstName: string | null;
  lastName: string | null;
}

@Injectable()
export class UsersService implements OnModuleDestroy {
  private onboardingPool: Pool | null = null;

  async onModuleDestroy(): Promise<void> {
    await this.onboardingPool?.end();
  }

  constructor(
    private readonly prisma: PrismaService,
    @Inject(IDENTITY_SEMANTIC_CLASSIFIER)
    private readonly identityAnalyzer: IdentitySemanticClassifier,
    @Optional() private readonly identityContextEvaluator?: IdentityContextEvaluator,
  ) {}

  async findOne(id: string): Promise<UserProfile> {
    const user = await this.prisma.client.orm.public.User
      .where({ id })
      .first();

    if (!user) {
      throw new NotFoundException('USER_NOT_FOUND');
    }

    return {
      id: user.id,
      phone: user.phone,
      role: user.role,
      firstName: user.firstName ?? null,
      lastName: user.lastName ?? null,
    };
  }

  async getIdentityStatus(id: string): Promise<IdentityStatus> {
    const user = await this.findOne(id);
    const missingFields: IdentityField[] = [];

    if (!this.identityAnalyzer.isStoredName(user.firstName, 'firstName')) {
      missingFields.push('firstName');
    }
    if (!this.identityAnalyzer.isStoredName(user.lastName, 'lastName')) {
      missingFields.push('lastName');
    }

    return {
      complete: missingFields.length === 0,
      missingFields,
      firstName: user.firstName,
      lastName: user.lastName,
    };
  }

  async submitIdentityAnswer(
    id: string,
    fieldInput: unknown,
    answerInput: unknown,
    contextInput?: unknown,
  ): Promise<{
    user: UserProfile;
    accepted: boolean;
    missingFields: IdentityField[];
    analysis: Pick<IdentityAnalysis, 'intent' | 'confidence' | 'reason'> & {
      subjectOwner: 'account_owner' | 'third_party' | 'unknown';
      usedContext: boolean;
      abstain: boolean;
    };
  }> {
    if (fieldInput !== 'firstName' && fieldInput !== 'lastName') {
      throw new BadRequestException('USER_IDENTITY_FIELD_INVALID');
    }

    const status = await this.getIdentityStatus(id);
    const currentField = status.missingFields[0];

    if (!currentField || currentField !== fieldInput) {
      return {
        user: await this.findOne(id),
        accepted: false,
        missingFields: status.missingFields,
        analysis: { intent: 'ambiguous', confidence: 'low', reason: 'ambiguous_response', subjectOwner: 'unknown', usedContext: false, abstain: true },
      };
    }

    if (typeof answerInput !== 'string') {
      throw new BadRequestException('USER_IDENTITY_ANSWER_INVALID');
    }

    const answer = answerInput.normalize('NFC').trim();
    const context = this.normalizeIdentityContext(contextInput);
    const evaluator = this.identityContextEvaluator ?? new IdentityContextEvaluator(this.identityAnalyzer);
    const analysis = await evaluator.evaluate(
      answer,
      currentField,
      status.missingFields,
      context,
    );
    const extractedForCurrentField = analysis.fields[currentField];

    if (
      analysis.intent !== 'identity_answer' ||
      analysis.confidence !== 'high' ||
      analysis.subjectOwner !== 'account_owner' ||
      analysis.abstain ||
      !extractedForCurrentField
    ) {
      throw new BadRequestException('USER_IDENTITY_ANSWER_INVALID');
    }

    const update: { firstName?: string; lastName?: string } = {};
    for (const field of ['firstName', 'lastName'] as const) {
      const candidate = analysis.fields[field];
      if (candidate && status.missingFields.includes(field)) {
        update[field] = candidate;
      }
    }

    if (!Object.keys(update).length) {
      throw new BadRequestException('USER_IDENTITY_ANSWER_INVALID');
    }

    await this.prisma.client.orm.public.User
      .where({ id })
      .update(update);

    const user = await this.findOne(id);
    const updatedStatus = await this.getIdentityStatus(id);

    return {
      user,
      accepted: true,
      missingFields: updatedStatus.missingFields,
      analysis: {
        intent: analysis.intent,
        confidence: analysis.confidence,
        reason: analysis.reason,
        subjectOwner: analysis.subjectOwner,
        usedContext: analysis.usedContext,
        abstain: analysis.abstain,
      },
    };
  }

  async getOnboarding(id: string) {
    const user = await this.findOne(id);
    const pool = this.getOnboardingPool();
    const profileResult = await pool.query<{
      birthDate: string | null;
      province: string | null;
      city: string | null;
    }>(
      'SELECT "birthDate"::text AS "birthDate", "province", "city" FROM "public"."User" WHERE "id" = $1',
      [id],
    );
    const goalsResult = await pool.query<{
      id: string;
      title: string;
      targetMonths: number;
      description: string | null;
    }>(
      'SELECT "id", "title", "targetMonths", "description" FROM "public"."UserGoal" WHERE "userId" = $1 ORDER BY "position" ASC, "createdAt" ASC',
      [id],
    );
    const stored = profileResult.rows[0];
    const profile = {
      firstName: user.firstName,
      lastName: user.lastName,
      birthDate: stored?.birthDate ?? null,
      province: stored?.province ?? null,
      city: stored?.city ?? null,
    };
    const goals = goalsResult.rows;
    const complete =
      this.identityAnalyzer.isStoredName(profile.firstName, 'firstName') &&
      this.identityAnalyzer.isStoredName(profile.lastName, 'lastName') &&
      Boolean(profile.birthDate && profile.province?.trim() && profile.city?.trim()) &&
      goals.length > 0;
    return { complete, profile, goals };
  }

  async saveOnboardingProfile(id: string, input: unknown) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new BadRequestException('USER_ONBOARDING_PROFILE_INVALID');
    }
    const record = input as Record<string, unknown>;
    const allowed = ['firstName', 'lastName', 'birthDate', 'province', 'city'];
    if (Object.keys(record).length !== allowed.length ||
        allowed.some((field) => !(field in record)) ||
        Object.keys(record).some((field) => !allowed.includes(field))) {
      throw new BadRequestException('USER_ONBOARDING_PROFILE_INVALID_FIELDS');
    }

    const firstName = this.validateOnboardingName(record.firstName, 'firstName');
    const lastName = this.validateOnboardingName(record.lastName, 'lastName');
    const birthDate = typeof record.birthDate === 'string' ? record.birthDate.trim() : '';
    if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(birthDate) ||
        Number.isNaN(Date.parse(`${birthDate}T00:00:00.000Z`)) ||
        new Date(`${birthDate}T00:00:00.000Z`).toISOString().slice(0, 10) !== birthDate ||
        birthDate > new Date().toISOString().slice(0, 10)) {
      throw new BadRequestException('USER_ONBOARDING_BIRTH_DATE_INVALID');
    }
    const province = this.validateOnboardingLocation(record.province, 'PROVINCE');
    const city = this.validateOnboardingLocation(record.city, 'CITY');

    const pool = this.getOnboardingPool();
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await client.query(
        'UPDATE "public"."User" SET "firstName" = $2, "lastName" = $3, "birthDate" = $4::date, "province" = $5, "city" = $6, "updatedAt" = now() WHERE "id" = $1',
        [id, firstName, lastName, birthDate, province, city],
      );
      if (result.rowCount !== 1) throw new NotFoundException('USER_NOT_FOUND');
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
    return this.getOnboarding(id);
  }

  async saveOnboardingGoals(id: string, input: unknown) {
    if (!Array.isArray(input) || input.length < 1 || input.length > 20) {
      throw new BadRequestException('USER_ONBOARDING_GOALS_INVALID');
    }
    const normalized = input.map((item) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        throw new BadRequestException('USER_ONBOARDING_GOAL_INVALID');
      }
      const record = item as Record<string, unknown>;
      if (Object.keys(record).some((key) => !['title', 'targetMonths', 'description'].includes(key)) ||
          typeof record.title !== 'string' ||
          (record.description !== undefined && typeof record.description !== 'string') ||
          typeof record.targetMonths !== 'number' ||
          !Number.isInteger(record.targetMonths) ||
          record.targetMonths < 1 || record.targetMonths > 600) {
        throw new BadRequestException('USER_ONBOARDING_GOAL_INVALID');
      }
      const title = record.title.normalize('NFC').trim();
      if (title.length < 2 || title.length > 200) {
        throw new BadRequestException('USER_ONBOARDING_GOAL_TITLE_INVALID');
      }
      const description = typeof record.description === 'string' ? record.description.normalize('NFC').trim() : '';
      if (description.length > 1000) {
        throw new BadRequestException('USER_ONBOARDING_GOAL_DESCRIPTION_INVALID');
      }
      return { title, targetMonths: record.targetMonths, description: description || null };
    });

    const pool = this.getOnboardingPool();
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('DELETE FROM "public"."UserGoal" WHERE "userId" = $1', [id]);
      for (const [position, goal] of normalized.entries()) {
        await client.query(
          'INSERT INTO "public"."UserGoal" ("id", "userId", "title", "targetMonths", "description", "position") VALUES ($1, $2, $3, $4, $5, $6)',
          [randomUUID(), id, goal.title, goal.targetMonths, goal.description, position],
        );
      }
      await client.query('UPDATE "public"."User" SET "updatedAt" = now() WHERE "id" = $1', [id]);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
    return this.getOnboarding(id);
  }

  private validateOnboardingName(value: unknown, field: IdentityField): string {
    if (typeof value !== 'string') throw new BadRequestException(`USER_ONBOARDING_${field.toUpperCase()}_INVALID`);
    const normalized = value.normalize('NFC').trim();
    const analysis = this.identityAnalyzer.analyze(normalized, field);
    if (normalized.length < 1 || normalized.length > 80 ||
        analysis.intent !== 'identity_answer' ||
        analysis.source !== 'plain' ||
        analysis.fields[field] !== normalized) {
      throw new BadRequestException(`USER_ONBOARDING_${field.toUpperCase()}_INVALID`);
    }
    return normalized;
  }

  private validateOnboardingLocation(value: unknown, field: string): string {
    if (typeof value !== 'string') throw new BadRequestException(`USER_ONBOARDING_${field}_INVALID`);
    const normalized = value.normalize('NFC').trim();
    if (normalized.length < 1 || normalized.length > 100) {
      throw new BadRequestException(`USER_ONBOARDING_${field}_INVALID`);
    }
    return normalized;
  }

  private getOnboardingPool(): Pool {
    if (!this.onboardingPool) {
      const connectionString = process.env.DATABASE_URL;
      if (!connectionString) throw new Error('DATABASE_URL is required for account onboarding persistence.');
      this.onboardingPool = new Pool({ connectionString, max: 5 });
    }
    return this.onboardingPool;
  }

  private normalizeIdentityContext(value: unknown): IdentityConversationContext | undefined {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
    const record = value as Record<string, unknown>;
    const locale = ['fa', 'en', 'ar', 'zh'].includes(String(record.locale))
      ? record.locale as IdentityConversationContext['locale']
      : 'fa';
    const turns = Array.isArray(record.turns)
      ? record.turns.slice(-8).flatMap((turn) => {
          if (!turn || typeof turn !== 'object' || Array.isArray(turn)) return [];
          const item = turn as Record<string, unknown>;
          if (
            (item.role !== 'user' && item.role !== 'assistant') ||
            typeof item.content !== 'string'
          ) return [];
          return [{ role: item.role, content: item.content.slice(0, 500) } as const];
        })
      : [];
    return { locale, turns: [...turns] };
  }

  async updateProfile(id: string, input: unknown): Promise<UserProfile> {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new BadRequestException('USER_PROFILE_INVALID_REQUEST');
    }

    const record = input as Record<string, unknown>;
    const allowed = ['firstName', 'lastName'];
    if (
      Object.keys(record).length === 0 ||
      Object.keys(record).some((key) => !allowed.includes(key))
    ) {
      throw new BadRequestException('USER_PROFILE_INVALID_FIELDS');
    }

    const update: { firstName?: string; lastName?: string } = {};

    for (const field of allowed) {
      if (!(field in record)) continue;
      const value = record[field];
      if (typeof value !== 'string') {
        throw new BadRequestException(`USER_PROFILE_INVALID_${field.toUpperCase()}`);
      }

      const normalized = value.normalize('NFC').trim();
      const analysis = this.identityAnalyzer.analyze(normalized, field as IdentityField);
      if (
        analysis.intent !== 'identity_answer' ||
        analysis.source !== 'plain' ||
        analysis.fields[field as IdentityField] !== normalized
      ) {
        throw new BadRequestException(`USER_PROFILE_INVALID_${field.toUpperCase()}`);
      }

      update[field as IdentityField] = normalized;
    }

    await this.prisma.client.orm.public.User
      .where({ id })
      .update(update);

    return this.findOne(id);
  }
}
