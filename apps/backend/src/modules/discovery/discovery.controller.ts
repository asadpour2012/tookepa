import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  Body,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { DiscoveryConversationEngine } from './domain/discovery-conversation.engine.js';
import type { DiscoveryLocale } from './domain/tookepa-ai.runtime.js';
import type {
  DiscoveryOrchestratorCommand,
  DiscoveryOrchestratorEvent,
} from './domain/discovery-orchestrator.js';
import { DiscoverySessionStore } from './domain/discovery-session.store.js';
import { IdentityFirstAssistant } from '../users/identity-first-assistant.decorator.js';

interface AuthenticatedRequest extends Request {
  user: { userId: string; phone: string; role: string };
  identityProfile?: { firstName: string | null; lastName: string | null };
}

type InputRecord = Record<string, unknown>;

const LOCALES: DiscoveryLocale[] = ['fa', 'en', 'ar', 'zh'];

function asRecord(value: unknown, label: string): InputRecord {
  if (
    value === null ||
    typeof value !== 'object' ||
    Array.isArray(value)
  ) {
    throw new BadRequestException(`${label}_MUST_BE_AN_OBJECT`);
  }
  return value as InputRecord;
}

function assertOnlyKeys(
  value: InputRecord,
  allowed: string[],
): void {
  const unexpected = Object.keys(value).filter(
    (key) => !allowed.includes(key),
  );
  if (unexpected.length) {
    throw new BadRequestException('DISCOVERY_UNEXPECTED_INPUT_FIELD');
  }
}

function requiredString(
  value: InputRecord,
  key: string,
  maxLength = 256,
): string {
  const item = value[key];
  if (
    typeof item !== 'string' ||
    !item.trim() ||
    item.length > maxLength
  ) {
    throw new BadRequestException(`DISCOVERY_INVALID_${key.toUpperCase()}`);
  }
  return item.trim();
}

function parseLocale(value: unknown): DiscoveryLocale {
  if (value === undefined) return 'fa';
  if (
    typeof value !== 'string' ||
    !LOCALES.includes(value as DiscoveryLocale)
  ) {
    throw new BadRequestException('DISCOVERY_LOCALE_NOT_SUPPORTED');
  }
  return value as DiscoveryLocale;
}

function parseAnswerValue(value: unknown): string | string[] {
  const validString = (item: unknown): item is string =>
    typeof item === 'string' &&
    item.trim().length > 0 &&
    item.length <= 5000;

  if (validString(value)) return value.trim();

  if (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= 30 &&
    value.every(validString)
  ) {
    return value.map((item) => item.trim());
  }

  throw new BadRequestException('DISCOVERY_INVALID_ANSWER_VALUE');
}

function parseEvent(value: unknown): DiscoveryOrchestratorEvent {
  const event = asRecord(value, 'DISCOVERY_EVENT');
  const type = requiredString(event, 'type', 64);

  switch (type) {
    case 'CONTINUE':
    case 'SKIP':
    case 'UNKNOWN':
    case 'OMITTED':
    case 'PAUSE':
    case 'RESUME':
    case 'CANCEL':
      assertOnlyKeys(event, ['type']);
      return { type };

    case 'ANSWER':
      assertOnlyKeys(event, ['type', 'value']);
      return {
        type,
        value: parseAnswerValue(event.value),
      };

    case 'NEEDS_CLARIFICATION':
      assertOnlyKeys(event, ['type', 'value']);
      return {
        type,
        ...(event.value === undefined
          ? {}
          : { value: parseAnswerValue(event.value) }),
      };

    case 'SET_SUBJECT':
      assertOnlyKeys(event, ['type', 'subjectId']);
      return {
        type,
        subjectId: requiredString(event, 'subjectId'),
      };

    case 'REVISE_ANSWER': {
      assertOnlyKeys(event, ['type', 'questionId', 'status', 'value']);
      const status = requiredString(event, 'status', 32);
      if (!['ANSWERED', 'SKIPPED', 'UNKNOWN', 'OMITTED'].includes(status)) {
        throw new BadRequestException('DISCOVERY_INVALID_REVISION_STATUS');
      }
      return {
        type,
        questionId: requiredString(event, 'questionId', 64),
        status: status as
          | 'ANSWERED'
          | 'SKIPPED'
          | 'UNKNOWN'
          | 'OMITTED',
        ...(event.value === undefined
          ? {}
          : { value: parseAnswerValue(event.value) }),
      };
    }

    case 'SUBMIT_SUMMARY_REVISION':
      assertOnlyKeys(event, ['type', 'revisionId']);
      return {
        type,
        revisionId: requiredString(event, 'revisionId', 128),
      };

    case 'REVIEW_SUMMARY_SECTION': {
      assertOnlyKeys(event, [
        'type',
        'revisionId',
        'sectionId',
        'decision',
      ]);
      const sectionId = requiredString(event, 'sectionId', 32);
      const decision = requiredString(event, 'decision', 16);

      if (
        !['OVERVIEW', 'INTERESTS', 'STRENGTHS', 'GOAL', 'NEXT_STEP'].includes(
          sectionId,
        ) ||
        !['CONFIRMED', 'REJECTED'].includes(decision)
      ) {
        throw new BadRequestException('DISCOVERY_INVALID_SUMMARY_REVIEW');
      }

      return {
        type,
        revisionId: requiredString(event, 'revisionId', 128),
        sectionId: sectionId as
          | 'OVERVIEW'
          | 'INTERESTS'
          | 'STRENGTHS'
          | 'GOAL'
          | 'NEXT_STEP',
        decision: decision as 'CONFIRMED' | 'REJECTED',
      };
    }

    default:
      throw new BadRequestException('DISCOVERY_EVENT_NOT_SUPPORTED');
  }
}

@IdentityFirstAssistant()
@Controller('discovery/sessions')
export class DiscoveryController {
  constructor(
    private readonly conversation: DiscoveryConversationEngine,
    private readonly sessions: DiscoverySessionStore,
  ) {}

  @Post()
  @HttpCode(201)
  async start(
    @Req() request: AuthenticatedRequest,
    @Body() body: unknown,
  ) {
    const input = asRecord(body, 'DISCOVERY_START');
    assertOnlyKeys(input, ['commandId', 'locale']);

    const commandId = requiredString(input, 'commandId', 128);
    const locale = parseLocale(input.locale);
    const sessionId = randomUUID();
    const actorId = request.user.userId;

    if (!actorId?.trim()) {
      throw new ForbiddenException('DISCOVERY_AUTHENTICATED_ACTOR_REQUIRED');
    }

    const command: DiscoveryOrchestratorCommand = {
      type: 'START',
      commandId,
      actorId,
      input: {
        sessionId,
        respondentId: actorId,
      },
    };

    const result = await this.execute(command, locale);
    const firstName = request.identityProfile?.firstName?.trim();
    const assistantMessage = firstName
      ? locale === 'fa'
        ? `سلام ${firstName}، ${result.assistantMessage}`
        : locale === 'en'
          ? `Hi ${firstName}, ${result.assistantMessage}`
          : locale === 'ar'
            ? `مرحباً ${firstName}، ${result.assistantMessage}`
            : `${firstName}，${result.assistantMessage}`
      : result.assistantMessage;
    return { sessionId, ...result, assistantMessage };
  }

  @Post(':sessionId/events')
  @HttpCode(200)
  async sendEvent(
    @Req() request: AuthenticatedRequest,
    @Param('sessionId') sessionId: string,
    @Body() body: unknown,
  ) {
    if (!sessionId?.trim() || sessionId.length > 128) {
      throw new BadRequestException('DISCOVERY_INVALID_SESSION_ID');
    }

    const input = asRecord(body, 'DISCOVERY_EVENT_REQUEST');
    assertOnlyKeys(input, ['commandId', 'locale', 'event']);

    const commandId = requiredString(input, 'commandId', 128);
    const locale = parseLocale(input.locale);
    const event = parseEvent(input.event);
    const actorId = request.user.userId;

    if (!actorId?.trim()) {
      throw new ForbiddenException('DISCOVERY_AUTHENTICATED_ACTOR_REQUIRED');
    }

    const command: DiscoveryOrchestratorCommand = {
      type: 'EVENT',
      commandId,
      actorId,
      sessionId,
      event,
    };

    return this.execute(command, locale);
  }

  @Get(':sessionId')
  @HttpCode(200)
  async getSession(
    @Req() request: AuthenticatedRequest,
    @Param('sessionId') sessionId: string,
  ) {
    const aggregate = await this.sessions.load(sessionId);
    if (!aggregate) {
      throw new NotFoundException('DISCOVERY_SESSION_NOT_FOUND');
    }

    if (aggregate.state.respondentId !== request.user.userId) {
      throw new ForbiddenException('DISCOVERY_ACTOR_NOT_AUTHORIZED');
    }

    return aggregate;
  }

  private async execute(
    command: DiscoveryOrchestratorCommand,
    locale: DiscoveryLocale,
  ) {
    try {
      return await this.conversation.execute(command, locale);
    } catch (error) {
      const code =
        error instanceof Error ? error.message : 'DISCOVERY_REQUEST_FAILED';

      if (code === 'DISCOVERY_SESSION_NOT_FOUND') {
        throw new NotFoundException(code);
      }

      if (
        code === 'DISCOVERY_ACTOR_NOT_AUTHORIZED' ||
        code === 'DISCOVERY_RESPONDENT_MISMATCH' ||
        code === 'DISCOVERY_THIRD_PARTY_GATE_CLOSED'
      ) {
        throw new ForbiddenException(code);
      }

      if (code === 'DISCOVERY_COMMAND_ID_CONFLICT') {
        throw new ConflictException(code);
      }

      if (
        error instanceof BadRequestException ||
        error instanceof ForbiddenException ||
        error instanceof NotFoundException ||
        error instanceof ConflictException
      ) {
        throw error;
      }

      throw new BadRequestException(code);
    }
  }
}
