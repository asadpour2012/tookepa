import type { ReportLocale } from './llm.provider.js';

const SUPPORTED_LOCALES: readonly ReportLocale[] = ['fa', 'en', 'ar', 'zh'];

export function normalizeReportLocale(acceptLanguage?: string | string[]): ReportLocale {
  const header = Array.isArray(acceptLanguage) ? acceptLanguage[0] : acceptLanguage;
  if (!header) return 'fa';

  for (const candidate of header.split(',')) {
    const language = candidate.trim().split(';')[0].split('-')[0].toLowerCase();
    if (SUPPORTED_LOCALES.includes(language as ReportLocale)) {
      return language as ReportLocale;
    }
  }
  return 'fa';
}
