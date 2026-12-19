import type { Locale } from '@/i18n/config';
import { CONSTELLATION_JOB_TITLES } from './constellation-translation-data';
import { CONSTELLATION_SKILL_LABELS } from './constellation-skill-translation-data';

export type ConstellationLocale = Locale;

export type LocalizedText = Partial<Record<ConstellationLocale, string>>;

export type ConstellationTranslationEntry = {
  title: LocalizedText;
  skills: Record<string, LocalizedText>;
};

export type ConstellationUiLabels = {
  demand: {
    HIGH: string;
    MID: string;
    LOW: string;
  };
  iq: {
    HIGH: string;
    MID: string;
    LOW: string;
  };
  riasec: Record<string, string>;
  close: string;
  skills: string;
  personality: string;
  demandTitle: string;
  iqTitle: string;
};

export const CONSTELLATION_UI_LABELS: Record<ConstellationLocale, ConstellationUiLabels> = {
  fa: {
    demand: { HIGH: 'تقاضای بالا', MID: 'تقاضای متوسط', LOW: 'تقاضای کم' },
    iq: { HIGH: 'بالا', MID: 'متوسط', LOW: 'پایین' },
    riasec: {
      R: 'واقع‌گرا',
      I: 'جستجوگر',
      A: 'هنری',
      S: 'اجتماعی',
      E: 'متهور',
      C: 'منظم',
    },
    close: 'بستن',
    skills: 'مهارت‌ها',
    personality: 'تیپ شخصیتی',
    demandTitle: 'تقاضای بازار',
    iqTitle: 'سطح توانایی',
  },
  en: {
    demand: { HIGH: 'High demand', MID: 'Medium demand', LOW: 'Low demand' },
    iq: { HIGH: 'High', MID: 'Medium', LOW: 'Low' },
    riasec: {
      R: 'Realistic',
      I: 'Investigative',
      A: 'Artistic',
      S: 'Social',
      E: 'Enterprising',
      C: 'Conventional',
    },
    close: 'Close',
    skills: 'Skills',
    personality: 'Personality type',
    demandTitle: 'Market demand',
    iqTitle: 'Ability level',
  },
  ar: {
    demand: { HIGH: 'طلب مرتفع', MID: 'طلب متوسط', LOW: 'طلب منخفض' },
    iq: { HIGH: 'مرتفع', MID: 'متوسط', LOW: 'منخفض' },
    riasec: {
      R: 'واقعي',
      I: 'استقصائي',
      A: 'فني',
      S: 'اجتماعي',
      E: 'مبادر',
      C: 'تقليدي',
    },
    close: 'إغلاق',
    skills: 'المهارات',
    personality: 'النمط الشخصي',
    demandTitle: 'طلب السوق',
    iqTitle: 'مستوى القدرة',
  },
  zh: {
    demand: { HIGH: '需求高', MID: '需求中等', LOW: '需求低' },
    iq: { HIGH: '高', MID: '中', LOW: '低' },
    riasec: {
      R: '现实型',
      I: '研究型',
      A: '艺术型',
      S: '社会型',
      E: '企业型',
      C: '常规型',
    },
    close: '关闭',
    skills: '技能',
    personality: '人格类型',
    demandTitle: '市场需求',
    iqTitle: '能力水平',
  },
};

/**
 * Translation registry keyed by immutable job IDs.
 *
 * Job data remains the source of truth. This registry only provides
 * locale-specific presentation strings and must never modify star data,
 * IDs, scores, positions, colors, or geometry.
 *
 * Job and skill entries are added in the subsequent data-translation patch.
 */
export const CONSTELLATION_TRANSLATIONS: Record<
  string,
  ConstellationTranslationEntry
> = {};

export function getConstellationJobTitle(
  id: string,
  sourceTitle: string,
  locale: ConstellationLocale,
): string {
  if (locale === 'fa') return sourceTitle;

  return (
    CONSTELLATION_JOB_TITLES[id]?.[locale] ??
    CONSTELLATION_TRANSLATIONS[id]?.title[locale] ??
    sourceTitle
  );
}

export function getConstellationSkillLabel(
  skill: string,
  locale: ConstellationLocale,
): string {
  if (locale === 'fa') return skill;

  return (
    CONSTELLATION_SKILL_LABELS[skill]?.[locale] ??
    CONSTELLATION_TRANSLATIONS.__skills?.skills[skill]?.[locale] ??
    skill
  );
}

export function getConstellationUiLabels(
  locale: ConstellationLocale,
): ConstellationUiLabels {
  return CONSTELLATION_UI_LABELS[locale] ?? CONSTELLATION_UI_LABELS.fa;
}

export function getConstellationPersonalityLabel(
  code: string,
  locale: ConstellationLocale,
): string {
  const labels = getConstellationUiLabels(locale).riasec;

  return code
    .split('')
    .map((character) => labels[character] ?? character)
    .join(' - ');
}