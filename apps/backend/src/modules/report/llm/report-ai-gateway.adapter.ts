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
            'You are a career-path report writer. You receive ONLY numeric scores and labels — never free text or direct identifiers. ' +
            'Write a concise, encouraging report in Persian (fa-IR). Do NOT diagnose, do NOT guarantee success, ' +
            'do NOT give clinical advice. Include a disclaimer.',
        },
        {
          role: 'user',
          content: JSON.stringify({
            scores: input.scores,
            labels: input.labels,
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
