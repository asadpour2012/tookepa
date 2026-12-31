import { afterEach, describe, expect, it, vi } from 'vitest';
import { DeterministicReportProvider } from './deterministic-report.provider.js';
import { OllamaReportProvider } from './ollama-report.provider.js';
import type { LlmReportInput } from './llm.provider.js';

const input: LlmReportInput = {
  scores: { R: 4, I: 3, A: 2, S: 5, E: 1, C: 3 },
  ranking: [
    { dimension: 'S', score: 5, rank: 1 },
    { dimension: 'R', score: 4, rank: 2 },
    { dimension: 'I', score: 3, rank: 3 },
    { dimension: 'C', score: 3, rank: 4 },
    { dimension: 'A', score: 2, rank: 5 },
    { dimension: 'E', score: 1, rank: 6 },
  ],
  hollandCode: 'SRI',
  algorithmVersion: 'riasec-v1.0.0',
  scoreScale: { minimum: 1, maximum: 5, aggregation: 'mean' },
  ageBand: '11-14',
  locale: 'fa',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('OllamaReportProvider', () => {
  it('parses structured report sections from a local Ollama response', async () => {
    const deterministic = await new DeterministicReportProvider().generate(input);
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      model: 'qwen2.5:7b',
      message: { content: JSON.stringify({ sections: deterministic.sections }) },
      prompt_eval_count: 12,
      eval_count: 34,
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    vi.stubGlobal('fetch', fetchMock);

    const output = await new OllamaReportProvider().generate(input);

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(output.model).toBe('qwen2.5:7b');
    expect(output.tokensUsed).toBe(46);
    expect(output.sections).toHaveLength(8);
    expect(output.text).toContain('خلاصه نتیجه');
  });

  it('rejects invalid provider output so the resilient wrapper can fall back', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      model: 'qwen2.5:7b',
      message: { content: JSON.stringify({ sections: [] }) },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })));

    await expect(new OllamaReportProvider().generate(input)).rejects.toMatchObject({
      provider: 'ollama',
      kind: 'invalid_response',
    });
  });
});
