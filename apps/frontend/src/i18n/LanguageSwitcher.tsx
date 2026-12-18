'use client';

import { useLocale } from './LocaleProvider';
import { locales, localeLabels, type Locale } from './config';

export function LanguageSwitcher({
  className = '',
}: {
  className?: string;
}) {
  const { locale, setLocale, direction } = useLocale();

  return (
    <label
      className={`inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white ${className}`}
      dir={direction}
    >
      <span className="sr-only">Language</span>
      <select
        value={locale}
        onChange={(event) => setLocale(event.target.value as Locale)}
        className="min-w-20 cursor-pointer bg-transparent text-inherit outline-none"
        aria-label="Select language"
      >
        {locales.map((item) => (
          <option key={item} value={item} className="bg-[#24183f] text-white">
            {localeLabels[item]}
          </option>
        ))}
      </select>
    </label>
  );
}
