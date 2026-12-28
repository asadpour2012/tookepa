'use client';

import { useEffect, useState } from 'react';

import { useLocale } from '@/i18n/LocaleProvider';
import { formatNumber } from '@/i18n/format';
import { getToken } from '@/lib/auth';

const DIMENSIONS = ['R', 'I', 'A', 'S', 'E', 'C'] as const;
type Dimension = (typeof DIMENSIONS)[number];

const DIMENSION_KEYS: Record<Dimension, string> = {
  R: 'dimensionR',
  I: 'dimensionI',
  A: 'dimensionA',
  S: 'dimensionS',
  E: 'dimensionE',
  C: 'dimensionC',
};

export default function DashboardPage() {
  const { locale, direction, t } = useLocale();
  const [scores, setScores] = useState<Record<Dimension, number> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = getToken();
    fetch(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000'}/assessment/me`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data: { scores?: Array<{ dimension: string; value: number }> }) => {
        const map: Record<Dimension, number> = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
        for (const score of data.scores ?? []) {
          if ((DIMENSIONS as readonly string[]).includes(score.dimension)) {
            map[score.dimension as Dimension] = score.value;
          }
        }
        setScores(map);
      })
      .catch((reason) => setError(String(reason)));
  }, []);

  const topDim = scores
    ? DIMENSIONS.reduce((a, b) => (scores[a] > scores[b] ? a : b))
    : null;

  return (
    <div dir={direction} className="mx-auto max-w-4xl space-y-6">
      <h1 className="text-3xl font-light">{t('dashboard', 'dashboardPage')}</h1>

      {error && (
        <div role="alert" className="liquid-glass rounded-xl p-4 text-sm text-red-400">
          {t('dashboard', 'assessmentLoadError')}: {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <div className="liquid-glass rounded-2xl p-6">
          <p className="text-xs text-white/40">{t('dashboard', 'lastAssessment')}</p>
          <p className="mt-2 text-2xl font-light">
            {scores ? t('dashboard', 'completed') : '—'}
          </p>
        </div>

        <div className="liquid-glass rounded-2xl p-6">
          <p className="text-xs text-white/40">{t('dashboard', 'topDimension')}</p>
          <p className="mt-2 text-2xl font-light">
            {topDim ? t('dashboard', DIMENSION_KEYS[topDim]) : '—'}
          </p>
        </div>

        <div className="liquid-glass rounded-2xl p-6">
          <p className="text-xs text-white/40">{t('dashboard', 'scoreScale')}</p>
          <p className="mt-2 text-2xl font-light" dir="ltr">{t('dashboard', 'scoreScaleValue')}</p>
          <p className="mt-1 text-xs leading-5 text-white/45">{t('dashboard', 'scoreScaleNote')}</p>
        </div>
      </div>

      <div className="liquid-glass rounded-2xl p-8">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-2">
          <h2 className="text-lg font-light">{t('dashboard', 'sixDimensions')}</h2>
          <p className="text-xs text-white/45">{t('dashboard', 'relativeHighestNote')}</p>
        </div>

        {scores ? (
          <div className="grid grid-cols-6 items-end gap-3">
            {DIMENSIONS.map((dim) => (
              <div key={dim} className="flex min-w-0 flex-col items-center gap-2">
                <span className="text-xs tabular-nums text-white/75" dir="ltr">{formatNumber(scores[dim], locale)}</span>
                <div className="flex h-44 w-full items-end overflow-hidden rounded-t-md bg-white/5">
                  <div
                    className="w-full rounded-t-md bg-white/25 transition-all"
                    style={{ height: `${(Math.max(1, Math.min(5, scores[dim])) / 5) * 100}%` }}
                    title={`${t('dashboard', DIMENSION_KEYS[dim])}: ${formatNumber(scores[dim], locale)} / 5`}
                  />
                </div>
                <span className="text-[10px] text-white/60">{dim}</span>
                <span className="max-w-full truncate text-center text-[10px] text-white/45">{t('dashboard', DIMENSION_KEYS[dim])}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-white/40">
            {error ? t('dashboard', 'assessmentLoadError') : t('dashboard', 'loadingAssessment')}
          </p>
        )}
      </div>

      <a
        href="/report/latest"
        className="liquid-glass-strong inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm"
      >
        <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 3v18h18" />
          <path d="m19 9-5 5-4-4-5 5" />
        </svg>
        <span>{t('dashboard', 'viewFullReport')}</span>
      </a>
    </div>
  );
}
