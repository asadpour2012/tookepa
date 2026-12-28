import { afterEach, describe, expect, it, vi } from 'vitest';
import { GapGptLlmProvider } from './gapgpt-llm.provider.js';

const input = {
  scores: { R: 4.2, I: 3.1, A: 2.5, S: 3.7, E: 4.0, C: 2.9 },
  ranking: [
    { dimension: 'R', score: 4.2, rank: 1 },
    { dimension: 'E', score: 4.0, rank: 2 },
    { dimension: 'S', score: 3.7, rank: 3 },
    { dimension: 'I', score: 3.1, rank: 4 },
    { dimension: 'C', score: 2.9, rank: 5 },
    { dimension: 'A', score: 2.5, rank: 6 },
  ],
  hollandCode: 'RES',
  algorithmVersion: 'riasec-v1.0.0',
  scoreScale: { minimum: 1, maximum: 5, aggregation: 'mean' },
  ageBand: '15-18' as const,
  locale: 'fa' as const,
};


describe('GapGptLlmProvider', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.GAPGPT_API_KEY;
    delete process.env.GAPGPT_BASE_URL;
    delete process.env.GAPGPT_MODEL;
  });

  it('sends the raw score scale and version without categorical labels', async () => {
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
    const result = await provider.generate(input);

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

    const requestBody = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    const userContent = JSON.parse(requestBody.messages[1].content);
    expect(userContent.scoreScale).toEqual({ minimum: 1, maximum: 5, aggregation: 'mean' });
    expect(userContent.algorithmVersion).toBe('riasec-v1.0.0');
    expect(userContent.hollandCode).toBe('RES');
    expect(userContent.ranking).toHaveLength(6);
    expect(userContent.locale).toBe('fa');
    expect(userContent).not.toHaveProperty('labels');
  });

  it('fails closed when the API key is missing', async () => {
    const provider = new GapGptLlmProvider();
    await expect(
      provider.generate(input),
    ).rejects.toMatchObject({ kind: 'authentication' });
  });
});
