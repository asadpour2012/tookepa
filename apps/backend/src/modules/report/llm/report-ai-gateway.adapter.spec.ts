import { describe, expect, it, vi } from 'vitest';
import type { AiGatewayService } from '../../ai-gateway/ai-gateway.service.js';
import { ReportAiGatewayAdapter } from './report-ai-gateway.adapter.js';

describe('ReportAiGatewayAdapter', () => {
  it('sends only minimized numeric scores, labels and age band through the shared gateway', async () => {
    const generateText = vi.fn().mockResolvedValue({
      text: 'synthetic report',
      provider: 'avalai',
      model: 'gpt-6.1-terra',
      usage: { inputTokens: 10, outputTokens: 20, totalTokens: 30 },
      usageReported: true,
      latencyMs: 120,
      attempts: 1,
      failoverUsed: false,
      failoverReason: null,
      usageReported: true,
      correlationId: 'synthetic-correlation',
      estimatedCostUsd: null,
    });
    const adapter = new ReportAiGatewayAdapter({ generateText } as unknown as AiGatewayService);
    const result = await adapter.generate({
      assessmentId: 'must-not-be-sent',
      scores: { interest: 72 },
      labels: { interest: ['HIGH'] },
      ageBand: '15-18',
    });

    expect(result).toEqual({ text: 'synthetic report', model: 'gpt-6.1-terra', tokensUsed: 30 });
    const request = generateText.mock.calls[0][0];
    expect(request.task).toBe('report.generate');
    expect(request.dataClassification).toBe('internal');
    expect(JSON.stringify(request)).not.toContain('must-not-be-sent');
  });
});
