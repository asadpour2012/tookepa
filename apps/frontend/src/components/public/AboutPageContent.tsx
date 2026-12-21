'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useLocale } from '@/i18n/LocaleProvider';

export function AboutPageContent() {
  const { t, direction, locale } = useLocale();
  const [galaxyParticles, setGalaxyParticles] = useState<
    Array<{
      left: number;
      top: number;
      size: number;
      duration: number;
      delay: number;
      opacity: number;
    }>
  >([]);

  useEffect(() => {
    setGalaxyParticles(
      Array.from({ length: 90 }, () => ({
        left: Math.random() * 100,
        top: Math.random() * 100,
        size: Math.random() > 0.82 ? 2 : 1,
        duration: 7 + Math.random() * 13,
        delay: -Math.random() * 15,
        opacity: 0.3 + Math.random() * 0.55,
      })),
    );
  }, []);

  const stages = [
    ['stage1Title', 'stage1Description'],
    ['stage2Title', 'stage2Description'],
    ['stage3Title', 'stage3Description'],
    ['stage4Title', 'stage4Description'],
  ] as const;

  const principles = [
    ['principle1Title', 'principle1Description'],
    ['principle2Title', 'principle2Description'],
    ['principle3Title', 'principle3Description'],
  ] as const;

  return (
    <main dir={direction} className="m-0 p-0">
      <section className="relative isolate m-0 box-border flex h-[100svh] min-h-[100svh] w-full items-center justify-center overflow-hidden bg-[#17102c] px-4 text-white">
        <div className="tk-about-hero-light pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_15%_20%,rgba(124,58,237,0.32),transparent_45%),radial-gradient(ellipse_at_85%_75%,rgba(192,38,211,0.24),transparent_45%)]" />
        <div className="tk-about-hero-orb tk-about-hero-orb--left pointer-events-none absolute -left-32 top-10 h-80 w-80 rounded-full bg-violet-600/20 blur-[100px]" />
        <div className="tk-about-hero-orb tk-about-hero-orb--right pointer-events-none absolute -right-32 bottom-0 h-80 w-80 rounded-full bg-fuchsia-500/20 blur-[100px]" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          {galaxyParticles.map((particle, index) => (
            <span
              key={index}
              className="tk-about-galaxy-particle"
              style={{
                left: `${particle.left}%`,
                top: `${particle.top}%`,
                width: `${particle.size}px`,
                height: `${particle.size}px`,
                opacity: particle.opacity,
                animationDuration: `${particle.duration}s`,
                animationDelay: `${particle.delay}s`,
              }}
            />
          ))}
        </div>
        <div className="container relative z-10 mx-auto px-4">
          <div className="mx-auto max-w-4xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-purple-200/20 bg-white/[0.08] px-5 py-2 text-xs font-bold text-purple-100 backdrop-blur-xl">
              <span aria-hidden="true" className="text-fuchsia-300">✦</span>
              {t('about', 'heroBadge')}
            </span>
            <h1 className="mt-8 text-4xl font-black leading-[1.6] sm:text-5xl lg:text-6xl">
              {t('about', 'heroTitleLead')}
              <span className="mt-3 p-2 block bg-gradient-to-l from-fuchsia-300 via-purple-200 to-indigo-300 bg-clip-text text-transparent">
                {t('about', 'heroTitleHighlight')}
              </span>
            </h1>
            <p className="mx-auto mt-7 max-w-3xl text-base leading-9 text-purple-100/80 sm:text-lg sm:leading-10">
              {t('about', 'heroDescription')}
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link href="/login" className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-l from-fuchsia-600 to-purple-700 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-purple-950/30 transition hover:-translate-y-0.5 hover:brightness-110">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-[18px] w-[18px]" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z" />
                  <path d="m19 14 1.1 2.9L23 18l-2.9 1.1L19 22l-1.1-2.9L15 18l2.9-1.1L19 14Z" />
                </svg>
                {t('about', 'startCta')}
              </Link>
              <Link href="/pricing" className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-7 py-3.5 text-sm font-bold text-white transition hover:bg-white/10">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-[18px] w-[18px]" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3.4 13.4a2 2 0 0 1 0-2.8l7.2-7.2A2 2 0 0 1 12 2.8h7.2a2 2 0 0 1 2 2V12a2 2 0 0 1-.6 1.4Z" />
                  <circle cx="16.5" cy="7.5" r="1.2" />
                </svg>
                {t('about', 'pricingCta')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 sm:py-24">
        <div className="container mx-auto px-4">
          <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div>
              <span className="text-xs font-extrabold text-purple-700">{t('about', 'whatLabel')}</span>
              <h2 className="mt-4 text-3xl font-black leading-relaxed text-slate-900 sm:text-4xl">{t('about', 'whatTitle')}</h2>
              <p className="mt-6 text-sm leading-9 text-slate-600 sm:text-base">{t('about', 'whatP1')}</p>
              <p className="mt-4 text-sm leading-9 text-slate-600 sm:text-base">{t('about', 'whatP2')}</p>
            </div>
            <div className="relative overflow-hidden rounded-[2rem] border border-purple-100 bg-gradient-to-br from-violet-50 via-white to-fuchsia-50 p-7 shadow-[0_20px_60px_rgba(46,30,90,0.08)] sm:p-10">
              <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-purple-200/40 blur-3xl" />
              <div className="relative space-y-5">
                {stages.map(([titleKey, descriptionKey], index) => (
                  <div key={titleKey} className="flex items-center gap-4 rounded-2xl border border-white bg-white/85 p-4 shadow-sm">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-100 to-fuchsia-100 text-sm font-black text-purple-800">
                      {new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false }).format(index + 1)}
                    </span>
                    <div>
                      <h3 className="font-black text-slate-900">{t('about', titleKey)}</h3>
                      <p className="mt-1 text-xs leading-6 text-slate-600 sm:text-sm">{t('about', descriptionKey)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-20 sm:py-24">
        <div className="container mx-auto px-4">
          <header className="mx-auto mb-12 max-w-3xl text-center">
            <span className="text-xs font-extrabold text-purple-700">{t('about', 'principlesLabel')}</span>
            <h2 className="mt-4 text-3xl font-black leading-relaxed text-slate-900 sm:text-4xl">{t('about', 'principlesTitle')}</h2>
            <p className="mt-4 text-sm leading-8 text-slate-600 sm:text-base">{t('about', 'principlesDescription')}</p>
          </header>
          <div className="mx-auto grid max-w-6xl gap-5 md:grid-cols-3">
            {principles.map(([titleKey, descriptionKey], index) => (
              <article key={titleKey} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg sm:p-7">
                <span className="inline-flex rounded-xl bg-purple-50 px-3 py-2 font-mono text-sm font-black text-purple-700">
                  {new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false }).format(index + 1)}
                </span>
                <h3 className="mt-5 text-lg font-black text-slate-900">{t('about', titleKey)}</h3>
                <p className="mt-3 text-sm leading-8 text-slate-600">{t('about', descriptionKey)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 sm:py-24">
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-5xl rounded-[2rem] border border-purple-100 bg-gradient-to-l from-purple-50 via-white to-fuchsia-50 p-7 text-center shadow-sm sm:p-12">
            <span className="text-xs font-extrabold text-purple-700">{t('about', 'visionLabel')}</span>
            <h2 className="mt-4 text-2xl font-black leading-relaxed text-slate-900 sm:text-3xl">{t('about', 'visionTitle')}</h2>
            <p className="mx-auto mt-5 max-w-3xl text-sm leading-9 text-slate-600 sm:text-base">{t('about', 'visionDescription')}</p>

            <Link href="/faq" className="mt-7 inline-flex items-center justify-center gap-2 rounded-full bg-purple-700 px-7 py-3.5 text-sm font-bold text-white transition hover:bg-purple-800">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-[18px] w-[18px]" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M9.6 9a2.5 2.5 0 1 1 4.2 1.8c-1.1 1-1.8 1.4-1.8 3" />
                <path d="M12 17.5h.01" />
              </svg>
              {t('about', 'faqCta')}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
