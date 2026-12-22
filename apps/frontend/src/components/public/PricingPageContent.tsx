'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useLocale } from '@/i18n/LocaleProvider';

export function PricingPageContent() {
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

  const plannedPriceRange = `${new Intl.NumberFormat(locale).format(199)}–${new Intl.NumberFormat(locale).format(349)}`;
  const freeFeatures = ['freeFeature1', 'freeFeature2', 'freeFeature3'] as const;
  const paidFeatures = ['paidFeature1', 'paidFeature2', 'paidFeature3'] as const;
  const futureServices = [
    ['future1Title', 'future1Description'],
    ['future2Title', 'future2Description'],
  ] as const;
  const pricingFaqs = [
    ['priceQ1', 'priceA1'],
    ['priceQ2', 'priceA2'],
    ['priceQ3', 'priceA3'],
    ['priceQ4', 'priceA4'],
    ['priceQ5', 'priceA5'],
  ] as const;

  return (
    <main dir={direction} className="m-0 bg-white p-0">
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
              {t('pricing', 'heroBadge')}
            </span>
            <h1 className="mt-8 text-4xl font-black leading-[1.6] sm:text-5xl lg:text-6xl">
              {t('pricing', 'heroTitleLead')}
              <span className="mt-3 block bg-gradient-to-l from-fuchsia-300 via-purple-200 to-indigo-300 bg-clip-text p-2 text-transparent">
                {t('pricing', 'heroTitleHighlight')}
              </span>
            </h1>
            <p className="mx-auto mt-7 max-w-3xl text-base leading-9 text-purple-100/80 sm:text-lg sm:leading-10">
              {t('pricing', 'heroDescription')}
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link href="/login" className="inline-flex min-h-12 items-center justify-center rounded-full bg-gradient-to-l from-fuchsia-600 to-purple-700 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-purple-950/30 transition hover:-translate-y-0.5 hover:brightness-110">
                {t('pricing', 'startCta')}
              </Link>
              <Link href="/faq" className="inline-flex min-h-12 items-center justify-center rounded-full border border-purple-200/30 bg-white/[0.08] px-7 py-3.5 text-sm font-bold text-white backdrop-blur-xl transition hover:bg-white/[0.16]">
                {t('pricing', 'faqCta')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white px-4 py-20 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{t('pricing', 'servicesTitle')}</h2>
            <p className="mt-4 leading-8 text-slate-600">{t('pricing', 'servicesDescription')}</p>
          </div>
          <div className="mx-auto grid max-w-4xl gap-7 md:grid-cols-2">
            <article className="flex flex-col rounded-3xl border border-emerald-200 bg-white p-7 shadow-sm sm:p-8">
              <div className="flex items-center justify-between gap-3">
                <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-bold text-emerald-700">{t('pricing', 'freeBadge')}</span>
                <span className="text-sm text-slate-500">{t('pricing', 'freeMeta')}</span>
              </div>
              <h3 className="mt-7 text-2xl font-extrabold text-slate-900">{t('pricing', 'freeTitle')}</h3>
              <p className="mt-3 min-h-14 leading-7 text-slate-600">{t('pricing', 'freeDescription')}</p>
              <div className="my-7 border-y border-slate-100 py-6">
                <div className="text-3xl font-extrabold text-emerald-700">{t('pricing', 'freePrice')}</div>
                <p className="mt-2 text-sm text-slate-500">{t('pricing', 'freePriceDescription')}</p>
              </div>
              <ul className="flex-1 space-y-4 text-sm leading-7 text-slate-700">
                {freeFeatures.map((key) => <li key={key} className="flex gap-3"><span className="font-bold text-emerald-600">✓</span>{t('pricing', key)}</li>)}
              </ul>
              <Link href="/login" className="mt-8 inline-flex min-h-12 items-center justify-center rounded-xl border border-emerald-600 px-5 py-3 font-bold text-emerald-700 transition hover:bg-emerald-50">{t('pricing', 'freeCta')}</Link>
            </article>

            <article className="relative flex flex-col overflow-hidden rounded-3xl border border-purple-200 bg-white p-7 shadow-lg shadow-purple-900/5 sm:p-8">
              <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-l from-[#82215d] to-[#482064]" />
              <div className="flex items-center justify-between gap-3">
                <span className="rounded-full bg-purple-50 px-3 py-1.5 text-sm font-bold text-purple-700">{t('pricing', 'paidBadge')}</span>
                <span className="text-sm text-slate-500">{t('pricing', 'paidMeta')}</span>
              </div>
              <h3 className="mt-7 text-2xl font-extrabold text-slate-900">{t('pricing', 'paidTitle')}</h3>
              <p className="mt-3 min-h-14 leading-7 text-slate-600">{t('pricing', 'paidDescription')}</p>
              <div className="my-7 border-y border-slate-100 py-6">
                <div className="text-3xl font-extrabold text-[#482064]">{plannedPriceRange}</div>
                <p className="mt-2 text-sm text-slate-500">{t('pricing', 'paidPriceUnit')}</p>
                <p className="mt-2 text-xs leading-6 text-slate-500">{t('pricing', 'paidPriceNote')}</p>
              </div>
              <ul className="flex-1 space-y-4 text-sm leading-7 text-slate-700">
                {paidFeatures.map((key) => <li key={key} className="flex gap-3"><span className="font-bold text-purple-600">✓</span>{t('pricing', key)}</li>)}
              </ul>
              <Link href="/login" className="mt-8 inline-flex min-h-12 items-center justify-center rounded-xl bg-gradient-to-l from-[#482064] to-[#82215d] px-5 py-3 font-bold text-white transition hover:brightness-110">{t('pricing', 'paidCta')}</Link>
            </article>
          </div>
          <p className="mx-auto mt-8 max-w-3xl text-center text-sm leading-7 text-slate-500">{t('pricing', 'priceNotice')}</p>
        </div>
      </section>

      <section className="border-y border-slate-100 bg-white px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <div className="text-center">
            <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{t('pricing', 'futureTitle')}</h2>
            <p className="mt-4 leading-8 text-slate-600">{t('pricing', 'futureDescription')}</p>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {futureServices.map(([titleKey, descriptionKey]) => (
              <article key={titleKey} className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
                <span className="inline-flex rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">{t('pricing', 'futureLabel')}</span>
                <h3 className="mt-5 text-xl font-bold text-slate-900">{t('pricing', titleKey)}</h3>
                <p className="mt-3 leading-8 text-slate-600">{t('pricing', descriptionKey)}</p>
              </article>
            ))}
          </div>
          <p className="mt-7 text-center text-sm text-slate-500">{t('pricing', 'futureNotice')}</p>
        </div>
      </section>

      <section className="px-4 pt-16 pb-28 sm:px-6 sm:pt-20 sm:pb-32">
        <div className="mx-auto max-w-4xl">
          <div className="text-center">
            <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{t('pricing', 'faqTitle')}</h2>
            <p className="mt-4 text-slate-600">{t('pricing', 'faqDescription')}</p>
          </div>
          <div className="mt-9 space-y-7">
            {pricingFaqs.map(([questionKey, answerKey], questionIndex) => (
              <details key={questionKey} className="group overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 text-center transition duration-300 hover:border-purple-200 sm:p-8" open={questionIndex === 0}>
                <summary className="flex cursor-pointer list-none flex-col items-center justify-center gap-3 text-center text-sm font-bold leading-8 text-gray-800 transition-colors hover:text-purple-700 [&::-webkit-details-marker]:hidden">
                  <span>{t('pricing', questionKey)}</span>
                  <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-purple-50 text-purple-700 transition-transform duration-300 group-open:rotate-180">
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                  </span>
                </summary>
                <div className="mx-auto max-w-3xl pt-3 text-center text-sm leading-9 text-slate-600">
                  <p>{t('pricing', answerKey)}</p>
                </div>
              </details>
            ))}
          </div>
          <div className="mt-12 rounded-[2rem] border border-purple-100 bg-gradient-to-l from-purple-50 via-white to-fuchsia-50 p-7 text-center sm:p-12">
            <span className="text-xs font-extrabold text-purple-700">{t('pricing', 'heroBadge')}</span>
            <h2 className="mt-4 text-2xl font-black leading-relaxed text-slate-900 sm:text-3xl">{t('pricing', 'ctaTitle')}</h2>
            <p className="mx-auto mt-5 max-w-3xl text-sm leading-9 text-slate-600 sm:text-base">{t('pricing', 'ctaDescription')}</p>
            <Link href="/login" className="mt-7 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-purple-700 px-7 py-3.5 text-sm font-bold text-white transition hover:bg-purple-800">{t('pricing', 'ctaButton')}</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
