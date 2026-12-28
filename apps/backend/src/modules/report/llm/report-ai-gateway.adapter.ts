import type { LlmProvider, LlmReportInput, LlmReportOutput } from './llm.provider.js';
import type { AiGatewayService } from '../../ai-gateway/ai-gateway.service.js';

export class ReportAiGatewayAdapter implements LlmProvider {
  constructor(private readonly gateway: AiGatewayService) {}

  async generate(input: LlmReportInput): Promise<LlmReportOutput> {
    const result = await this.gateway.generateText({
      task: 'report.generate',
      capability: 'text.generate',
      locale: 'fa',
      dataClassification: 'internal',
      temperature: 0.4,
      messages: [
        {
          role: 'system',
          content:
            'You are a career-path report writer. You receive numeric RIASEC interest scores only. ' +
            'Each score is the mean of Likert answers on a 1-to-5 scale; no categorical labels or population norms are provided. ' +
            'Do not invent levels, percentiles, standardized scores, or population comparisons. Describe only cautious relative patterns ' +
            'within this assessment. Write a concise, encouraging report in Persian (fa-IR). Do NOT diagnose, do NOT guarantee success, ' +
            'do NOT give clinical advice. Include a disclaimer.',
        },
        {
          role: 'user',
          content: JSON.stringify({
            scores: input.scores,
            algorithmVersion: input.algorithmVersion,
            scoreScale: input.scoreScale,
            ageBand: input.ageBand,
            locale: 'fa-IR',
          }),
        },
      ],
    });

    return {
      text: result.text,
      model: result.model,
      tokensUsed: result.usage.totalTokens,
    };
  }
}
