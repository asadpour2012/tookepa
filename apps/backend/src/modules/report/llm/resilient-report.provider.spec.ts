import { describe, expect, it, vi } from 'vitest';
import { DeterministicReportProvider } from './deterministic-report.provider.js';
import { ResilientReportProvider } from './resilient-report.provider.js';
import type { LlmReportInput, LlmProvider } from './llm.provider.js';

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
  locale: 'en',
};

describe('ResilientReportProvider', () => {
  it('falls back to deterministic output when the selected provider is unavailable', async () => {
    const primary = { generate: vi.fn().mockRejectedValue(new Error('offline')) } as unknown as LlmProvider;
    const fallback = new DeterministicReportProvider();
    const provider = new ResilientReportProvider(primary, fallback, 'test');

    const output = await provider.generate(input);

    expect(output.model).toBe('deterministic-report-v1');
    expect(output.sections).toHaveLength(8);
  });

  it('falls back when the selected provider returns malformed report content', async () => {
    const primary = {
      generate: vi.fn().mockResolvedValue({ text: 'bad', model: 'test', tokensUsed: 0, sections: [] }),
    } as unknown as LlmProvider;
    const provider = new ResilientReportProvider(primary, new DeterministicReportProvider(), 'test');

    const output = await provider.generate(input);

    expect(output.model).toBe('deterministic-report-v1');
  });
});
