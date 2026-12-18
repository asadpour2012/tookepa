'use client';

import Link from 'next/link';
import { useLocale } from '@/i18n/LocaleProvider';

const channels = [
  { title: 'telegramTitle', description: 'telegramDescription', label: 'telegramLabel', href: 'https://t.me/tookepa', icon: 'telegram', color: 'from-sky-500 to-blue-600' },
  { title: 'instagramTitle', description: 'instagramDescription', label: 'instagramLabel', href: 'https://instagram.com/tookepa', icon: 'instagram', color: 'from-fuchsia-500 to-purple-600' },
  { title: 'linkedinTitle', description: 'linkedinDescription', label: 'linkedinLabel', href: 'https://linkedin.com/company/tookepa', icon: 'linkedin', color: 'from-blue-600 to-indigo-700' },
] as const;

function ChannelIcon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {name === 'telegram' && <path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13" />}
      {name === 'instagram' && <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5h.01" /></>}
      {name === 'linkedin' && <><path d="M4 9H2v13h4V9H4ZM4 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" /><path d="M10 9h4v2a4 4 0 0 1 7 3v8h-4v-7a2 2 0 0 0-4 0v7h-4V9Z" /></>}
    </svg>
  );
}

export function ContactPageContent() {
  const { t, direction } = useLocale();
  const topics = [
    ['topic1Title', 'topic1Description'],
    ['topic2Title', 'topic2Description'],
    ['topic3Title', 'topic3Description'],
  ] as const;

  return (
    <main dir={direction} className="min-h-screen overflow-hidden bg-gradient-to-b from-[#faf8ff] via-white to-[#f8f6fc]">
      <section className="relative isolate overflow-hidden px-4 pb-16 pt-28 sm:pb-20 sm:pt-36">
        <div aria-hidden="true" className="pointer-events-none absolute -right-32 top-10 -z-10 h-80 w-80 rounded-full bg-purple-200/40 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -left-32 top-36 -z-10 h-80 w-80 rounded-full bg-fuchsia-200/30 blur-3xl" />
        <div className="container mx-auto max-w-5xl">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#83205e] to-[#39296a] text-white shadow-xl shadow-purple-900/15">
              <ChannelIcon name="telegram" />
            </div>
            <span className="mb-4 inline-flex rounded-full border border-purple-200 bg-white/80 px-4 py-2 text-sm font-semibold text-purple-800 shadow-sm">{t('contact', 'heroBadge')}</span>
            <h1 className="text-3xl font-black leading-tight text-[#24143d] sm:text-5xl sm:leading-tight">
              {t('contact', 'heroTitleLead')}
              <span className="block bg-gradient-to-l from-[#83205e] to-[#51409a] bg-clip-text text-transparent">{t('contact', 'heroTitleHighlight')}</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg sm:leading-9">{t('contact', 'heroDescription')}</p>
            <a href="https://t.me/tookepa" target="_blank" rel="noopener noreferrer" className="mt-8 inline-flex min-h-12 items-center justify-center gap-3 rounded-xl bg-gradient-to-l from-[#83205e] to-[#51409a] px-7 py-3 text-sm font-bold text-white shadow-lg shadow-purple-900/20 transition hover:-translate-y-0.5 hover:shadow-xl">
              <span>{t('contact', 'telegramCta')}</span>
              <ChannelIcon name="telegram" />
            </a>
          </div>
        </div>
      </section>

      <section className="px-4 pb-20">
        <div className="container mx-auto max-w-6xl">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-black text-[#24143d] sm:text-3xl">{t('contact', 'channelsTitle')}</h2>
            <p className="mt-3 text-sm leading-7 text-slate-500 sm:text-base">{t('contact', 'channelsDescription')}</p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {channels.map((channel) => (
              <article key={channel.title} className="group rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-purple-200 hover:shadow-xl hover:shadow-purple-900/5">
                <div className={`mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${channel.color} text-white shadow-lg`}>
                  <ChannelIcon name={channel.icon} />
                </div>
                <h3 className="text-lg font-extrabold text-[#24143d]">{t('contact', channel.title)}</h3>
                <p className="mt-3 min-h-14 text-sm leading-7 text-slate-500">{t('contact', channel.description)}</p>
                <a href={channel.href} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-purple-800 transition-colors hover:text-fuchsia-700">
                  {t('contact', channel.label)}
                  <span aria-hidden="true">{direction === 'rtl' ? '←' : '→'}</span>
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 pb-20">
        <div className="container mx-auto max-w-5xl">
          <div className="rounded-3xl border border-purple-100 bg-white/80 p-6 shadow-sm sm:p-10">
            <div className="mb-8 text-center">
              <h2 className="text-2xl font-black text-[#24143d]">{t('contact', 'topicsTitle')}</h2>
              <p className="mt-3 text-sm leading-7 text-slate-500">{t('contact', 'topicsDescription')}</p>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {topics.map(([titleKey, descriptionKey], index) => (
                <div key={titleKey} className="rounded-2xl bg-gradient-to-br from-purple-50 to-fuchsia-50/60 p-5">
                  <span className="mb-4 flex h-9 w-9 items-center justify-center rounded-full bg-white text-sm font-black text-purple-800 shadow-sm">
                    {new Intl.NumberFormat(direction === 'rtl' ? 'fa' : 'en').format(index + 1)}
                  </span>
                  <h3 className="font-bold text-[#302047]">{t('contact', titleKey)}</h3>
                  <p className="mt-3 text-sm leading-7 text-slate-600">{t('contact', descriptionKey)}</p>
                </div>
              ))}
            </div>
            <div className="mt-8 flex flex-col items-center justify-between gap-5 rounded-2xl border border-purple-100 bg-white p-5 sm:flex-row">
              <div>
                <h3 className="font-bold text-[#302047]">{t('contact', 'readyTitle')}</h3>
                <p className="mt-2 text-sm leading-7 text-slate-500">{t('contact', 'readyDescription')}</p>
              </div>
              <a href="https://t.me/tookepa" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-[#39296a] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#83205e]">
                {t('contact', 'readyCta')}
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 pb-20">
        <div className="container mx-auto max-w-3xl text-center">
          <h2 className="text-xl font-black text-[#24143d] sm:text-2xl">{t('contact', 'finalTitle')}</h2>
          <p className="mt-3 text-sm leading-7 text-slate-500">{t('contact', 'finalDescription')}</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link href="/about" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-purple-200 bg-white px-6 py-3 text-sm font-bold text-purple-800 transition hover:bg-purple-50">{t('contact', 'aboutCta')}</Link>
            <Link href="/pricing" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-purple-800 px-6 py-3 text-sm font-bold text-white transition hover:bg-purple-900">{t('contact', 'pricingCta')}</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
