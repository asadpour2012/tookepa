import { Injectable, Logger } from '@nestjs/common';
import type { LlmProvider, LlmReportInput, LlmReportOutput } from './llm.provider.js';
import { classifyProviderHttpError, LlmProviderError } from './llm-provider.error.js';

@Injectable()
export class AvalAiLlmProvider implements LlmProvider {
  private readonly logger = new Logger(AvalAiLlmProvider.name);
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly model: string;
  private readonly timeoutMs: number;

  constructor() {
    this.baseUrl = process.env.AVALAI_BASE_URL ?? 'https://api.avalai.ir/v1';
    this.apiKey = process.env.AVALAI_API_KEY ?? '';
    this.model = process.env.AVALAI_MODEL ?? 'gpt-6.1-terra';
    const configuredTimeout = Number(process.env.REPORT_PROVIDER_REQUEST_TIMEOUT_MS ?? 30_000);
    this.timeoutMs =
      Number.isFinite(configuredTimeout) && configuredTimeout > 0
        ? configuredTimeout
        : 30_000;
  }

  async generate(input: LlmReportInput): Promise<LlmReportOutput> {
    const language = { fa: 'Persian (fa-IR)', en: 'English (en)', ar: 'Arabic (ar)', zh: 'Simplified Chinese (zh)' }[input.locale];
    if (!this.apiKey) {
      throw new LlmProviderError(
        'AVALAI_API_KEY is not configured',
        'avalai',
        'authentication',
      );
    }

    const payload = {
      model: this.model,
      messages: [
        {
          role: 'system',
          content:
            'You are a career-path report writer. You receive numeric RIASEC interest scores only. ' +
            'Each score is the mean of Likert answers on a 1-to-5 scale; no categorical labels or population norms are provided. ' +
            'Do not invent levels, percentiles, standardized scores, or population comparisons. Describe only cautious relative patterns ' +
            'within this assessment. Write a concise, encouraging report in ' + language + '. Do NOT diagnose, do NOT guarantee success, ' +
            'do NOT give clinical advice (Section 15-1 red lines). Include a disclaimer.',
        },
        {
          role: 'user',
          content: JSON.stringify({
            scores: input.scores,
            ranking: input.ranking,
            hollandCode: input.hollandCode,
            algorithmVersion: input.algorithmVersion,
            scoreScale: input.scoreScale,
            ageBand: input.ageBand,
            locale: input.locale,
          }),
        },
      ],
      temperature: 0.4,
    };

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      const timedOut =
        error instanceof Error &&
        (error.name === 'TimeoutError' || error.name === 'AbortError');
      throw new LlmProviderError(
        timedOut ? 'AvalAI request timed out' : 'AvalAI network request failed',
        'avalai',
        timedOut ? 'timeout' : 'network',
      );
    }

    if (!response.ok) {
      let providerCode: string | undefined;
      try {
        const body = (await response.json()) as {
          error?: { code?: string; type?: string };
        };
        providerCode = body.error?.code ?? body.error?.type;
      } catch {
        // Never log provider response bodies; they may contain sensitive content.
      }
      const error = classifyProviderHttpError('avalai', response.status, providerCode);
      this.logger.warn(
        `AvalAI request failed: status=${response.status} kind=${error.kind}`,
      );
      throw error;
    }

    let json: {
      model?: string;
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { total_tokens?: number };
    };
    try {
      json = (await response.json()) as typeof json;
    } catch {
      throw new LlmProviderError(
        'AvalAI returned an unreadable response',
        'avalai',
        'invalid_response',
        response.status,
      );
    }

    const text = json.choices?.[0]?.message?.content ?? '';
    if (!text) {
      throw new LlmProviderError(
        'AvalAI returned empty content',
        'avalai',
        'invalid_response',
        response.status,
      );
    }

    return {
      text,
      model: json.model ?? this.model,
      tokensUsed: json.usage?.total_tokens ?? 0,
    };
  }
}
