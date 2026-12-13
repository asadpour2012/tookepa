import { Injectable, Logger } from '@nestjs/common';
import type { LlmProvider, LlmReportInput, LlmReportOutput } from './llm.provider.js';

/**
 * AvalAI LLM provider — تصمیم ۱۹ (واسط AvalAI با لایه انتزاعی قابل سوئیچ)
 * تصمیم ۲۰ (مدل میان‌رده برای تولید + قوی‌تر فقط برای بازبینی)
 * تصمیم ۲۱ (فقط نمرات عددی و برچسب‌ها — هرگز متن آزاد کودک)
 *
 * این کلاس هیچ‌گاه نباید مستقیم import شود — فقط از طریق LLM_PROVIDER token.
 */
@Injectable()
export class AvalAiLlmProvider implements LlmProvider {
  private readonly logger = new Logger(AvalAiLlmProvider.name);
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly model: string;

  constructor() {
    this.baseUrl = process.env.AVALAI_BASE_URL ?? 'https://api.avalai.ir/v1';
    this.apiKey = process.env.AVALAI_API_KEY ?? '';
    this.model = process.env.AVALAI_MODEL ?? 'gpt-4o-mini';

    if (!this.apiKey) {
      this.logger.warn(
        'AVALAI_API_KEY is empty — AvalAiLlmProvider will fail on generate(). Set it in .env (L111: .env hand-made, not via run.py).',
      );
    }
  }

  async generate(input: LlmReportInput): Promise<LlmReportOutput> {
    // تصمیم ۲۱: فقط نمرات و برچسب‌ها — متن آزاد کودک هرگز
    const payload = {
      model: this.model,
      messages: [
        {
          role: 'system',
          content:
            'You are a career-path report writer. You receive ONLY numeric scores and labels — never free text. ' +
            'Write a concise, encouraging report in Persian (fa-IR). Do NOT diagnose, do NOT guarantee success, ' +
            'do NOT give clinical advice (Section 15-1 red lines). Include a disclaimer.',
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
      temperature: 0.4,
    };

    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const body = await res.text();
      this.logger.error(`AvalAI failed: ${res.status} — ${body.slice(0, 200)}`);
      throw new Error(`AvalAI LLM error: ${res.status}`);
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { total_tokens?: number };
    };

    const text = json.choices?.[0]?.message?.content ?? '';
    if (!text) {
      throw new Error('AvalAI returned empty content');
    }

    return {
      text,
      model: this.model,
      tokensUsed: json.usage?.total_tokens ?? 0,
    };
  }
}