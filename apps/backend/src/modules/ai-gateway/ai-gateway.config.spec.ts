import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadAiGatewayConfiguration } from './ai-gateway.config.js';

describe('loadAiGatewayConfiguration', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('keeps the gateway disabled and both provider capabilities unapproved by default', () => {
    vi.stubEnv('AI_GATEWAY_ENABLED', 'false');
    vi.stubEnv('AI_PROVIDER_AVALAI_TEXT_APPROVED', 'false');
    vi.stubEnv('AI_PROVIDER_GAPGPT_TEXT_APPROVED', 'false');
    vi.stubEnv('AVALAI_API_KEY', '');
    vi.stubEnv('GAPGPT_API_KEY', '');
    const config = loadAiGatewayConfiguration();
    expect(config.enabled).toBe(false);
    expect(config.primary).toBe('avalai');
    expect(config.secondary).toBe('gapgpt');
    expect(config.providers.avalai.textCapabilityApproved).toBe(false);
    expect(config.providers.gapgpt.textCapabilityApproved).toBe(false);
  });

  it('keeps Assistant and Discovery task approvals disabled unless independently configured', () => {
    vi.stubEnv('AI_GATEWAY_ENABLED', 'false');
    vi.stubEnv('AI_PROVIDER_AVALAI_ASSISTANT_APPROVED', 'false');
    vi.stubEnv('AI_PROVIDER_AVALAI_DISCOVERY_APPROVED', 'false');
    vi.stubEnv('AI_PROVIDER_AVALAI_CONVERSATION_LOCALES', '');
    vi.stubEnv('AI_PROVIDER_GAPGPT_ASSISTANT_APPROVED', 'false');
    vi.stubEnv('AI_PROVIDER_GAPGPT_DISCOVERY_APPROVED', 'false');
    vi.stubEnv('AI_PROVIDER_GAPGPT_CONVERSATION_LOCALES', '');
    const config = loadAiGatewayConfiguration();
    expect(config.providers.avalai.assistantCapabilityApproved).toBe(false);
    expect(config.providers.avalai.discoveryCapabilityApproved).toBe(false);
    expect(config.providers.avalai.conversationLocales).toEqual([]);
  });

  it('requires credentials and at least one approved locale for conversation tasks', () => {
    vi.stubEnv('AI_PROVIDER_AVALAI_ASSISTANT_APPROVED', 'true');
    vi.stubEnv('AVALAI_API_KEY', 'synthetic-test-key');
    vi.stubEnv('AI_PROVIDER_AVALAI_CONVERSATION_LOCALES', '');
    expect(() => loadAiGatewayConfiguration()).toThrow(
      'AvalAI conversation approval requires AVALAI_API_KEY and AI_PROVIDER_AVALAI_CONVERSATION_LOCALES',
    );
  });

  it('requires credentials before approving a provider capability', () => {
    vi.stubEnv('AI_PROVIDER_AVALAI_TEXT_APPROVED', 'true');
    vi.stubEnv('AVALAI_API_KEY', '');
    expect(() => loadAiGatewayConfiguration()).toThrow(
      'AVALAI_API_KEY is required when AvalAI text capability is approved',
    );
  });

  it('does not enable the gateway until at least one credentialed provider is approved', () => {
    vi.stubEnv('AI_GATEWAY_ENABLED', 'true');
    vi.stubEnv('AI_PROVIDER_AVALAI_TEXT_APPROVED', 'false');
    vi.stubEnv('AI_PROVIDER_GAPGPT_TEXT_APPROVED', 'false');
    vi.stubEnv('AVALAI_API_KEY', '');
    vi.stubEnv('GAPGPT_API_KEY', '');
    expect(() => loadAiGatewayConfiguration()).toThrow(
      'AI_GATEWAY_ENABLED requires at least one credentialed, quality-approved text provider',
    );
  });
});
