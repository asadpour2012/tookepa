'use client';

import Link from 'next/link';
import { useLocale } from '@/i18n/LocaleProvider';

export function FAQPageContent() {
  const { t, direction } = useLocale();

  const groups = [
    {
      title: 'group1Title',
      description: 'group1Description',
      questions: [['q1', 'a1'], ['q2', 'a2'], ['q3', 'a3']],
    },
    {
      title: 'group2Title',
      description: 'group2Description',
      questions: [['q4', 'a4'], ['q5', 'a5'], ['q6', 'a6']],
    },
    {
      title: 'group3Title',
      description: 'group3Description',
      questions: [['q7', 'a7'], ['q8', 'a8'], ['q9', 'a9']],
    },
    {
      title: 'group4Title',
      description: 'group4Description',
      questions: [['q10', 'a10'], ['q11', 'a11'], ['q12', 'a12']],
    },
  ] as const;

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: groups.flatMap((group) =>
      group.questions.map(([questionKey, answerKey]) => ({
        '@type': 'Question',
        name: t('faq', questionKey),
        acceptedAnswer: {
          '@type': 'Answer',
          text: t('faq', answerKey),
        },
      })),
    ),
  };

  return (
    <main dir={direction} className="min-h-screen bg-slate-50 pb-20 pt-32 sm:pt-40">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
        }}
      />
      <section className="relative isolate overflow-hidden bg-[#24183f] pb-20 pt-10 text-white sm:pb-24">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-purple-600/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-fuchsia-600/20 blur-3xl" />
        <div className="container relative mx-auto px-4">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-purple-300/20 bg-white/5 px-4 py-2 text-xs font-bold text-purple-200">{t('faq', 'heroBadge')}</span>
            <h1 className="mt-7 text-3xl font-black leading-relaxed sm:text-4xl md:text-5xl">{t('faq', 'heroTitle')}</h1>
            <p className="mt-5 text-sm leading-9 text-purple-100/75 sm:text-base">{t('faq', 'heroDescription')}</p>
          </div>
        </div>
      </section>

      <section className="container mx-auto -mt-8 px-4">
        <div className="mx-auto max-w-4xl space-y-7">
          {groups.map((group, groupIndex) => (
            <section key={group.title} aria-labelledby={`faq-group-${groupIndex}`} className="overflow-hidden rounded-3xl border border-purple-100 bg-white p-5 shadow-[0_12px_40px_rgba(88,28,135,0.06)] sm:p-8">
              <div className="mb-6">
                <h2 id={`faq-group-${groupIndex}`} className="text-lg font-black text-gray-900 sm:text-xl">{t('faq', group.title)}</h2>
                <p className="mt-2 text-sm leading-7 text-gray-500">{t('faq', group.description)}</p>
              </div>
              <div className="divide-y divide-purple-100">
                {group.questions.map(([questionKey, answerKey], questionIndex) => (
                  <details key={questionKey} className="group py-4 first:pt-0 last:pb-0" open={groupIndex === 0 && questionIndex === 0}>
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold leading-8 text-gray-800 transition-colors hover:text-purple-700 [&::-webkit-details-marker]:hidden">
                      <span>{t('faq', questionKey)}</span>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-purple-50 text-purple-700 transition-transform duration-300 group-open:rotate-180">
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
                      </span>
                    </summary>
                    <div className="pt-3 pe-1 text-sm leading-9 text-gray-600"><p>{t('faq', answerKey)}</p></div>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>
      </section>

      <section className="container mx-auto px-4 pt-16">
        <div className="mx-auto max-w-4xl overflow-hidden rounded-3xl border border-purple-100 bg-gradient-to-l from-purple-50 via-white to-fuchsia-50 p-7 text-center sm:p-10">
          <h2 className="text-xl font-black text-gray-900 sm:text-2xl">{t('faq', 'bottomTitle')}</h2>
          <p className="mt-3 text-sm leading-8 text-gray-600">{t('faq', 'bottomDescription')}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/contact" className="inline-flex items-center justify-center rounded-full bg-purple-700 px-7 py-3.5 text-sm font-bold text-white transition hover:bg-purple-800">{t('faq', 'contactCta')}</Link>
            <Link href="/" className="inline-flex items-center justify-center rounded-full border border-purple-200 bg-white px-7 py-3.5 text-sm font-bold text-purple-800 transition hover:bg-purple-50">{t('faq', 'homeCta')}</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
