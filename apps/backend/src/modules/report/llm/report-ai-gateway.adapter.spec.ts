import { describe, expect, it, vi } from 'vitest';
import type { AiGatewayService } from '../../ai-gateway/ai-gateway.service.js';
import { ReportAiGatewayAdapter } from './report-ai-gateway.adapter.js';

describe('ReportAiGatewayAdapter', () => {
  it('sends only numeric scores and explicit scale metadata through the shared gateway', async () => {
    const generateText = vi.fn().mockResolvedValue({
      text: 'synthetic report',
      provider: 'avalai',
      model: 'gpt-6.1-terra',
      usage: { inputTokens: 10, outputTokens: 20, totalTokens: 30 },
      latencyMs: 120,
      attempts: 1,
      failoverUsed: false,
      failoverReason: null,
      correlationId: 'synthetic-correlation',
      estimatedCostUsd: null,
    });
    const adapter = new ReportAiGatewayAdapter({ generateText } as unknown as AiGatewayService);
    const result = await adapter.generate({
      assessmentId: 'must-not-be-sent',
      scores: { R: 4.2 },
      algorithmVersion: 'riasec-v1.0.0',
      scoreScale: { minimum: 1, maximum: 5, aggregation: 'mean' },
      ageBand: '15-18',
    });

    expect(result).toEqual({ text: 'synthetic report', model: 'gpt-6.1-terra', tokensUsed: 30 });
    const request = generateText.mock.calls[0][0];
    expect(request.task).toBe('report.generate');
    expect(request.dataClassification).toBe('internal');
    expect(JSON.stringify(request)).not.toContain('must-not-be-sent');
    const reportInput = JSON.parse(request.messages[1].content);
    expect(reportInput.scoreScale).toEqual({ minimum: 1, maximum: 5, aggregation: 'mean' });
    expect(reportInput.algorithmVersion).toBe('riasec-v1.0.0');
    expect(reportInput).not.toHaveProperty('labels');
  });
});
