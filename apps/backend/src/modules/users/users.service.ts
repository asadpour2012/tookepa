import {
  BadRequestException,
  Inject,
  Injectable,
  Optional,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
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
export class UsersService {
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
