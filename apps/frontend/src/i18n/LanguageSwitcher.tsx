'use client';

import { useEffect, useRef, useState } from 'react';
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
        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
        aria-label={languageLabel}
        aria-expanded={isOpen}
        aria-haspopup="menu"
      >
        <svg
          className="h-4 w-4"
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
        <>
          <span
            aria-hidden="true"
            className="absolute end-3 top-[calc(100%+4px)] z-[61] h-2 w-2 rotate-45 border-l border-t border-[#d4d8e0] bg-[#eef0f4]"
          />
          <div
          role="menu"
          aria-label={languageLabel}
          className="absolute end-0 top-full z-[60] mt-2 min-w-36 overflow-hidden rounded-md border border-[#d4d8e0] bg-[#eef0f4] p-1.5 text-[#202633] shadow-md"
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
                className={`flex w-full items-center justify-between gap-4 rounded px-3 py-2.5 text-xs transition ${
                  isActive
                    ? 'bg-white font-semibold text-[#202633]'
                    : 'text-[#303846] hover:bg-white hover:text-[#202633]'
                }`}
              >
                <span>{localeLabels[item]}</span>
                {isActive && (
                  <svg
                    className="h-4 w-4 shrink-0 text-[#0862d9]"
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
        </>
      )}
    </div>
  );
}
