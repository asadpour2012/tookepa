'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useLocale } from './LocaleProvider';
import { locales, localeLabels, type Locale } from './config';

export function LanguageSwitcher({
  className = '',
}: {
  className?: string;
}) {
  const { locale, setLocale, direction } = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const languageLabel =
    locale === 'fa'
      ? 'تغییر زبان'
      : locale === 'ar'
        ? 'تغيير اللغة'
        : locale === 'zh'
          ? '切换语言'
          : 'Change language';

  return (
    <div
      ref={containerRef}
      className={`relative inline-flex ${className}`}
      dir={direction}
    >
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white/75 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
        aria-label={languageLabel}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-controls={menuId}
      >
        <svg
          className="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 5h11" />
          <path d="M9.5 3v2c0 5-2.5 8.5-6 10" />
          <path d="M6 9c1.2 2.2 3.2 4 5.5 5" />
          <path d="m13 20 4-10 4 10" />
          <path d="M14.5 17h5" />
        </svg>
      </button>

      {isOpen && (
        <div
          id={menuId}
          role="menu"
          aria-label={languageLabel}
          className="absolute end-0 top-full z-[60] mt-2 min-w-36 overflow-hidden rounded-xl border border-white/10 bg-[#24183f]/98 p-1.5 shadow-xl shadow-black/25 backdrop-blur-xl"
        >
          {locales.map((item) => {
            const isActive = locale === item;

            return (
              <button
                key={item}
                type="button"
                role="menuitemradio"
                aria-checked={isActive}
                onClick={() => {
                  setLocale(item as Locale);
                  setIsOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-4 rounded-lg px-3 py-2.5 text-sm transition ${
                  isActive
                    ? 'text-white'
                    : 'text-white/70 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span>{localeLabels[item]}</span>
                {isActive && (
                  <svg
                    className="h-4 w-4 shrink-0 text-white"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m5 12 4 4L19 6" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
