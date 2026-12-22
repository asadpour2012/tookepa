'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useLocale } from '@/i18n/LocaleProvider';

const channels = [
  { title: 'telegramTitle', description: 'telegramDescription', label: 'telegramLabel', href: 'https://t.me/tookepa_com', icon: 'telegram', color: 'from-sky-500 to-blue-600' },
  { title: 'baleTitle', description: 'baleDescription', label: 'baleLabel', href: 'https://ble.ir/tookepa_com', icon: 'bale', color: 'from-emerald-500 to-teal-600' },
  { title: 'instagramTitle', description: 'instagramDescription', label: 'instagramLabel', href: 'https://instagram.com/tookepa_com', icon: 'instagram', color: 'from-fuchsia-500 to-purple-600' },
] as const;

function ChannelIcon({ name }: { name: string }) {
  if (name === 'bale') {
    return (
      <img
        src="/images/bale-logo.webp"
        alt="Bale"
        className="h-6 w-6 rounded-full object-cover"
      />
    );
  }

  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {name === 'telegram' && <path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13" />}
      {name === 'instagram' && <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5h.01" /></>}
    </svg>
  );
}

export function ContactPageContent() {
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

  const topics = [
    ['topic1Title', 'topic1Description'],
    ['topic2Title', 'topic2Description'],
    ['topic3Title', 'topic3Description'],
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
              {t('contact', 'heroBadge')}
            </span>
            <h1 className="mt-8 text-4xl font-black leading-[1.6] sm:text-5xl lg:text-6xl">
              {t('contact', 'heroTitleLead')}
              <span className="mt-3 block bg-gradient-to-l from-fuchsia-300 via-purple-200 to-indigo-300 bg-clip-text p-2 text-transparent">
                {t('contact', 'heroTitleHighlight')}
              </span>
            </h1>
            <p className="mx-auto mt-7 max-w-3xl text-base leading-9 text-purple-100/80 sm:text-lg sm:leading-10">
              {t('contact', 'heroDescription')}
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <a href="https://t.me/tookepa_com" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-l from-fuchsia-600 to-purple-700 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-purple-950/30 transition hover:-translate-y-0.5 hover:brightness-110">
                <ChannelIcon name="telegram" />
                {t('contact', 'telegramCta')}
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white px-4 py-20 sm:py-24">
        <div className="container mx-auto max-w-6xl">
          <header className="mx-auto mb-12 max-w-3xl text-center">
            <span className="text-xs font-extrabold text-purple-700">{t('contact', 'heroBadge')}</span>
            <h2 className="mt-4 text-3xl font-black leading-relaxed text-slate-900 sm:text-4xl">{t('contact', 'channelsTitle')}</h2>
            <p className="mt-4 text-sm leading-8 text-slate-600 sm:text-base">{t('contact', 'channelsDescription')}</p>
          </header>
          <div className="grid gap-5 md:grid-cols-3">
            {channels.map((channel) => (
              <article key={channel.title} className="group flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-6 text-center transition duration-300 hover:-translate-y-1 hover:border-purple-200 hover:shadow-lg sm:p-7">
                <div className={`mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${channel.color} text-white shadow-lg`}>
                  <ChannelIcon name={channel.icon} />
                </div>
                <h3 className="text-lg font-extrabold text-[#24143d]">{t('contact', channel.title)}</h3>
                <p className="mt-3 min-h-14 text-sm leading-7 text-slate-500">{t('contact', channel.description)}</p>
                <a href={channel.href} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center justify-center gap-2 text-sm font-bold text-purple-800 transition-colors hover:text-fuchsia-700">
                  {t('contact', channel.label)}
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-[18px] w-[18px]" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d={direction === 'rtl' ? 'M19 12H5m0 0 7 7m-7-7 7-7' : 'M5 12h14m0 0-7-7m7 7-7 7'} />
                  </svg>
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-slate-50 px-4 py-20 sm:py-24">
        <div className="container mx-auto max-w-5xl">
          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 sm:p-10">
            <header className="mx-auto mb-10 max-w-3xl text-center">
              <span className="text-xs font-extrabold text-purple-700">{t('contact', 'heroBadge')}</span>
              <h2 className="mt-4 text-3xl font-black leading-relaxed text-slate-900">{t('contact', 'topicsTitle')}</h2>
              <p className="mt-4 text-sm leading-8 text-slate-600 sm:text-base">{t('contact', 'topicsDescription')}</p>
            </header>
            <div className="grid gap-4 md:grid-cols-3">
              {topics.map(([titleKey, descriptionKey], index) => (
                <div key={titleKey} className="flex flex-col items-center rounded-2xl bg-gradient-to-br from-purple-50 to-fuchsia-50/60 p-5 text-center">
                  <span className="mb-4 flex h-9 w-9 items-center justify-center rounded-full bg-white text-sm font-black text-purple-800 shadow-sm">
                    {new Intl.NumberFormat(locale).format(index + 1)}
                  </span>
                  <h3 className="font-bold text-[#302047]">{t('contact', titleKey)}</h3>
                  <p className="mt-3 text-sm leading-7 text-slate-600">{t('contact', descriptionKey)}</p>
                </div>
              ))}
            </div>
            <div className="mt-8 flex flex-col items-center justify-center gap-5 rounded-2xl border border-purple-100 bg-white p-5 text-center">
              <div className="text-center">
                <h3 className="font-bold text-[#302047]">{t('contact', 'readyTitle')}</h3>
                <p className="mt-2 text-sm leading-7 text-slate-500">{t('contact', 'readyDescription')}</p>
              </div>
              <a href="https://t.me/tookepa_com" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#39296a] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#83205e]">
                <ChannelIcon name="telegram" />
                {t('contact', 'readyCta')}
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-20 sm:py-24">
        <div className="container mx-auto max-w-5xl">
          <div className="rounded-[2rem] border border-purple-100 bg-gradient-to-l from-purple-50 via-white to-fuchsia-50 p-7 text-center sm:p-12">
            <span className="text-xs font-extrabold text-purple-700">{t('contact', 'heroBadge')}</span>
            <h2 className="mt-4 text-2xl font-black leading-relaxed text-slate-900 sm:text-3xl">{t('contact', 'finalTitle')}</h2>
            <p className="mx-auto mt-5 max-w-3xl text-sm leading-9 text-slate-600 sm:text-base">{t('contact', 'finalDescription')}</p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link href="/about" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-purple-200 bg-white px-7 py-3.5 text-sm font-bold text-purple-800 transition hover:bg-purple-50">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-[18px] w-[18px]" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 11v5m0-8h.01" />
                </svg>
                {t('contact', 'aboutCta')}
              </Link>
              <Link href="/pricing" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-purple-700 px-7 py-3.5 text-sm font-bold text-white transition hover:bg-purple-800">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-[18px] w-[18px]" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3.4 13.4a2 2 0 0 1 0-2.8l7.2-7.2A2 2 0 0 1 12 2.8h7.2a2 2 0 0 1 2 2V12a2 2 0 0 1-.6 1.4Z" />
                  <circle cx="16.5" cy="7.5" r="1.2" />
                </svg>
                {t('contact', 'pricingCta')}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
