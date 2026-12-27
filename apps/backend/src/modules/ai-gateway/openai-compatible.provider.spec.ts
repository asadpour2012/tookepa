import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AiGatewayConfiguration } from './ai-gateway.contracts.js';
import { OpenAiCompatibleProvider } from './openai-compatible.provider.js';
import { AiProviderError } from './ai-gateway.errors.js';

const config = {
  baseUrl: 'https://api.avalai.ir/v1',
  apiKey: 'synthetic-test-key',
  model: 'gpt-6.1-terra',
  textCapabilityApproved: true,
} as AiGatewayConfiguration['providers']['avalai'];

const request = {
  task: 'report.generate' as const,
  capability: 'text.generate' as const,
  locale: 'fa',
  dataClassification: 'internal' as const,
  messages: [{ role: 'user' as const, content: 'synthetic' }],
};

describe('OpenAiCompatibleProvider', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sends a compatible chat completion request and maps token usage', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        model: 'gpt-6.1-terra',
        choices: [{ message: { content: 'synthetic answer' } }],
        usage: { prompt_tokens: 7, completion_tokens: 11, total_tokens: 18 },
      }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const provider = new OpenAiCompatibleProvider('avalai', config, 1000);
    const result = await provider.generateText(request, 500);

    expect(result.usage).toEqual({ inputTokens: 7, outputTokens: 11, totalTokens: 18 });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.avalai.ir/v1/chat/completions',
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer synthetic-test-key' }),
      }),
    );
  });

  it('maps abort timeout failures to the timeout error category', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new DOMException('synthetic timeout', 'TimeoutError'));
    vi.stubGlobal('fetch', fetchMock);
    const provider = new OpenAiCompatibleProvider('avalai', config, 1000);
    await expect(provider.generateText(request, 100)).rejects.toMatchObject({
      kind: 'timeout',
      provider: 'avalai',
    });
  });

  it('does not expose provider response bodies for HTTP errors', async () => {
    const warn = vi.spyOn((await import('@nestjs/common')).Logger.prototype, 'warn').mockImplementation(() => undefined);
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ error: { code: 'invalid_api_key' }, secret: 'must-not-leak' }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const provider = new OpenAiCompatibleProvider('avalai', config, 1000);
    await expect(provider.generateText(request, 500)).rejects.toBeInstanceOf(AiProviderError);
    expect(warn.mock.calls.flat().join(' ')).not.toContain('must-not-leak');
    warn.mockRestore();
  });
});

describe('OpenAiCompatibleProvider task approvals', () => {
  it('exposes only independently approved tasks and configured locales', () => {
    const provider = new OpenAiCompatibleProvider('avalai', {
      ...config,
      textCapabilityApproved: false,
      assistantCapabilityApproved: true,
      discoveryCapabilityApproved: false,
      conversationLocales: ['fa', 'en'],
    }, 1000);
    expect(provider.capabilities.approvedTasks).toEqual(['assistant.respond']);
    expect(provider.capabilities.locales).toEqual(['fa', 'en']);
    expect(provider.capabilities.approved).toBe(true);
  });

  it('does not infer Discovery approval from Assistant approval', () => {
    const provider = new OpenAiCompatibleProvider('avalai', {
      ...config,
      textCapabilityApproved: false,
      assistantCapabilityApproved: true,
      discoveryCapabilityApproved: false,
      conversationLocales: ['fa'],
    }, 1000);
    expect(provider.capabilities.approvedTasks).not.toContain('discovery.respond');
  });

  it('keeps an unapproved provider unavailable', () => {
    const provider = new OpenAiCompatibleProvider('avalai', {
      ...config,
      textCapabilityApproved: false,
      assistantCapabilityApproved: false,
      discoveryCapabilityApproved: false,
      conversationLocales: [],
    }, 1000);
    expect(provider.capabilities.approved).toBe(false);
    expect(provider.capabilities.approvedTasks).toEqual([]);
  });
});
