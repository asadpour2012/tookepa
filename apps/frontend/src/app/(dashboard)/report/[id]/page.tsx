'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useLocale } from '@/i18n/LocaleProvider';
import { formatDate, formatNumber } from '@/i18n/format';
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
type ReportPayload = {
  text?: string | null;
  model?: string | null;
  tokensUsed?: number;
  locale?: 'fa' | 'en' | 'ar' | 'zh';
  scores?: Partial<Record<Dimension, number>>;
  ranking?: Array<{ dimension: Dimension; score: number; rank: number }>;
  hollandCode?: string;
  sections?: Array<{ id: string; title: string; body: string; bullets?: string[] }>;
  scoreScale?: { minimum: 1; maximum: 5; aggregation: 'mean' };
  scoringAlgorithmVersion?: string;
};
type Report = {
  id: string;
  status: 'PENDING' | 'GENERATED' | 'PAID' | 'FAILED';
  payload?: ReportPayload | null;
  createdAt: string;
};

function errorKeyForStatus(status: number): string {
  if (status === 401) return 'httpUnauthorized';
  if (status === 403) return 'httpForbidden';
  if (status === 404) return 'httpNotFound';
  if (status === 409) return 'httpConflict';
  if (status >= 500) return 'httpUnavailable';
  return 'httpGeneric';
}

export default function ReportPage() {
  const params = useParams<{ id: string }>();
  const { locale, direction, t } = useLocale();
  const [report, setReport] = useState<Report | null>(null);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.id) return;
    const token = getToken();
    const controller = new AbortController();
    const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

    fetch(apiBase + '/reports/' + encodeURIComponent(params.id), {
      headers: token ? { Authorization: 'Bearer ' + token } : {},
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw response.status;
        return response.json();
      })
      .then((data: Report) => setReport(data))
      .catch((status: unknown) => {
        if (controller.signal.aborted) return;
        setErrorKey(errorKeyForStatus(typeof status === 'number' ? status : 0));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [params?.id]);

  const statusLabels: Record<Report['status'], string> = {
    PENDING: t('dashboard', 'statusPending'),
    GENERATED: t('dashboard', 'statusGenerated'),
    PAID: t('dashboard', 'statusPaid'),
    FAILED: t('dashboard', 'statusFailed'),
  };
  const payload = report?.payload ?? {};
  const reportDirection = payload.locale
    ? (payload.locale === 'fa' || payload.locale === 'ar' ? 'rtl' : 'ltr')
    : direction;
  const validScores = payload.scores && payload.scoreScale?.minimum === 1 &&
    payload.scoreScale.maximum === 5 && payload.scoreScale.aggregation === 'mean';
  const ranking = (payload.ranking ?? [])
    .filter((entry) => DIMENSIONS.includes(entry.dimension) &&
      Number.isFinite(entry.score) && entry.score >= 1 && entry.score <= 5 &&
      Number.isInteger(entry.rank) && entry.rank >= 1)
    .sort((left, right) => left.rank - right.rank);

  return (
    <main dir={direction} className="mx-auto w-full max-w-5xl space-y-5 pb-10">
      <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-white/55 transition hover:text-white">
        <span aria-hidden="true">{direction === 'rtl' ? '→' : '←'}</span>
        {t('dashboard', 'dashboardPage')}
      </Link>

      {loading && (
        <div className="animate-pulse rounded-2xl border border-white/10 bg-white/[0.045] p-8">
          <div className="h-5 w-36 rounded bg-white/10" />
          <div className="mt-5 h-8 w-2/3 rounded bg-white/10" />
          <div className="mt-8 h-32 rounded-xl bg-white/10" />
        </div>
      )}

      {errorKey && (
        <div role="alert" className="rounded-2xl border border-rose-300/20 bg-rose-300/10 px-4 py-4 text-sm text-rose-100">
          {t('dashboard', errorKey)}
        </div>
      )}

      {report && (
        <>
          <section className="relative isolate overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-br from-[#39296a] via-[#49306f] to-[#83205e] px-5 py-7 sm:px-8 sm:py-9">
            <div className="pointer-events-none absolute -end-16 -top-20 h-56 w-56 rounded-full border border-white/10" />
            <div className="relative">
              <p className="text-xs font-semibold tracking-[0.14em] text-white/60">{t('dashboard', 'reportTitle')}</p>
              <h1 className="mt-3 text-2xl font-semibold leading-relaxed text-white sm:text-3xl">{t('dashboard', 'reportTitle')}</h1>
              <div className="mt-5 flex flex-wrap gap-2">
                <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs text-white">{t('dashboard', 'statusLabel')}: {statusLabels[report.status] ?? report.status}</span>
                <span className="rounded-full border border-white/15 bg-black/10 px-3 py-1.5 text-xs text-white/75">{t('dashboard', 'createdAt')}: {formatDate(report.createdAt, locale, { dateStyle: 'medium', timeStyle: 'short' })}</span>
              </div>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-5">
              <p className="text-xs text-white/45">{t('dashboard', 'modelLabel')}</p>
              <p dir="ltr" className="mt-2 break-all text-sm font-medium text-white">{payload.model ?? '—'}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-5">
              <p className="text-xs text-white/45">{t('dashboard', 'statusLabel')}</p>
              <p className="mt-2 text-sm font-medium text-white">{statusLabels[report.status] ?? report.status}</p>
            </div>
          </section>

          {validScores && (
            <section className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 sm:p-7">
              <h2 className="text-lg font-semibold text-white">{t('dashboard', 'reportScoresTitle')}</h2>
              <p className="mt-2 text-xs leading-6 text-white/50">{t('dashboard', 'reportScoreNote')}</p>
              <div className="mt-6 space-y-5">
                {DIMENSIONS.map((dimension) => {
                  const value = payload.scores?.[dimension];
                  if (typeof value !== 'number' || !Number.isFinite(value) || value < 1 || value > 5) return null;
                  return (
                    <div key={dimension} className="grid grid-cols-[minmax(5.5rem,0.8fr)_minmax(0,2fr)_3rem] items-center gap-3 sm:grid-cols-[minmax(7rem,0.9fr)_minmax(0,2fr)_3.5rem]">
                      <span className="truncate text-xs text-white/75">{t('dashboard', DIMENSION_KEYS[dimension])}</span>
                      <div className="h-2.5 overflow-hidden rounded-full bg-white/10" dir="ltr">
                        <div className="h-full rounded-full bg-gradient-to-r from-[#39296a] to-[#83205e]" style={{ width: ((value / 5) * 100) + '%' }} />
                      </div>
                      <span className="text-end text-xs tabular-nums text-white/75" dir="ltr">{formatNumber(value, locale)} / {formatNumber(5, locale)}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {(payload.hollandCode || ranking.length > 0) && (
            <section className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-white/45">{t('dashboard', 'reportHollandCode')}</p>
                  <p dir="ltr" className="mt-2 text-3xl font-semibold tracking-[0.2em] text-white">{payload.hollandCode ?? '—'}</p>
                </div>
                <div className="min-w-0 flex-1 sm:max-w-md">
                  <h2 className="text-sm font-semibold text-white">{t('dashboard', 'reportRankedProfile')}</h2>
                  <ol className="mt-3 space-y-2">
                    {ranking.slice(0, 6).map((entry) => (
                      <li key={entry.dimension} className="flex items-center justify-between gap-3 text-xs text-white/70">
                        <span>{entry.rank}. {t('dashboard', DIMENSION_KEYS[entry.dimension])}</span>
                        <span dir="ltr" className="tabular-nums">{formatNumber(entry.score, locale)} / {formatNumber(5, locale)}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </section>
          )}

          {Array.isArray(payload.sections) && payload.sections.length > 0 ? (
            <article className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 sm:p-8">
              <h2 className="mb-5 text-lg font-semibold text-white">{t('dashboard', 'reportSectionsHeading')}</h2>
              <div className="space-y-6">
                {payload.sections.map((section) => (
                  <section key={section.id} className="border-b border-white/10 pb-5 last:border-0 last:pb-0">
                    <h3 className="text-base font-semibold leading-7 text-white">{section.title}</h3>
                    <p dir={reportDirection} className="mt-2 whitespace-pre-wrap text-sm leading-8 text-white/75">{section.body}</p>
                    {section.bullets && section.id !== '90-day-plan' && section.id !== 'reflection' && (
                      <ul dir={reportDirection} className="mt-3 list-disc space-y-2 ps-5 text-sm leading-7 text-white/70">
                        {section.bullets.map((item, index) => <li key={section.id + '-' + index}>{item}</li>)}
                      </ul>
                    )}
                  </section>
                ))}
              </div>
              <p className="mt-6 rounded-xl border border-white/10 bg-white/[0.035] p-4 text-xs leading-7 text-white/50">{t('dashboard', 'reportDisclaimer')}</p>
            </article>
          ) : (
            <article className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 sm:p-8">
              <h2 className="mb-5 text-lg font-semibold text-white">{t('dashboard', 'reportTitle')}</h2>
              <div dir={reportDirection} className="whitespace-pre-wrap rounded-xl border border-white/10 bg-black/10 p-5 text-sm leading-8 text-white/80">
                {payload.text || t('dashboard', 'noReportText')}
              </div>
              <p className="mt-5 rounded-xl border border-white/10 bg-white/[0.035] p-4 text-xs leading-7 text-white/50">{t('dashboard', 'reportDisclaimer')}</p>
            </article>
          )}
        </>
      )}
    </main>
  );
}
