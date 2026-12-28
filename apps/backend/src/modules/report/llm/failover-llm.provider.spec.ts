import { describe, expect, it, vi } from 'vitest';
import type { LlmProvider, LlmReportInput, LlmReportOutput } from './llm.provider.js';
import { FailoverLlmProvider } from './failover-llm.provider.js';
import { LlmProviderError } from './llm-provider.error.js';

const input: LlmReportInput = {
  assessmentId: 'synthetic-assessment',
  scores: { R: 4.2 },
  algorithmVersion: 'riasec-v1.0.0',
  scoreScale: { minimum: 1, maximum: 5, aggregation: 'mean' },
  ageBand: '15-18',
};

const output: LlmReportOutput = {
  text: 'synthetic report',
  model: 'gpt-6.1-terra',
  tokensUsed: 12,
};

describe('FailoverLlmProvider', () => {
  it('uses the secondary provider after an eligible primary failure', async () => {
    const primary: LlmProvider = {
      generate: vi.fn().mockRejectedValue(
        new LlmProviderError('temporary outage', 'avalai', 'unavailable', 503),
      ),
    };
    const secondary: LlmProvider = {
      generate: vi.fn().mockResolvedValue(output),
    };
    const provider = new FailoverLlmProvider(
      'avalai',
      primary,
      'gapgpt',
      secondary,
      true,
    );

    await expect(provider.generate(input)).resolves.toEqual(output);
    expect(primary.generate).toHaveBeenCalledOnce();
    expect(secondary.generate).toHaveBeenCalledOnce();
  });

  it('does not use the secondary provider for authentication failures', async () => {
    const primary: LlmProvider = {
      generate: vi.fn().mockRejectedValue(
        new LlmProviderError('invalid credentials', 'avalai', 'authentication', 401),
      ),
    };
    const secondary: LlmProvider = {
      generate: vi.fn().mockResolvedValue(output),
    };
    const provider = new FailoverLlmProvider(
      'avalai',
      primary,
      'gapgpt',
      secondary,
      true,
    );

    await expect(provider.generate(input)).rejects.toMatchObject({
      kind: 'authentication',
    });
    expect(secondary.generate).not.toHaveBeenCalled();
  });

  it('does not fail over when the feature is disabled', async () => {
    const primary: LlmProvider = {
      generate: vi.fn().mockRejectedValue(
        new LlmProviderError('temporary outage', 'avalai', 'unavailable', 503),
      ),
    };
    const secondary: LlmProvider = {
      generate: vi.fn().mockResolvedValue(output),
    };
    const provider = new FailoverLlmProvider(
      'avalai',
      primary,
      'gapgpt',
      secondary,
      false,
    );

    await expect(provider.generate(input)).rejects.toMatchObject({
      kind: 'unavailable',
    });
    expect(secondary.generate).not.toHaveBeenCalled();
  });
});
