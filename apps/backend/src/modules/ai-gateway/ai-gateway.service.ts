import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type {
  AiGatewayConfiguration,
  AiProviderAdapter,
  AiProviderId,
  AiTextGenerationRequest,
  AiTextGenerationResult,
} from './ai-gateway.contracts.js';
import { AiCapabilityRouter } from './ai-capability.router.js';
import { AiGatewayPolicyError, AiProviderError } from './ai-gateway.errors.js';
import { AiProviderCircuitBreaker } from './ai-provider-circuit-breaker.js';
import { AiProviderRegistry } from './ai-provider.registry.js';
import { AiProviderRateLimiter } from './ai-provider-rate-limiter.js';

@Injectable()
export class AiGatewayService {
  private readonly logger = new Logger(AiGatewayService.name);
  private readonly providers: Record<AiProviderId, AiProviderAdapter>;

  constructor(
    private readonly config: AiGatewayConfiguration,
    private readonly router: AiCapabilityRouter,
    private readonly circuit: AiProviderCircuitBreaker,
    private readonly registry: AiProviderRegistry,
    private readonly rateLimiter: AiProviderRateLimiter,
  ) {
    this.providers = this.registry.all();
  }

  async generateText(request: AiTextGenerationRequest): Promise<AiTextGenerationResult> {
    if (!this.config.enabled) {
      throw new AiGatewayPolicyError('AI_GATEWAY_DISABLED');
    }
    if (!['public', 'internal'].includes(request.dataClassification)) {
      throw new AiGatewayPolicyError('AI_EXTERNAL_DATA_CLASSIFICATION_BLOCKED');
    }
    if (!request.messages.length || request.messages.some((message) => !message.content.trim())) {
      throw new AiGatewayPolicyError('AI_INVALID_MESSAGES');
    }

    const correlationId = request.correlationId ?? randomUUID();
    const startedAt = Date.now();
    const deadline = startedAt + Math.min(
      request.deadlineMs ?? this.config.requestTimeoutMs,
      this.config.requestTimeoutMs,
    );
    const candidates = this.router.route(request.task, request.capability, request.locale, this.providers);
    const errors: AiProviderError[] = [];
    let attempts = 0;
    let failoverReason: string | null = null;

    for (const providerId of candidates) {
      if (attempts >= this.config.maxAttempts) break;
      if (!this.circuit.canRequest(providerId)) {
        this.logger.warn(`provider_skipped provider=${providerId} reason=circuit_open task=${request.task}`);
        failoverReason = failoverReason ?? 'circuit_open';
        continue;
      }

      const remainingMs = deadline - Date.now();
      if (remainingMs <= 0) {
        this.circuit.cancelProbe(providerId);
        break;
      }
      const provider = this.providers[providerId];
      const release = this.rateLimiter.acquire(providerId);
      if (!release) {
        this.circuit.cancelProbe(providerId);
        this.logger.warn(`provider_skipped provider=${providerId} reason=local_rate_limit task=${request.task}`);
        failoverReason = failoverReason ?? 'local_rate_limit';
        continue;
      }

      // Count only actual adapter invocations, not circuit/rate-limit skips.
      attempts += 1;
      const attemptStartedAt = Date.now();

      try {
        const output = await provider.generateText(request, remainingMs);
        release();
        this.circuit.recordSuccess(providerId);
        const latencyMs = Date.now() - attemptStartedAt;
        const cost = output.usageReported &&
          'estimateCost' in provider &&
          typeof provider.estimateCost === 'function'
          ? provider.estimateCost(output.usage.inputTokens, output.usage.outputTokens)
          : null;
        const failoverUsed = providerId !== this.config.primary;

        this.logger.log(
          `generation_succeeded correlationId=${correlationId} task=${request.task} capability=${request.capability} provider=${providerId} model=${output.model} latencyMs=${latencyMs} attempts=${attempts} totalTokens=${output.usage.totalTokens} usageReported=${output.usageReported} failover=${failoverUsed} failoverReason=${failoverReason ?? 'none'} estimatedCostUsd=${cost ?? 'unknown'}`,
        );

        return {
          ...output,
          failoverReason,
          latencyMs,
          attempts,
          failoverUsed,
          correlationId,
          estimatedCostUsd: cost,
        };
      } catch (error) {
        release();
        const normalized = error instanceof AiProviderError
          ? error
          : new AiProviderError('Provider failed with an unclassified error', providerId, 'unknown');
        errors.push(normalized);
        failoverReason = normalized.kind;
        if (normalized.failoverEligible) this.circuit.recordFailure(providerId);
        // Permanent/policy/unknown failures do not count as circuit success or failure.

        this.logger.warn(
          `generation_failed correlationId=${correlationId} task=${request.task} provider=${providerId} kind=${normalized.kind} status=${normalized.status ?? 'none'}`,
        );
        if (!normalized.failoverEligible) throw normalized;
      }
    }

    if (errors.length > 0) {
      const last = errors[errors.length - 1];
      throw new AiProviderError(
        'All eligible AI providers failed or were unavailable',
        last.provider,
        last.kind,
        last.status,
        last.providerCode,
      );
    }
    throw new AiGatewayPolicyError('AI_NO_PROVIDER_AVAILABLE');
  }

  // This is local configuration/circuit state, not an upstream health probe.
  getProviderRuntimeState(): Record<AiProviderId, {
    circuitState: string;
    failures: number;
    configured: boolean;
    textCapabilityApproved: boolean;
    rateLimit: { requests: number; inFlight: number };
  }> {
    return {
      avalai: {
        circuitState: this.circuit.snapshot('avalai').state,
        failures: this.circuit.snapshot('avalai').failures,
        configured: this.providers.avalai.configured,
        textCapabilityApproved: this.providers.avalai.capabilities.approved,
        rateLimit: this.rateLimiter.snapshot('avalai'),
      },
      gapgpt: {
        circuitState: this.circuit.snapshot('gapgpt').state,
        failures: this.circuit.snapshot('gapgpt').failures,
        configured: this.providers.gapgpt.configured,
        textCapabilityApproved: this.providers.gapgpt.capabilities.approved,
        rateLimit: this.rateLimiter.snapshot('gapgpt'),
      },
    };
  }
}
