import { Injectable } from '@nestjs/common';
import type {
  AiCapability,
  AiGatewayConfiguration,
  AiProviderAdapter,
  AiProviderId,
  AiTask,
} from './ai-gateway.contracts.js';
import { AiGatewayPolicyError } from './ai-gateway.errors.js';

const TASK_CAPABILITIES: Record<AiTask, readonly AiCapability[]> = {
  'report.generate': ['text.generate'],
  'assistant.respond': ['text.chat'],
  'discovery.respond': ['text.chat'],
  custom: ['text.generate', 'text.chat'],
};

@Injectable()
export class AiCapabilityRouter {
  constructor(private readonly config: AiGatewayConfiguration) {}

  route(
    task: AiTask,
    capability: AiCapability,
    providers: Record<AiProviderId, AiProviderAdapter>,
  ): AiProviderId[] {
    if (!TASK_CAPABILITIES[task]?.includes(capability)) {
      throw new AiGatewayPolicyError('AI_TASK_CAPABILITY_MISMATCH');
    }

    const ordered = [this.config.primary, this.config.secondary];
    const candidates = ordered.filter((id) => {
      const provider = providers[id];
      return (
        provider.capabilities.approved &&
        provider.capabilities.capabilities.includes(capability)
      );
    });

    if (candidates.length === 0) {
      throw new AiGatewayPolicyError('AI_CAPABILITY_ROUTE_UNAVAILABLE');
    }

    return this.config.failoverEnabled && this.config.maxAttempts === 2
      ? candidates.slice(0, 2)
      : candidates.slice(0, 1);
  }
}
