/**
 * LlmProvider — اینترفیس انتزاعی (اصل معماری ۲ + خط قرمز ۲۱).
 * هرگز کد را به یک واسط LLM گره نزن؛ همیشه از طریق LLM_PROVIDER token.
 *
 * فقط میانگین عددی پاسخ‌های علاقه‌سنجی در مقیاس ۱ تا ۵ ارسال می‌شود؛
 * تا زمان وجود هنجار معتبر، هیچ برچسب سطح یا percentile ساخته نمی‌شود.
 */
export const LLM_PROVIDER = Symbol('LLM_PROVIDER');

export interface LlmReportInput {
  assessmentId: string;
  scores: Record<string, number>;
  algorithmVersion: string;
  scoreScale: {
    minimum: 1;
    maximum: 5;
    aggregation: 'mean';
  };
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
