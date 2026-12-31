import type { ReportLocale } from './llm.provider.js';

const SUPPORTED_LOCALES: readonly ReportLocale[] = ['fa', 'en', 'ar', 'zh'];

export function normalizeReportLocale(acceptLanguage?: string | string[]): ReportLocale {
  const header = Array.isArray(acceptLanguage) ? acceptLanguage.join(',') : acceptLanguage;
  if (!header) return 'fa';

  const candidates = header.split(',').map((part, index) => {
    const [tag, ...parameters] = part.trim().split(';');
    const qualityParameter = parameters.find((parameter) => parameter.trim().startsWith('q='));
    const quality = qualityParameter ? Number(qualityParameter.trim().slice(2)) : 1;
    return {
      language: tag.split('-')[0].toLowerCase(),
      quality: Number.isFinite(quality) && quality >= 0 && quality <= 1 ? quality : 0,
      index,
    };
  }).sort((left, right) => right.quality - left.quality || left.index - right.index);

  for (const candidate of candidates) {
    if (candidate.quality > 0 && SUPPORTED_LOCALES.includes(candidate.language as ReportLocale)) {
      return candidate.language as ReportLocale;
    }
  }
  return 'fa';
}
