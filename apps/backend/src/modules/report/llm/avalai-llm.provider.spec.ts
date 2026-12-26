import { afterEach, describe, expect, it, vi } from 'vitest';
import { AvalAiLlmProvider } from './avalai-llm.provider.js';

describe('AvalAiLlmProvider', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.AVALAI_API_KEY;
    delete process.env.AVALAI_BASE_URL;
    delete process.env.AVALAI_MODEL;
  });

  it('sends the report contract to the configured OpenAI-compatible endpoint', async () => {
    process.env.AVALAI_API_KEY = 'synthetic-test-key';
    process.env.AVALAI_BASE_URL = 'https://api.avalai.ir/v1/';
    process.env.AVALAI_MODEL = 'gpt-6.1-terra';

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        model: 'gpt-6.1-terra',
        choices: [{ message: { content: 'synthetic response' } }],
        usage: { total_tokens: 19 },
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const provider = new AvalAiLlmProvider();
    const result = await provider.generate({
      assessmentId: 'synthetic-assessment',
      scores: { interest: 74 },
      labels: { interest: ['HIGH'] },
      ageBand: '15-18',
    });

    expect(result).toEqual({
      text: 'synthetic response',
      model: 'gpt-6.1-terra',
      tokensUsed: 19,
    });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.avalai.ir/v1/chat/completions',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer synthetic-test-key',
        }),
      }),
    );
  });
});
