import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Post,
  Req,
  ServiceUnavailableException,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ExpertKnowledgeService,
  type ExpertKnowledgeDraftInput,
} from './expert-knowledge.service.js';

interface KnowledgeRequest {
  user?: { userId?: string; role?: string } | null;
}

function requireAdmin(request: KnowledgeRequest): string {
  const userId = request.user?.userId?.trim();
  if (!userId) throw new UnauthorizedException('EXPERT_KNOWLEDGE_AUTH_REQUIRED');
  if (request.user?.role !== 'ADMIN') throw new ForbiddenException('EXPERT_KNOWLEDGE_ADMIN_REQUIRED');
  return userId;
}

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new BadRequestException('EXPERT_KNOWLEDGE_INVALID_REQUEST');
  }
  return value as Record<string, unknown>;
}

const ALLOWED_FIELDS = [
  'sourceKey', 'title', 'summary', 'sourceType', 'sourceTitle', 'sourceUri',
  'sourceVersion', 'license', 'language', 'specialistId', 'minimumRole',
  'version', 'content', 'sourceAccessedAt', 'validFrom', 'validUntil',
] as const;

@Controller('admin/expert-knowledge')
@UseGuards(AuthGuard('jwt'))
export class ExpertKnowledgeController {
  constructor(private readonly knowledge: ExpertKnowledgeService) {}

  @Get('documents')
  async list(@Req() request: KnowledgeRequest) {
    requireAdmin(request);
    return { documents: await this.knowledge.listDocuments() };
  }

  @Post('documents')
  async createDraft(@Body() body: unknown, @Req() request: KnowledgeRequest) {
    const actorId = requireAdmin(request);
    const input = asRecord(body);
    if (Object.keys(input).some((key) => !(ALLOWED_FIELDS as readonly string[]).includes(key))) {
      throw new BadRequestException('EXPERT_KNOWLEDGE_UNKNOWN_FIELD');
    }

    try {
      return await this.knowledge.createDraft(input as unknown as ExpertKnowledgeDraftInput, actorId);
    } catch (error) {
      this.rethrow(error);
    }
  }

  @Post('documents/:id/approve')
  async approve(@Param('id') id: string, @Req() request: KnowledgeRequest) {
    const actorId = requireAdmin(request);
    try {
      await this.knowledge.approve(id, actorId);
      return { id, status: 'ACTIVE' };
    } catch (error) {
      this.rethrow(error);
    }
  }

  @Post('documents/:id/revoke')
  async revoke(@Param('id') id: string, @Req() request: KnowledgeRequest) {
    const actorId = requireAdmin(request);
    try {
      await this.knowledge.revoke(id, actorId);
      return { id, status: 'REVOKED' };
    } catch (error) {
      this.rethrow(error);
    }
  }

  private rethrow(error: unknown): never {
    if (!(error instanceof Error)) throw error;
    if (error instanceof ServiceUnavailableException) throw error;
    if (error.message === 'EXPERT_KNOWLEDGE_DOCUMENT_NOT_FOUND') {
      throw new NotFoundException(error.message);
    }
    if (
      error.message.endsWith('_NOT_APPROVABLE') ||
      error.message.endsWith('_ARCHIVED') ||
      error.message.endsWith('_EMPTY')
    ) {
      throw new BadRequestException(error.message);
    }
    if (error.message.startsWith('EXPERT_KNOWLEDGE_')) {
      throw new BadRequestException(error.message);
    }
    throw error;
  }
}
