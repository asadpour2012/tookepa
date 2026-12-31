'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from '@/i18n/LocaleProvider';
import { getToken } from '@/lib/auth';

type AssessmentBand = 'BAND_7_10' | 'BAND_11_14' | 'BAND_15_18';

const BANDS: { value: AssessmentBand; titleKey: string; descriptionKey: string }[] = [
  { value: 'BAND_7_10', titleKey: 'assessmentBand7to10', descriptionKey: 'assessmentBand7to10Description' },
  { value: 'BAND_11_14', titleKey: 'assessmentBand11to14', descriptionKey: 'assessmentBand11to14Description' },
  { value: 'BAND_15_18', titleKey: 'assessmentBand15to18', descriptionKey: 'assessmentBand15to18Description' },
];

export default function AssessmentStartPage() {
  const router = useRouter();
  const { direction, t } = useLocale();
  const [band, setBand] = useState<AssessmentBand | null>(null);
  const [newAttempt, setNewAttempt] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState(false);

  async function handleStart(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!band || starting) return;

    const token = getToken();
    if (!token) {
      router.replace('/login');
      return;
    }

    setStarting(true);
    setError(false);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3101';
      const response = await fetch(apiBase + '/assessment/start', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ band, newAttempt }),
      });
      if (!response.ok) throw new Error('ASSESSMENT_START_FAILED');
      const result = (await response.json()) as { id?: string };
      if (!result.id || typeof result.id !== 'string') throw new Error('ASSESSMENT_ID_MISSING');
      router.push('/assessment/' + encodeURIComponent(result.id));
    } catch {
      setError(true);
      setStarting(false);
    }
  }

  return (
    <main dir={direction} className="mx-auto w-full max-w-4xl space-y-6 pb-10">
      <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-white/55 transition hover:text-white">
        <span aria-hidden="true">{direction === 'rtl' ? '→' : '←'}</span>
        {t('dashboard', 'dashboardPage')}
      </Link>

      <section className="relative isolate overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-br from-[#39296a] via-[#49306f] to-[#83205e] px-5 py-8 sm:px-8 sm:py-10">
        <div className="pointer-events-none absolute -end-16 -top-20 h-56 w-56 rounded-full border border-white/10" />
        <div className="relative max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.15em] text-white/60">{t('dashboard', 'assessmentIntroEyebrow')}</p>
          <h1 className="mt-3 text-2xl font-semibold leading-relaxed text-white sm:text-3xl">{t('dashboard', 'assessmentIntroTitle')}</h1>
          <p className="mt-3 text-sm leading-7 text-white/75">{t('dashboard', 'assessmentIntroDescription')}</p>
          <div className="mt-6 flex flex-wrap gap-3 text-xs text-white/75">
            <span className="rounded-full border border-white/15 bg-white/10 px-3 py-2">{t('dashboard', 'assessmentQuestionCount')}</span>
            <span className="rounded-full border border-white/15 bg-white/10 px-3 py-2">{t('dashboard', 'assessmentDuration')}</span>
          </div>
        </div>
      </section>

      <form onSubmit={handleStart} className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 sm:p-7">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-white">{t('dashboard', 'assessmentChooseAge')}</h2>
          <p className="mt-2 text-sm leading-6 text-white/55">{t('dashboard', 'assessmentBandHelp')}</p>
          <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-black/10 p-4">
            <input
              type="checkbox"
              checked={newAttempt}
              onChange={(event) => setNewAttempt(event.target.checked)}
              className="mt-1 h-4 w-4 accent-[#83205e]"
            />
            <span>
              <span className="block text-sm font-medium text-white">{t('dashboard', 'assessmentNewAttempt')}</span>
              <span className="mt-1 block text-xs leading-6 text-white/55">{t('dashboard', 'assessmentNewAttemptDescription')}</span>
            </span>
          </label>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {BANDS.map((item) => {
            const selected = band === item.value;
            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={selected}
                onClick={() => setBand(item.value)}
                className={'rounded-xl border p-4 text-start transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#83205e] ' + (selected ? 'border-[#83205e] bg-[#83205e]/15 ring-1 ring-[#83205e]/50' : 'border-white/10 bg-black/10 hover:border-white/25 hover:bg-white/[0.06]')}
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-white">{t('dashboard', item.titleKey)}</span>
                  <span className={'flex h-5 w-5 items-center justify-center rounded-full border ' + (selected ? 'border-[#83205e] bg-[#83205e] text-white' : 'border-white/30 text-transparent')}>
                    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m3 8 3 3 7-7" /></svg>
                  </span>
                </span>
                <span className="mt-2 block text-xs leading-6 text-white/55">{t('dashboard', item.descriptionKey)}</span>
              </button>
            );
          })}
        </div>

        {error && <p role="alert" className="mt-5 rounded-xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-100">{t('dashboard', 'assessmentStartError')}</p>}

        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
          <p className="max-w-lg text-xs leading-6 text-white/45">{t('dashboard', 'assessmentPrivacyNote')}</p>
          <button type="submit" disabled={!band || starting} className="inline-flex min-w-40 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#39296a] to-[#83205e] px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
            {starting ? t('dashboard', 'assessmentStarting') : t('dashboard', 'assessmentStart')}
            {starting ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <span aria-hidden="true">{direction === 'rtl' ? '←' : '→'}</span>}
          </button>
        </div>
      </form>
    </main>
  );
}
