import { afterEach, describe, expect, it, vi } from 'vitest';
import { GapGptLlmProvider } from './gapgpt-llm.provider.js';

describe('GapGptLlmProvider', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.GAPGPT_API_KEY;
    delete process.env.GAPGPT_BASE_URL;
    delete process.env.GAPGPT_MODEL;
  });

  it('sends the report contract to the configured OpenAI-compatible endpoint', async () => {
    process.env.GAPGPT_API_KEY = 'synthetic-test-key';
    process.env.GAPGPT_BASE_URL = 'https://api.gapgpt.ir/v1/';
    process.env.GAPGPT_MODEL = 'gpt-6.1-terra';

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        model: 'gpt-6.1-terra',
        choices: [{ message: { content: 'synthetic response' } }],
        usage: { total_tokens: 17 },
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const provider = new GapGptLlmProvider();
    const result = await provider.generate({
      assessmentId: 'synthetic-assessment',
      scores: { interest: 71 },
      labels: { interest: ['HIGH'] },
      ageBand: '15-18',
    });

    expect(result).toEqual({
      text: 'synthetic response',
      model: 'gpt-6.1-terra',
      tokensUsed: 17,
    });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.gapgpt.ir/v1/chat/completions',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer synthetic-test-key',
        }),
      }),
    );
  });

  it('fails closed when the API key is missing', async () => {
    const provider = new GapGptLlmProvider();
    await expect(
      provider.generate({
        assessmentId: 'synthetic-assessment',
        scores: {},
        labels: {},
        ageBand: '15-18',
      }),
    ).rejects.toMatchObject({ kind: 'authentication' });
  });
});
