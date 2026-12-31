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
  scores?: Partial<Record<Dimension, number>>;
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
    const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3101';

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
  const validScores = payload.scores && payload.scoreScale?.minimum === 1 &&
    payload.scoreScale.maximum === 5 && payload.scoreScale.aggregation === 'mean';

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

          <article className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 sm:p-8">
            <h2 className="mb-5 text-lg font-semibold text-white">{t('dashboard', 'reportTitle')}</h2>
            <div dir={direction} className="whitespace-pre-wrap rounded-xl border border-white/10 bg-black/10 p-5 text-sm leading-8 text-white/80">
              {payload.text || t('dashboard', 'noReportText')}
            </div>
            <p className="mt-5 rounded-xl border border-white/10 bg-white/[0.035] p-4 text-xs leading-7 text-white/50">{t('dashboard', 'reportDisclaimer')}</p>
          </article>
        </>
      )}
    </main>
  );
}
