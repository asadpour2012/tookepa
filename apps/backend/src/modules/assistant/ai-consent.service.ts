import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

const POLICY_VERSION = 'assistant-external-ai-v1';
const SCOPE = 'assistant.external';
const TASK = 'assistant.respond';

type ConsentEventModel = {
  create(data: Record<string, unknown>): Promise<unknown>;
};

type DatabaseClient = {
  orm: {
    public: {
      AiConsentEvent: ConsentEventModel;
    };
  };
};

/**
 * Durable audit trail for explicit external-AI decisions.
 *
 * The feature is opt-in until the additive persistence migration has been
 * applied in the target environment. A missing table must never silently
 * authorize external processing.
 */
@Injectable()
export class AiConsentService {
  constructor(private readonly prisma: PrismaService) {}

  async recordTurnGrant(userId: string, locale: string): Promise<boolean> {
    if (!this.isEnabled()) return false;
    await this.write({
      userId,
      locale,
      decision: 'GRANTED',
      source: 'EXPLICIT_PER_TURN_UI',
    });
    return true;
  }

  async recordRevocation(userId: string, locale: string): Promise<boolean> {
    if (!this.isEnabled()) {
      throw new ServiceUnavailableException('AI_CONSENT_AUDIT_NOT_ENABLED');
    }
    await this.write({
      userId,
      locale,
      decision: 'REVOKED',
      source: 'USER_SETTINGS',
    });
    return true;
  }

  private isEnabled(): boolean {
    return process.env.AI_CONSENT_AUDIT_ENABLED === 'true';
  }

  private async write(input: {
    userId: string;
    locale: string;
    decision: 'GRANTED' | 'REVOKED';
    source: string;
  }): Promise<void> {
    const database = this.prisma.client as unknown as DatabaseClient;
    await database.orm.public.AiConsentEvent.create({
      userId: input.userId,
      scope: SCOPE,
      task: TASK,
      providerId: null,
      locale: input.locale,
      dataClass: 'PUBLIC_NON_SENSITIVE_TEXT',
      policyVersion: POLICY_VERSION,
      decision: input.decision,
      source: input.source,
    });
  }
}
