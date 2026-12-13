/**
 * LlmProvider — اینترفیس انتزاعی (اصل معماری ۲ + خط قرمز ۲۱).
 * هرگز کد را به یک واسط LLM گره نزن؛ همیشه از طریق LLM_PROVIDER token.
 *
 * تصمیم ۲۱: فقط نمرات عددی و برچسب‌ها — هرگز متن آزاد کودک.
 */
export const LLM_PROVIDER = Symbol('LLM_PROVIDER');

export interface LlmReportInput {
  assessmentId: string;
  scores: Record<string, number>;
  labels: Record<string, string[]>;
  ageBand: '7-10' | '11-14' | '15-18';
}

export interface LlmReportOutput {
  text: string;
  model: string;
  tokensUsed: number;
}

export interface LlmProvider {
  generate(input: LlmReportInput): Promise<LlmReportOutput>;
}