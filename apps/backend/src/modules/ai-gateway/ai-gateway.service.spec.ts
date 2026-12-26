import { describe, expect, it, vi } from 'vitest';
import { Logger } from '@nestjs/common';
import type { AiGatewayConfiguration, AiProviderAdapter, AiProviderId, AiTextGenerationRequest } from './ai-gateway.contracts.js';
import { AiCapabilityRouter } from './ai-capability.router.js';
import { AiGatewayService } from './ai-gateway.service.js';
import { AiProviderCircuitBreaker } from './ai-provider-circuit-breaker.js';
import { AiProviderRegistry } from './ai-provider.registry.js';
import { AiProviderRateLimiter } from './ai-provider-rate-limiter.js';
import { AiGatewayPolicyError, AiProviderError } from './ai-gateway.errors.js';

const request: AiTextGenerationRequest = {
  task: 'report.generate',
  capability: 'text.generate',
  locale: 'fa',
  dataClassification: 'internal',
  messages: [{ role: 'user', content: 'synthetic request' }],
};

const config = {
  enabled: true,
  primary: 'avalai',
  secondary: 'gapgpt',
  failoverEnabled: true,
  maxAttempts: 2,
  requestTimeoutMs: 1000,
  circuitFailureThreshold: 2,
  circuitResetMs: 100,
  maxConcurrentRequests: 5,
  maxRequestsPerMinute: 60,
} as AiGatewayConfiguration;

function provider(id: AiProviderId, generateText: AiProviderAdapter['generateText']): AiProviderAdapter {
  return {
    id,
    model: 'gpt-6.1-terra',
    configured: true,
    capabilities: { approved: true, capabilities: ['text.generate'], locales: ['fa'], approvedTasks: ['report.generate'] },
    generateText,
  };
}

function createGateway(
  primary: AiProviderAdapter,
  secondary: AiProviderAdapter,
  cfg = config,
  rateLimiter = new AiProviderRateLimiter(cfg.maxConcurrentRequests, cfg.maxRequestsPerMinute),
) {
  return new AiGatewayService(
    cfg,
    new AiCapabilityRouter(cfg),
    new AiProviderCircuitBreaker(cfg.circuitFailureThreshold, cfg.circuitResetMs),
    new AiProviderRegistry(primary, secondary),
    rateLimiter,
  );
}

const success = (providerId: AiProviderId) => ({
  text: 'synthetic output',
  provider: providerId,
  model: 'gpt-6.1-terra',
  usage: { inputTokens: 4, outputTokens: 5, totalTokens: 9 },
  usageReported: true,
});

describe('AiGatewayService', () => {
  it('fails over to the approved secondary after a transient primary failure', async () => {
    const primary = provider('avalai', vi.fn().mockRejectedValue(
      new AiProviderError('temporary outage', 'avalai', 'unavailable', 503),
    ));
    const secondary = provider('gapgpt', vi.fn().mockResolvedValue(success('gapgpt')));
    const result = await createGateway(primary, secondary).generateText(request);
    expect(result.provider).toBe('gapgpt');
    expect(result.failoverUsed).toBe(true);
    expect(result.attempts).toBe(2);
    expect(result.usage.totalTokens).toBe(9);
  });

  it('does not fail over on authentication errors', async () => {
    const secondaryGenerate = vi.fn();
    const primary = provider('avalai', vi.fn().mockRejectedValue(
      new AiProviderError('bad credentials', 'avalai', 'authentication', 401),
    ));
    const secondary = provider('gapgpt', secondaryGenerate);
    await expect(createGateway(primary, secondary).generateText(request))
      .rejects.toMatchObject({ kind: 'authentication' });
    expect(secondaryGenerate).not.toHaveBeenCalled();
  });

  it('does not fail over when provider quota or billing is exhausted', async () => {
    const secondaryGenerate = vi.fn();
    const primary = provider('avalai', vi.fn().mockRejectedValue(
      new AiProviderError('quota exhausted', 'avalai', 'quota_exhausted', 402),
    ));
    await expect(createGateway(primary, provider('gapgpt', secondaryGenerate)).generateText(request))
      .rejects.toMatchObject({ kind: 'quota_exhausted' });
    expect(secondaryGenerate).not.toHaveBeenCalled();
  });

  it('skips a locally rate-limited primary without consuming an upstream attempt', async () => {
    const limiter = new AiProviderRateLimiter(5, 1);
    const release = limiter.acquire('avalai');
    const primaryGenerate = vi.fn();
    const secondaryGenerate = vi.fn().mockResolvedValue(success('gapgpt'));
    const result = await createGateway(
      provider('avalai', primaryGenerate),
      provider('gapgpt', secondaryGenerate),
      config,
      limiter,
    ).generateText(request);
    expect(primaryGenerate).not.toHaveBeenCalled();
    expect(secondaryGenerate).toHaveBeenCalledTimes(1);
    expect(result.attempts).toBe(1);
    release?.();
  });

  it('skips an open primary circuit and continues with the secondary', async () => {
    const primaryGenerate = vi.fn().mockRejectedValue(
      new AiProviderError('temporary outage', 'avalai', 'unavailable', 503),
    );
    const secondaryGenerate = vi.fn().mockResolvedValue(success('gapgpt'));
    const gateway = createGateway(provider('avalai', primaryGenerate), provider('gapgpt', secondaryGenerate));
    await gateway.generateText(request);
    await gateway.generateText(request);
    expect(primaryGenerate).toHaveBeenCalledTimes(2);
    expect(secondaryGenerate).toHaveBeenCalledTimes(2);
  });

  it('blocks sensitive data before contacting external providers', async () => {
    const primaryGenerate = vi.fn();
    const gateway = createGateway(provider('avalai', primaryGenerate), provider('gapgpt', vi.fn()));
    await expect(gateway.generateText({ ...request, dataClassification: 'sensitive' }))
      .rejects.toBeInstanceOf(AiGatewayPolicyError);
    expect(primaryGenerate).not.toHaveBeenCalled();
  });

  it('rejects calls while the gateway is disabled', async () => {
    const disabled = { ...config, enabled: false };
    const primaryGenerate = vi.fn();
    await expect(createGateway(provider('avalai', primaryGenerate), provider('gapgpt', vi.fn()), disabled)
      .generateText(request)).rejects.toThrow('AI_GATEWAY_DISABLED');
    expect(primaryGenerate).not.toHaveBeenCalled();
  });

  it('logs operational metadata without prompt or generated text', async () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    const secretPrompt = 'PRIVATE_SYNTHETIC_PROMPT_MARKER';
    const secretOutput = 'PRIVATE_SYNTHETIC_OUTPUT_MARKER';
    const primary = provider('avalai', vi.fn().mockResolvedValue({
      ...success('avalai'),
      text: secretOutput,
    }));
    await createGateway(primary, provider('gapgpt', vi.fn())).generateText({
      ...request,
      messages: [{ role: 'user', content: secretPrompt }],
    });
    const serializedLogs = log.mock.calls.flat().join(' ');
    expect(serializedLogs).toContain('totalTokens=9');
    expect(serializedLogs).not.toContain(secretPrompt);
    expect(serializedLogs).not.toContain(secretOutput);
    log.mockRestore();
  });
});
