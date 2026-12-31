import { describe, expect, it } from 'vitest';
import { DeterministicReportProvider } from './deterministic-report.provider.js';
import type { LlmReportInput, ReportLocale } from './llm.provider.js';
import { assertValidReportOutput } from './report-output.validator.js';

const baseInput: LlmReportInput = {
  scores: { R: 4.2, I: 3.8, A: 3.1, S: 4.5, E: 2.9, C: 3.6 },
  ranking: [
    { dimension: 'S', score: 4.5, rank: 1 },
    { dimension: 'R', score: 4.2, rank: 2 },
    { dimension: 'I', score: 3.8, rank: 3 },
    { dimension: 'C', score: 3.6, rank: 4 },
    { dimension: 'A', score: 3.1, rank: 5 },
    { dimension: 'E', score: 2.9, rank: 6 },
  ],
  hollandCode: 'SRI',
  algorithmVersion: 'riasec-v1.0.0',
  scoreScale: { minimum: 1, maximum: 5, aggregation: 'mean' },
  ageBand: '15-18',
  locale: 'fa',
};

describe('DeterministicReportProvider', () => {
  it.each(['fa', 'en', 'ar', 'zh'] as ReportLocale[])('creates a complete structured report in %s', async (locale) => {
    const provider = new DeterministicReportProvider();
    const output = await provider.generate({ ...baseInput, locale });

    assertValidReportOutput(output);
    expect(output.model).toBe('deterministic-report-v1');
    expect(output.tokensUsed).toBe(0);
    expect(output.sections).toHaveLength(8);
    expect(output.sections?.map(({ id }) => id)).toEqual([
      'summary', 'score-pattern', 'leading-interests', 'exploration',
      'environment', '90-day-plan', 'reflection', 'limitations',
    ]);
    expect(output.text).toContain('SRI');
    expect(output.sections?.find(({ id }) => id === 'limitations')?.body.length).toBeGreaterThan(30);
  });

  it.each(['7-10', '11-14', '15-18'] as const)('uses an age-appropriate 90-day plan for %s', async (ageBand) => {
    const provider = new DeterministicReportProvider();
    const output = await provider.generate({ ...baseInput, ageBand });
    const plan = output.sections?.find(({ id }) => id === '90-day-plan');
    expect(plan?.bullets).toHaveLength(3);
    expect(plan?.body).toContain(plan?.bullets?.[0] ?? '');
  });

  it('explains equal score ties in the score pattern', async () => {
    const provider = new DeterministicReportProvider();
    const output = await provider.generate({ ...baseInput, ranking: [
      { dimension: 'R', score: 4, rank: 1 }, { dimension: 'I', score: 4, rank: 2 },
      { dimension: 'A', score: 4, rank: 3 }, { dimension: 'S', score: 3, rank: 4 },
      { dimension: 'E', score: 2, rank: 5 }, { dimension: 'C', score: 1, rank: 6 },
    ] });
    expect(output.sections?.find(({ id }) => id === 'score-pattern')?.body).toContain('امتیاز یکسان');
  });
  it('changes age guidance for the selected age band', async () => {
    const provider = new DeterministicReportProvider();
    const younger = await provider.generate({ ...baseInput, ageBand: '7-10' });
    const older = await provider.generate({ ...baseInput, ageBand: '15-18' });

    expect(younger.sections?.[0].body).not.toBe(older.sections?.[0].body);
  });
});
