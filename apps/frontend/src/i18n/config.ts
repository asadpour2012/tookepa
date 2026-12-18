export const locales = ['fa', 'en', 'ar', 'zh'] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'fa';

export const localeDirections: Record<Locale, 'rtl' | 'ltr'> = {
  fa: 'rtl',
  en: 'ltr',
  ar: 'rtl',
  zh: 'ltr',
};

export const localeLabels: Record<Locale, string> = {
  fa: 'فارسی',
  en: 'English',
  ar: 'العربية',
  zh: '中文',
};

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export function getLocaleDirection(locale: Locale): 'rtl' | 'ltr' {
  return localeDirections[locale];
}

export function getLocaleLabel(locale: Locale): string {
  return localeLabels[locale];
}
