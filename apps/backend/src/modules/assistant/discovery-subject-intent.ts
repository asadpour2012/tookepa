import type { DiscoveryLocale } from '../discovery/domain/tookepa-ai.runtime.js';

export type DiscoverySubjectIntent = 'SELF' | 'OTHER' | 'UNKNOWN';

const SELF_PATTERNS: Record<DiscoveryLocale, string[]> = {
  fa: [
    'خودم', 'برای خودم', 'در مورد خودم', 'درباره خودم', 'راجع به خودم',
    'مربوط به خودم', 'شناخت خودم', 'خودشناسی', 'منظورم خودمم',
    'این گفتگو درباره منه', 'این گفت و گو درباره منه',
    'می خواهم خودم را بشناسم', 'میخوام خودمو بشناسم',
  ],
  en: [
    'myself', 'about me', 'about myself', 'for me', 'this is about me',
    'i am talking about myself', 'i want to understand myself',
  ],
  ar: [
    'نفسي', 'عن نفسي', 'بشأن نفسي', 'حول نفسي', 'هذا عني',
    'أريد فهم نفسي', 'أريد أن أفهم نفسي',
  ],
  zh: [
    '我自己', '关于我', '关于我自己', '为了我自己', '这次是关于我',
    '我想了解自己', '我想认识自己',
  ],
};

const OTHER_PATTERNS: Record<DiscoveryLocale, string[]> = {
  fa: [
    'فرد دیگری', 'شخص دیگری', 'کس دیگری', 'شخص دیگه', 'کس دیگه',
    'دوستم', 'پسرم', 'دخترم', 'فرزندم', 'بچه ام', 'کودکم',
    'همسرم', 'مادرم', 'پدرم', 'برادرم', 'خواهرم', 'یکی از نزدیکانم', 'یکی از اعضای خانواده', 'فردی دیگر', 'شخص ثالث',
    'برای دوستم', 'برای فرزندم', 'درباره دوستم', 'درباره فرزندم',
  ],
  en: [
    'someone else', 'another person', 'my friend', 'my son', 'my daughter',
    'my child', 'my spouse', 'my mother', 'my father', 'my brother', 'my sister',
    'for my friend', 'about my child',
  ],
  ar: [
    'شخص آخر', 'شخص آخر', 'شخص آخر', 'صديقي', 'صديقتي', 'ابني', 'ابنتي',
    'طفلي', 'زوجي', 'زوجتي', 'أمي', 'أبي', 'أخي', 'أختي',
  ],
  zh: [
    '其他人', '另一个人', '我的朋友', '我的儿子', '我的女儿',
    '我的孩子', '我的配偶', '我的母亲', '我的父亲', '我的兄弟', '我的姐妹',
  ],
};

const NEGATED_SELF_PATTERNS: Record<DiscoveryLocale, string[]> = {
  fa: ['برای خودم نیست', 'درباره خودم نیست', 'در مورد خودم نیست', 'موضوع من نیست'],
  en: ['not about me', 'not for myself', 'not myself'],
  ar: ['ليس عني', 'ليس لنفسي', 'لا يتعلق بي'],
  zh: ['不是关于我', '不是我自己', '不是为我自己'],
};

function normalize(locale: DiscoveryLocale, value: string): string {
  let normalized = value
    .normalize('NFKC')
    .toLocaleLowerCase()
    .replace(/[\u200c\u200d\u200e\u200f]/g, ' ')
    .replace(/[،؛؟?!.,:;()[\]{}"'`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (locale === 'fa') {
    normalized = normalized
      .replace(/[يى]/g, 'ی')
      .replace(/ك/g, 'ک')
      .replace(/می\s+خواهم/g, 'می خواهم');
  }
  if (locale === 'ar') {
    normalized = normalized.replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي');
  }
  return normalized;
}

/**
 * Conservative local fallback for the subject-selection gate.
 * This is not a general semantic model: ambiguous or unsupported wording
 * remains UNKNOWN and must not advance the Discovery state.
 */
export function resolveDiscoverySubjectIntent(
  locale: DiscoveryLocale,
  value: string,
): DiscoverySubjectIntent {
  const normalized = normalize(locale, value);
  if (!normalized) return 'UNKNOWN';

  const negatedSelf = NEGATED_SELF_PATTERNS[locale].some((pattern) =>
    normalized.includes(normalize(locale, pattern)),
  );
  if (negatedSelf) return 'OTHER';

  const hasOther = OTHER_PATTERNS[locale].some((pattern) =>
    normalized.includes(normalize(locale, pattern)),
  );
  const hasSelf = SELF_PATTERNS[locale].some((pattern) =>
    normalized.includes(normalize(locale, pattern)),
  );

  // Mixed self/third-party references are ambiguous, not proof of either intent.
  if (hasSelf && hasOther) return 'UNKNOWN';
  if (hasOther) return 'OTHER';
  return hasSelf ? 'SELF' : 'UNKNOWN';
}
