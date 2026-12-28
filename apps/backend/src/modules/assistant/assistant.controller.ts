import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  ForbiddenException,
  NotFoundException,
  Optional,
  Get,
  Headers,
  HttpCode,
  Param,
  Post,
  Patch,
  Req,
  StreamableFile,
  ServiceUnavailableException,
  UnauthorizedException,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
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
import { ConversationCore } from '../conversation/conversation.core.js';
import type { AssistantTurn } from './assistant-routing.service.js';
import { AssistantDiscoveryBridge } from './assistant-discovery.bridge.js';
import { AssistantDialogueManager } from './assistant-dialogue-manager.js';
import { IdentityFirstAssistant } from '../users/identity-first-assistant.decorator.js';
import { AssistantResponseGenerator } from './assistant-response-generator.js';
import { AiConsentService } from './ai-consent.service.js';
import { UserMemoryService, type UserMemoryCategory } from './user-memory.service.js';
import { assessExternalAiEligibility } from './external-ai-data-policy.js';
import { ExpertKnowledgeService, type ExpertKnowledgeRole } from '../knowledge/expert-knowledge.service.js';
import { LoopbackAudioSynthesizer } from './loopback-audio-synthesizer.js';

interface AssistantRequest {
  user?: {
    userId?: string;
    role?: string;
  } | null;
  identityProfile?: { firstName: string | null; lastName: string | null };
}

const SUPPORTED_LOCALES = ['fa', 'en', 'ar', 'zh'] as const;
const EXPERT_IDS = ['general', 'discovery-male', 'discovery-female'] as const;

function requireActor(request: AssistantRequest): string {
  const actorId = request.user?.userId?.trim();
  if (!actorId) {
    throw new UnauthorizedException('ASSISTANT_AUTHENTICATION_REQUIRED');
  }
  return actorId;
}

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new BadRequestException('ASSISTANT_INVALID_REQUEST');
  }
  return value as Record<string, unknown>;
}

@IdentityFirstAssistant()
@Controller('assistant')
export class AssistantController {
  constructor(
    private readonly routing: AssistantRoutingService,
    private readonly dialogue: AssistantDialogueManager,
    private readonly media: AssistantMediaStore,
    private readonly conversation: ConversationCore,
    private readonly discoveryBridge: AssistantDiscoveryBridge,
    private readonly responseGenerator: AssistantResponseGenerator,
    private readonly consent: AiConsentService,
    private readonly memory: UserMemoryService,
    @Optional() private readonly knowledge?: ExpertKnowledgeService,
    @Optional() private readonly speech?: LoopbackAudioSynthesizer,
  ) {}

  @Post('chat')
  @HttpCode(200)
  async chat(
    @Body() body: unknown,
    @Req() request: AssistantRequest,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    const actorId = requireActor(request);
    const input = asRecord(body);
    const allowed = [
      'message',
      'locale',
      'conversationId',
      'expertId',
      'attachmentIds',
      'attachmentTokens',
      'externalAiConsent',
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

    if (input.externalAiConsent !== undefined && typeof input.externalAiConsent !== 'boolean') {
      throw new BadRequestException('ASSISTANT_EXTERNAL_AI_CONSENT_INVALID');
    }
    const externalAiConsent = input.externalAiConsent === true;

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

    const attachmentTokens = input.attachmentTokens;
    if (
      attachmentTokens !== undefined &&
      (
        !attachmentTokens ||
        typeof attachmentTokens !== 'object' ||
        Array.isArray(attachmentTokens) ||
        Object.keys(attachmentTokens).length !== (attachmentIds as string[]).length ||
        Object.keys(attachmentTokens).some((id) => !(attachmentIds as string[]).includes(id)) ||
        (attachmentIds as string[]).some(
          (id) => typeof (attachmentTokens as Record<string, unknown>)[id] !== 'string',
        )
      )
    ) {
      throw new BadRequestException('ASSISTANT_INVALID_ATTACHMENT_TOKENS');
    }

    // The authenticated owner and conversation scope are sufficient for normal
    // retrieval; an optional one-time capability remains supported for older clients.
    const resolvedAttachments = await Promise.all(
      (attachmentIds as string[]).map(async (id) => {
        const token = (attachmentTokens as Record<string, string> | undefined)?.[id];
        return token
          ? this.media.get(id, token, actorId, conversationId)
          : this.media.getOwned(id, actorId, conversationId);
      }),
    );
    const attachments = resolvedAttachments.map((stored) => stored.attachment);
    const attachmentBuffers = resolvedAttachments.map((stored) => stored.buffer);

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
    const accountEligibleForExternalAi = ['PARENT', 'SCHOOL', 'ADMIN'].includes(request.user?.role ?? '');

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
          metadata: { externalAiConsent },
        },
        async ({ conversation }) => {
          const routed = await this.routing.routeWithLocalModel(
            message,
            locale as AssistantLocale,
            conversationId,
            expertId as AssistantExpertId,
            attachments,
            {
              specialistId: conversation?.specialistId ?? null,
              activeDiscoverySpecialistId: conversation?.activeDiscoverySpecialistId ??
                (conversation?.specialistId === 'discovery-male' || conversation?.specialistId === 'discovery-female' ? conversation.specialistId : null),
              recentMessages: conversation
                ? conversation.messages.slice(-12).map(({ role, content }) => ({ role, content }))
                : [],
              firstName: request.identityProfile?.firstName ?? null,
            },
          );

          if (routed.route === 'DISCOVERY' && attachments.length > 0) {
            return {
              ...routed,
              generationMode: 'policy-fallback',
              assistantMessage: {
                fa: 'پردازش پیوست در مسیر شناخت فردی هنوز فعال نیست؛ فایل به کارشناس ارسال یا تحلیل نشد.',
                en: 'Attachments are not yet supported in the discovery flow; the file was not sent to or analyzed by the specialist.',
                ar: 'المرفقات غير مدعومة حالياً في مسار اكتشاف الذات؛ لم يُرسل الملف إلى الخبير ولم يتم تحليله.',
                zh: '个人探索流程暂不支持附件；文件未发送给专家，也未进行分析。',
              }[locale as AssistantLocale],
            };
          }

          if (routed.route === 'DISCOVERY') {
            return this.discoveryBridge.execute(
              {
                conversationId,
                commandId,
                actorId,
                locale: locale as AssistantLocale,
                message,
                accountFirstName: request.identityProfile?.firstName ?? null,
              },
              routed,
            );
          }

          if (routed.route === 'GENERAL') {
            const externalEligibility = assessExternalAiEligibility(
              locale as AssistantLocale,
              message,
              attachments.length,
              externalAiConsent,
            );
            const consentAuditAvailable = externalEligibility.allowed && accountEligibleForExternalAi
              ? await this.consent.recordTurnGrant(actorId, locale as AssistantLocale)
              : true;
            const effectiveExternalAiConsent = externalAiConsent && consentAuditAvailable;
            const memoryContext = await this.memory.getContextIfEnabled(actorId);
            const actorRole = request.user?.role;
            const knowledgeContext = process.env.ASSISTANT_LOCAL_MODEL_ENABLED === 'true' &&
              process.env.EXPERT_KNOWLEDGE_ENABLED === 'true' &&
              this.knowledge &&
              ['STUDENT', 'PARENT', 'SCHOOL', 'ADMIN'].includes(actorRole ?? '')
              ? await this.knowledge.search({
                  specialistId: (await this.dialogue.resolveKnowledgeSpecialist({
                    locale: locale as AssistantLocale,
                    message,
                  })) ?? 'general',
                  language: locale as AssistantLocale,
                  role: actorRole as ExpertKnowledgeRole,
                  query: message,
                  limit: 5,
                })
              : [];
            return this.responseGenerator.generate({
              turn: routed,
              locale: locale as AssistantLocale,
              message,
              recentMessages: conversation
                ? conversation.messages.slice(-8).map(({ role, content }) => ({ role, content }))
                : [],
              attachmentsCount: attachments.length,
              attachments,
              attachmentBuffers,
              externalAiConsent: effectiveExternalAiConsent,
              consentAuditAvailable,
              accountEligibleForExternalAi,
              memoryContext,
              knowledgeContext,
            });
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
        error.message === 'CONVERSATION_COMMAND_IN_PROGRESS' ||
        error.message === 'CONVERSATION_COMMAND_RESERVATION_LOST' ||
        error.message === 'CONVERSATION_COMMAND_ID_CONFLICT' ||
        error.message === 'CONVERSATION_VERSION_CONFLICT' ||
        error.message === 'DISCOVERY_BRIDGE_COMMAND_ID_CONFLICT'
      ) {
        throw new ConflictException(error.message);
      }

      throw error;
    }
  }

  @Post('speech')
  @HttpCode(200)
  async speechResponse(@Body() body: unknown, @Req() request: AssistantRequest) {
    requireActor(request);
    const input = asRecord(body);
    if (Object.keys(input).some((key) => !['text', 'locale'].includes(key))) {
      throw new BadRequestException('ASSISTANT_TTS_UNKNOWN_REQUEST_FIELD');
    }
    const text = input.text;
    const locale = input.locale ?? 'fa';
    if (typeof text !== 'string' || !text.trim() || text.length > 5_000) {
      throw new BadRequestException('ASSISTANT_TTS_INVALID_TEXT');
    }
    if (
      typeof locale !== 'string' ||
      !SUPPORTED_LOCALES.includes(locale as (typeof SUPPORTED_LOCALES)[number])
    ) {
      throw new BadRequestException('ASSISTANT_TTS_LOCALE_NOT_SUPPORTED');
    }
    if (!this.speech) throw new ServiceUnavailableException('ASSISTANT_TTS_NOT_CONFIGURED');

    try {
      const audio = await this.speech.synthesize(text, locale);
      if (!audio) throw new ServiceUnavailableException('ASSISTANT_TTS_NOT_ENABLED');
      return new StreamableFile(audio.buffer, {
        type: audio.mimeType,
        disposition: 'inline; filename="assistant-speech.mp3"',
      });
    } catch (error) {
      if (error instanceof ServiceUnavailableException) throw error;
      if (
        error instanceof Error &&
        (error.message.startsWith('ASSISTANT_TTS_INVALID_') ||
          error.message === 'ASSISTANT_TTS_LOCALE_NOT_SUPPORTED')
      ) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }

  @Get('memory')
  async listMemory(@Req() request: AssistantRequest) {
    const actorId = requireActor(request);
    return this.memoryOperation(() => this.memory.list(actorId));
  }

  @Post('memory')
  @HttpCode(201)
  async createMemoryCandidate(
    @Body() body: unknown,
    @Req() request: AssistantRequest,
  ) {
    const actorId = requireActor(request);
    const input = asRecord(body);
    if (Object.keys(input).some((key) => !['category', 'content', 'locale'].includes(key))) {
      throw new BadRequestException('USER_MEMORY_REQUEST_INVALID');
    }
    const category = input.category;
    const content = input.content;
    const locale = input.locale ?? 'fa';
    if (
      typeof category !== 'string' ||
      typeof content !== 'string' ||
      typeof locale !== 'string' ||
      !SUPPORTED_LOCALES.includes(locale as (typeof SUPPORTED_LOCALES)[number])
    ) {
      throw new BadRequestException('USER_MEMORY_REQUEST_INVALID');
    }
    return this.memoryOperation(() =>
      this.memory.createCandidate(
        actorId,
        category as UserMemoryCategory,
        content,
        locale as AssistantLocale,
      ),
    );
  }

  @Post('memory/:id/confirm')
  async confirmMemory(
    @Param('id') id: string,
    @Req() request: AssistantRequest,
  ) {
    const actorId = requireActor(request);
    return this.memoryOperation(() => this.memory.confirm(actorId, id));
  }

  @Patch('memory/:id')
  async correctMemory(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() request: AssistantRequest,
  ) {
    const actorId = requireActor(request);
    const input = asRecord(body);
    if (Object.keys(input).some((key) => !['content', 'locale'].includes(key))) {
      throw new BadRequestException('USER_MEMORY_REQUEST_INVALID');
    }
    const locale = input.locale ?? 'fa';
    if (
      typeof input.content !== 'string' ||
      typeof locale !== 'string' ||
      !SUPPORTED_LOCALES.includes(locale as (typeof SUPPORTED_LOCALES)[number])
    ) {
      throw new BadRequestException('USER_MEMORY_REQUEST_INVALID');
    }
    return this.memoryOperation(() =>
      this.memory.correct(actorId, id, input.content as string, locale as AssistantLocale),
    );
  }

  @Post('memory/:id/reject')
  async rejectMemory(
    @Param('id') id: string,
    @Req() request: AssistantRequest,
  ) {
    const actorId = requireActor(request);
    await this.memoryOperation(() => this.memory.reject(actorId, id));
    return { rejected: true };
  }

  @Delete('memory')
  async deleteAllMemory(@Req() request: AssistantRequest) {
    const actorId = requireActor(request);
    const deletedCount = await this.memoryOperation(() => this.memory.deleteAll(actorId));
    return { deletedCount };
  }

  @Delete('memory/:id')
  async deleteMemory(
    @Param('id') id: string,
    @Req() request: AssistantRequest,
  ) {
    const actorId = requireActor(request);
    await this.memoryOperation(() => this.memory.delete(actorId, id));
    return { deleted: true };
  }

  @Get('consent/status')
  async externalAiConsentStatus(@Req() request: AssistantRequest) {
    const actorId = requireActor(request);
    return this.consent.getStatus(actorId);
  }

  @Post('consent/revoke')
  @HttpCode(200)
  async revokeExternalAiConsent(
    @Req() request: AssistantRequest,
    @Body('locale') requestedLocale?: unknown,
  ) {
    const actorId = requireActor(request);
    const locale = requestedLocale ?? 'fa';
    if (
      typeof locale !== 'string' ||
      !SUPPORTED_LOCALES.includes(locale as (typeof SUPPORTED_LOCALES)[number])
    ) {
      throw new BadRequestException('ASSISTANT_LOCALE_NOT_SUPPORTED');
    }
    await this.consent.recordRevocation(actorId, locale);
    return { revocationRecorded: true };
  }

  private async memoryOperation<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      if (error.message === 'USER_MEMORY_ITEM_NOT_FOUND') {
        throw new NotFoundException(error.message);
      }
      if (
        error.message === 'USER_MEMORY_ITEM_NOT_CONFIRMABLE' ||
        error.message === 'USER_MEMORY_ITEM_NOT_CORRECTABLE'
      ) {
        throw new ConflictException(error.message);
      }
      if (
        error.message === 'USER_MEMORY_CATEGORY_INVALID' ||
        error.message === 'USER_MEMORY_CONTENT_INVALID' ||
        error.message === 'USER_MEMORY_CONTENT_RESTRICTED'
      ) {
        throw new BadRequestException(error.message);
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
    @Req() request: AssistantRequest,
    @Body('conversationId') conversationId?: string,
  ) {
    const ownerId = requireActor(request);
    if (!file) throw new BadRequestException('ASSISTANT_FILE_REQUIRED');
    if (
      typeof conversationId !== 'string' ||
      !conversationId.trim() ||
      conversationId.length > 128
    ) {
      throw new BadRequestException('ASSISTANT_ATTACHMENT_CONVERSATION_REQUIRED');
    }
    return this.media.save(file, ownerId, conversationId);
  }

  @Get('attachments/:id')
  async download(
    @Param('id') id: string,
    @Headers('x-assistant-attachment-token') token: string | undefined,
    @Headers('x-assistant-conversation-id') conversationId: string | undefined,
    @Req() request: AssistantRequest,
  ) {
    const ownerId = requireActor(request);
    if (!conversationId?.trim() || conversationId.length > 128) {
      throw new BadRequestException('ASSISTANT_ATTACHMENT_CONVERSATION_REQUIRED');
    }
    const stored = token
      ? await this.media.get(id, token, ownerId, conversationId)
      : await this.media.getOwned(id, ownerId, conversationId);
    return new StreamableFile(stored.buffer, {
      type: stored.attachment.mimeType,
      disposition: `attachment; filename*=UTF-8''${encodeURIComponent(stored.attachment.name)}`,
    });
  }

  @Delete('attachments/:id')
  async revoke(
    @Param('id') id: string,
    @Headers('x-assistant-attachment-token') token: string | undefined,
    @Headers('x-assistant-conversation-id') conversationId: string | undefined,
    @Req() request: AssistantRequest,
  ) {
    const ownerId = requireActor(request);
    if (!conversationId?.trim() || conversationId.length > 128) {
      throw new BadRequestException('ASSISTANT_ATTACHMENT_CONVERSATION_REQUIRED');
    }
    if (token) await this.media.revoke(id, token, ownerId, conversationId);
    else await this.media.revokeOwned(id, ownerId, conversationId);
    return { revoked: true };
  }
}
