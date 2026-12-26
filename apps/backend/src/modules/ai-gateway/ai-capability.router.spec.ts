import { describe, expect, it } from 'vitest';
import type { AiGatewayConfiguration, AiProviderAdapter, AiProviderId } from './ai-gateway.contracts.js';
import { AiCapabilityRouter } from './ai-capability.router.js';
import { AiGatewayPolicyError } from './ai-gateway.errors.js';

const config = {
  primary: 'avalai',
  secondary: 'gapgpt',
  failoverEnabled: true,
  maxAttempts: 2,
} as AiGatewayConfiguration;

function adapter(id: AiProviderId, approved = true, capabilities: readonly ('text.generate' | 'text.chat')[] = ['text.generate', 'text.chat']): AiProviderAdapter {
  return {
    id,
    model: 'gpt-6.1-terra',
    configured: true,
    capabilities: { approved, capabilities, locales: ['fa', 'en'], approvedTasks: ['report.generate'] },
    generateText: async () => ({
      text: 'ok',
      provider: id,
      model: 'gpt-6.1-terra',
      usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
      usageReported: true,
    }),
  };
}

describe('AiCapabilityRouter', () => {
  it('orders approved primary and secondary providers', () => {
    const router = new AiCapabilityRouter(config);
    expect(router.route('report.generate', 'text.generate', 'fa', {
      avalai: adapter('avalai'),
      gapgpt: adapter('gapgpt'),
    })).toEqual(['avalai', 'gapgpt']);
  });

  it('does not route to a provider whose capability has not passed approval', () => {
    const router = new AiCapabilityRouter(config);
    expect(router.route('report.generate', 'text.generate', 'fa', {
      avalai: adapter('avalai', false),
      gapgpt: adapter('gapgpt'),
    })).toEqual(['gapgpt']);
  });

  it('does not route Assistant until its task-specific approval gate passes', () => {
    const router = new AiCapabilityRouter(config);
    expect(() => router.route('assistant.respond', 'text.chat', 'fa', {
      avalai: adapter('avalai'),
      gapgpt: adapter('gapgpt'),
    })).toThrow('AI_CAPABILITY_ROUTE_UNAVAILABLE');
  });

  it('rejects task and capability mismatches', () => {
    const router = new AiCapabilityRouter(config);
    expect(() => router.route('report.generate', 'vision.analyze', 'fa', {
      avalai: adapter('avalai'),
      gapgpt: adapter('gapgpt'),
    })).toThrow(AiGatewayPolicyError);
  });
});
