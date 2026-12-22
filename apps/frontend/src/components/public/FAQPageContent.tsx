'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useLocale } from '@/i18n/LocaleProvider';

export function FAQPageContent() {
  const { t, direction } = useLocale();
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
    {
      title: 'group5Title',
      description: 'group5Description',
      questions: [['q13', 'a13'], ['q14', 'a14'], ['q15', 'a15'], ['q16', 'a16']],
    },
    {
      title: 'group6Title',
      description: 'group6Description',
      questions: [['q17', 'a17'], ['q18', 'a18'], ['q19', 'a19'], ['q20', 'a20']],
    },
    {
      title: 'group7Title',
      description: 'group7Description',
      questions: [['q21', 'a21'], ['q22', 'a22'], ['q23', 'a23'], ['q24', 'a24']],
    },
    {
      title: 'group8Title',
      description: 'group8Description',
      questions: [['q25', 'a25'], ['q26', 'a26'], ['q27', 'a27'], ['q28', 'a28']],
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
    <main dir={direction} className="m-0 bg-white p-0">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
        }}
      />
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
              {t('faq', 'heroBadge')}
            </span>
            <h1 className="mt-8 text-4xl font-black leading-[1.6] sm:text-5xl lg:text-6xl">
              {t('faq', 'heroTitle')}
            </h1>
            <p className="mx-auto mt-7 max-w-3xl text-base leading-9 text-purple-100/80 sm:text-lg sm:leading-10">
              {t('faq', 'heroDescription')}
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link href="/contact" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-l from-fuchsia-600 to-purple-700 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-purple-950/30 transition hover:-translate-y-0.5 hover:brightness-110">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a9 9 0 0 1-.9-4A8.5 8.5 0 0 1 12.5 3h.5a8.5 8.5 0 0 1 8 8v.5Z" />
                </svg>
                {t('faq', 'contactCta')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="container mx-auto -mt-8 px-4">
          <div className="mx-auto max-w-4xl space-y-7 pt-14 pb-14">          {groups.map((group, groupIndex) => (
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

      <section className="container mx-auto px-4 pt-16 pb-28">
        <div className="mx-auto max-w-4xl overflow-hidden rounded-3xl border border-purple-100 bg-gradient-to-l from-purple-50 via-white to-fuchsia-50 p-7 text-center sm:p-10">
          <h2 className="text-xl font-black text-gray-900 sm:text-2xl">{t('faq', 'bottomTitle')}</h2>
          <p className="mt-3 text-sm leading-8 text-gray-600">{t('faq', 'bottomDescription')}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/contact" className="inline-flex items-center justify-center gap-2 rounded-full bg-purple-700 px-7 py-3.5 text-sm font-bold text-white transition hover:bg-purple-800">
              <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a9 9 0 0 1-.9-4A8.5 8.5 0 0 1 12.5 3h.5a8.5 8.5 0 0 1 8 8v.5Z" />
              </svg>
              {t('faq', 'contactCta')}
            </Link>
            <Link href="/" className="inline-flex items-center justify-center gap-2 rounded-full border border-purple-200 bg-white px-7 py-3.5 text-sm font-bold text-purple-800 transition hover:bg-purple-50">
              <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1V10Z" />
              </svg>
              {t('faq', 'homeCta')}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
