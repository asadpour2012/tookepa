import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  HttpCode,
  Param,
  Post,
  Req,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { createReadStream } from 'node:fs';
import { randomUUID } from 'node:crypto';
import {
  AssistantRoutingService,
  type AssistantExpertId,
  type AssistantLocale,
} from './assistant-routing.service.js';
import {
  AssistantMediaStore,
  type AssistantUploadFile,
} from './assistant-media.store.js';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard.js';
import { ConversationCore } from '../conversation/conversation.core.js';
import type { AssistantTurn } from './assistant-routing.service.js';
import { AssistantDiscoveryBridge } from './assistant-discovery.bridge.js';

interface AssistantRequest {
  user?: {
    userId?: string;
  } | null;
}

const SUPPORTED_LOCALES = ['fa', 'en', 'ar', 'zh'] as const;
const EXPERT_IDS = ['general', 'discovery-male', 'discovery-female'] as const;

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new BadRequestException('ASSISTANT_INVALID_REQUEST');
  }
  return value as Record<string, unknown>;
}

@Controller('assistant')
export class AssistantController {
  constructor(
    private readonly routing: AssistantRoutingService,
    private readonly media: AssistantMediaStore,
    private readonly conversation: ConversationCore,
    private readonly discoveryBridge: AssistantDiscoveryBridge,
  ) {}

  @Post('chat')
  @HttpCode(200)
  @UseGuards(OptionalJwtAuthGuard)
  async chat(
    @Body() body: unknown,
    @Req() request: AssistantRequest,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    const input = asRecord(body);
    const allowed = [
      'message',
      'locale',
      'conversationId',
      'expertId',
      'attachmentIds',
    ];

    if (Object.keys(input).some((key) => !allowed.includes(key))) {
      throw new BadRequestException('ASSISTANT_UNKNOWN_REQUEST_FIELD');
    }

    const message = input.message ?? '';
    if (typeof message !== 'string' || message.length > 5000) {
      throw new BadRequestException('ASSISTANT_INVALID_MESSAGE');
    }

    if (!message.trim() && input.attachmentIds === undefined) {
      throw new BadRequestException('ASSISTANT_MESSAGE_REQUIRED');
    }

    const locale = input.locale ?? 'fa';
    if (
      typeof locale !== 'string' ||
      !SUPPORTED_LOCALES.includes(locale as (typeof SUPPORTED_LOCALES)[number])
    ) {
      throw new BadRequestException('ASSISTANT_LOCALE_NOT_SUPPORTED');
    }

    const expertId = input.expertId ?? 'general';
    if (
      typeof expertId !== 'string' ||
      !EXPERT_IDS.includes(expertId as (typeof EXPERT_IDS)[number])
    ) {
      throw new BadRequestException('ASSISTANT_EXPERT_NOT_SUPPORTED');
    }

    const conversationId =
      input.conversationId === undefined
        ? randomUUID()
        : typeof input.conversationId === 'string' &&
            input.conversationId.length > 0 &&
            input.conversationId.length <= 128
          ? input.conversationId
          : null;

    if (!conversationId) {
      throw new BadRequestException('ASSISTANT_INVALID_CONVERSATION_ID');
    }

    const attachmentIds = input.attachmentIds ?? [];
    if (
      !Array.isArray(attachmentIds) ||
      attachmentIds.length > 5 ||
      attachmentIds.some(
        (id) => typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id),
      )
    ) {
      throw new BadRequestException('ASSISTANT_INVALID_ATTACHMENTS');
    }

    const attachments = await Promise.all(
      (attachmentIds as string[]).map(async (id) => {
        const stored = await this.media.get(id);
        return stored.attachment;
      }),
    );

    if (!message.trim() && attachments.length === 0) {
      throw new BadRequestException('ASSISTANT_MESSAGE_REQUIRED');
    }

    if (
      idempotencyKey !== undefined &&
      (typeof idempotencyKey !== 'string' ||
        !idempotencyKey.trim() ||
        idempotencyKey.length > 128)
    ) {
      throw new BadRequestException('ASSISTANT_INVALID_IDEMPOTENCY_KEY');
    }

    const commandId = idempotencyKey?.trim() || randomUUID();

    // Authenticated actors are identified only by the validated JWT.
    // For guests, the unguessable conversation ID acts as a per-conversation
    // capability; no identity is accepted from the request body.
    const actorId =
      request.user?.userId || `guest:${conversationId}`;

    try {
      return await this.conversation.executeTurn<AssistantTurn>(
        {
          conversationId,
          commandId,
          actorId,
          locale,
          specialistId: expertId,
          userMessage: message,
          messageRole: 'USER',
          attachments,
        },
        async () => {
          const routed = this.routing.route(
            message,
            locale as AssistantLocale,
            conversationId,
            expertId as AssistantExpertId,
            attachments,
          );

          if (routed.route === 'DISCOVERY' && request.user?.userId) {
            return this.discoveryBridge.execute(
              {
                conversationId,
                commandId,
                actorId: request.user.userId,
                locale: locale as AssistantLocale,
                message,
              },
              routed,
            );
          }

          return routed;
        },
      );
    } catch (error) {
      if (!(error instanceof Error)) {
        throw error;
      }

      if (error.message === 'CONVERSATION_ACCESS_DENIED') {
        throw new ForbiddenException('CONVERSATION_ACCESS_DENIED');
      }

      if (
        error.message === 'CONVERSATION_NOT_ACTIVE' ||
        error.message === 'CONVERSATION_COMMAND_ID_CONFLICT'
      ) {
        throw new ConflictException(error.message);
      }

      throw error;
    }
  }

  @Post('attachments')
  @HttpCode(201)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 12 * 1024 * 1024 },
    }),
  )
  upload(
    @UploadedFile() file: AssistantUploadFile | undefined,
  ) {
    if (!file) {
      throw new BadRequestException('ASSISTANT_FILE_REQUIRED');
    }
    return this.media.save(file);
  }

  @Get('attachments/:id')
  async download(@Param('id') id: string) {
    const stored = await this.media.get(id);
    return new StreamableFile(createReadStream(stored.path), {
      type: stored.attachment.mimeType,
      disposition: `attachment; filename*=UTF-8''${encodeURIComponent(stored.attachment.name)}`,
    });
  }
}