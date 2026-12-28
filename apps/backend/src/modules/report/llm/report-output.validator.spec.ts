import { describe, expect, it } from 'vitest';
import { DeterministicReportProvider } from './deterministic-report.provider.js';
import { assertValidReportOutput } from './report-output.validator.js';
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
  locale: 'en',
};

describe('assertValidReportOutput', () => {
  it('accepts a complete report', async () => {
    const output = await new DeterministicReportProvider().generate(input);
    expect(() => assertValidReportOutput(output)).not.toThrow();
  });

  it('rejects missing required sections', async () => {
    const output = await new DeterministicReportProvider().generate(input);
    expect(() => assertValidReportOutput({ ...output, sections: output.sections?.slice(0, 7) }))
      .toThrow('incomplete section set');
  });

  it('rejects text that does not contain its structured section content', async () => {
    const output = await new DeterministicReportProvider().generate(input);
    expect(() => assertValidReportOutput({
      ...output,
      text: output.text.replace(output.sections?.[0].body ?? '', 'unrelated content'),
    })).toThrow('does not match its structured sections');
  });

  it('rejects empty or oversized report text', async () => {
    const output = await new DeterministicReportProvider().generate(input);
    expect(() => assertValidReportOutput({ ...output, text: 'short' })).toThrow();
    expect(() => assertValidReportOutput({ ...output, text: 'x'.repeat(30_001) })).toThrow();
  });
});
