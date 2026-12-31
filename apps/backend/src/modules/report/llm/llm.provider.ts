/**
 * Report content provider contract.
 *
 * The report engine is independent from the conversational assistant. Providers
 * receive only validated assessment aggregates; never conversation history,
 * user identifiers, names, phone numbers, or specialist-routing state.
 */
export const REPORT_CONTENT_PROVIDER = Symbol('REPORT_CONTENT_PROVIDER');
// Backwards-compatible token alias for existing report providers.
export const LLM_PROVIDER = REPORT_CONTENT_PROVIDER;

export type ReportLocale = 'fa' | 'en' | 'ar' | 'zh';

export interface LlmReportInput {
  scores: { R: number; I: number; A: number; S: number; E: number; C: number };
  ranking: Array<{ dimension: string; score: number; rank: number }>;
  hollandCode: string;
  algorithmVersion: string;
  scoreScale: {
    minimum: 1;
    maximum: 5;
    aggregation: 'mean';
  };
  ageBand: '7-10' | '11-14' | '15-18';
  locale: ReportLocale;
}

export interface ReportContentSection {
  id: string;
  title: string;
  body: string;
  bullets?: string[];
}

export interface LlmReportOutput {
  text: string;
  model: string;
  tokensUsed: number;
  sections?: ReportContentSection[];
}

export interface LlmProvider {
  generate(input: LlmReportInput): Promise<LlmReportOutput>;
}
