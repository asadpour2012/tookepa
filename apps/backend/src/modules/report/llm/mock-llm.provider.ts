import { Injectable, Logger } from '@nestjs/common';
import type { LlmProvider, LlmReportInput, LlmReportOutput } from './llm.provider.js';

/**
 * MockLlmProvider — فقط برای dev. تصمیم ۱۰: کش در ReportService، نه اینجا.
 * خروجی قطعی، بدون شبکه، برای تست‌های integration.
 */
@Injectable()
export class MockLlmProvider implements LlmProvider {
  private readonly logger = new Logger(MockLlmProvider.name);

  async generate(input: LlmReportInput): Promise<LlmReportOutput> {
    this.logger.log(`MockLlmProvider.generate(assessmentId=${input.assessmentId})`);
    const top = Object.entries(input.scores)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 2)
      .map(([dim, score]) => `${dim}=${score}`)
      .join(', ');

    return {
      text:
        `[MOCK REPORT — dev only]\n` +
        `گزارش مسیرسنجی برای ارزیابی ${input.assessmentId}.\n` +
        `ابعاد برتر: ${top}.\n` +
        `این یک گزارش آزمایشی است و مبنای تصمیم‌گیری واقعی نیست.\n` +
        `(سلب مسئولیت: این ابزار آموزشی است و نه ارزیابی روان‌شناختی معتبر — Section 15-2.)`,
      model: 'mock-v1',
      tokensUsed: 0,
    };
  }
}