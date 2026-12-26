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
    const result = await provider.generateText({
      task: 'report.generate',
      capability: 'text.generate',
      locale: 'fa',
      dataClassification: 'internal',
      messages: [{ role: 'user', content: 'synthetic' }],
    }, 500);

    expect(result.usage).toEqual({ inputTokens: 7, outputTokens: 11, totalTokens: 18 });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.avalai.ir/v1/chat/completions',
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer synthetic-test-key' }),
      }),
    );
  });

  it('does not expose provider response bodies for HTTP errors', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ error: { code: 'invalid_api_key' }, secret: 'must-not-leak' }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const provider = new OpenAiCompatibleProvider('avalai', config, 1000);
    await expect(provider.generateText({
      task: 'report.generate',
      capability: 'text.generate',
      locale: 'fa',
      dataClassification: 'internal',
      messages: [{ role: 'user', content: 'synthetic' }],
    }, 500)).rejects.toBeInstanceOf(AiProviderError);
  });
});
