import type { ReportLocale } from './llm/llm.provider.js';

export class GenerateReportDto {
  assessmentId!: string;
}

export class ReportResponseDto {
  id!: string;
  assessmentId!: string;
  status!: 'PENDING' | 'GENERATED' | 'PAID' | 'FAILED';
  payload!: {
    schemaVersion: string;
    locale?: ReportLocale;
    text: string;
    sections?: Array<{
      id: string;
      title: string;
      body: string;
      bullets?: string[];
    }>;
    model: string;
    tokensUsed: number;
    scores: Record<string, number>;
    ranking?: Array<{ dimension: string; score: number; rank: number }>;
    hollandCode?: string;
    scoreScale: { minimum: 1; maximum: 5; aggregation: 'mean' };
    scoringAlgorithmVersion: string;
  };
  createdAt!: string;
}
