import type { Locale } from './config';

export function formatDigits(value: string | number, locale: Locale): string {
  const localizedDigits = Array.from({ length: 10 }, (_, digit) =>
    new Intl.NumberFormat(locale, { useGrouping: false }).format(digit),
  );

  return String(value).replace(/[0-9\u06F0-\u06F9\u0660-\u0669]/g, (character) => {
    const code = character.charCodeAt(0);
    const digit =
      code >= 0x06f0 && code <= 0x06f9
        ? code - 0x06f0
        : code >= 0x0660 && code <= 0x0669
          ? code - 0x0660
          : code - 0x30;

    return localizedDigits[digit];
  });
}

export function formatNumber(
  value: number,
  locale: Locale,
  options?: Intl.NumberFormatOptions,
) {
  return new Intl.NumberFormat(locale, options).format(value);
}

export function formatDate(
  value: Date | string | number,
  locale: Locale,
  options?: Intl.DateTimeFormatOptions,
) {
  return new Intl.DateTimeFormat(locale, options).format(new Date(value));
}
