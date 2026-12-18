'use client';

import Link from 'next/link';
import { useLocale } from '@/i18n/LocaleProvider';

export function PricingPageContent() {
  const { t, direction, locale } = useLocale();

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
    <main dir={direction} className="min-h-screen bg-slate-50 text-slate-800">
      <section className="relative overflow-hidden bg-gradient-to-bl from-[#24183f] via-[#482064] to-[#82215d] px-4 pb-20 pt-32 text-white sm:px-6 sm:pb-24 sm:pt-40">
        <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-white/5 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -right-20 h-80 w-80 rounded-full bg-pink-400/10 blur-3xl" />
        <div className="relative mx-auto max-w-5xl text-center">
          <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm text-purple-100">{t('pricing', 'heroBadge')}</span>
          <h1 className="mt-7 text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
            {t('pricing', 'heroTitleLead')}
            <span className="mt-2 block text-pink-200">{t('pricing', 'heroTitleHighlight')}</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-purple-100 sm:text-lg">{t('pricing', 'heroDescription')}</p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/login" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-white px-7 py-3 font-bold text-[#482064] transition hover:bg-purple-50">{t('pricing', 'startCta')}</Link>
            <Link href="/faq" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/30 px-7 py-3 font-semibold text-white transition hover:bg-white/10">{t('pricing', 'faqCta')}</Link>
          </div>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-6 sm:py-20">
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

      <section className="px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-4xl">
          <div className="text-center">
            <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{t('pricing', 'faqTitle')}</h2>
            <p className="mt-4 text-slate-600">{t('pricing', 'faqDescription')}</p>
          </div>
          <div className="mt-9 space-y-4">
            {pricingFaqs.map(([questionKey, answerKey]) => (
              <details key={questionKey} className="group rounded-2xl border border-slate-200 bg-white p-5 open:border-purple-200 open:shadow-sm sm:p-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-slate-800">
                  <span>{t('pricing', questionKey)}</span>
                  <span aria-hidden="true" className="text-xl text-purple-600 transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-4 border-t border-slate-100 pt-4 text-sm leading-8 text-slate-600">{t('pricing', answerKey)}</p>
              </details>
            ))}
          </div>
          <div className="mt-12 rounded-3xl bg-gradient-to-bl from-[#24183f] to-[#82215d] px-6 py-10 text-center text-white sm:px-10">
            <h2 className="text-2xl font-extrabold">{t('pricing', 'ctaTitle')}</h2>
            <p className="mx-auto mt-4 max-w-xl leading-8 text-purple-100">{t('pricing', 'ctaDescription')}</p>
            <Link href="/login" className="mt-7 inline-flex min-h-12 items-center justify-center rounded-xl bg-white px-7 py-3 font-bold text-[#482064] transition hover:bg-purple-50">{t('pricing', 'ctaButton')}</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
