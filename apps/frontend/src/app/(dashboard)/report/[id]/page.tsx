'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useLocale } from '@/i18n/LocaleProvider';
import { formatDate, formatNumber } from '@/i18n/format';
import { getToken } from '@/lib/auth';

const DIMENSIONS = ['R', 'I', 'A', 'S', 'E', 'C'] as const;
type Dimension = (typeof DIMENSIONS)[number];
const DIMENSION_KEYS: Record<Dimension, string> = {
  R: 'dimensionR', I: 'dimensionI', A: 'dimensionA',
  S: 'dimensionS', E: 'dimensionE', C: 'dimensionC',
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

  useEffect(() => {
    if (!params?.id) return;
    const token = getToken();
    fetch(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000'}/reports/${encodeURIComponent(params.id)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then(async (response) => {
        if (!response.ok) throw response.status;
        return response.json();
      })
      .then((data: Report) => setReport(data))
      .catch((status: unknown) => setErrorKey(errorKeyForStatus(typeof status === 'number' ? status : 0)));
  }, [params?.id]);

  const statusLabels: Record<Report['status'], string> = {
    PENDING: t('dashboard', 'statusPending'),
    GENERATED: t('dashboard', 'statusGenerated'),
    PAID: t('dashboard', 'statusPaid'),
    FAILED: t('dashboard', 'statusFailed'),
  };
  const payload = report?.payload ?? {};

  return (
    <main dir={direction} className="mx-auto max-w-2xl p-4">
      <h1 className="mb-6 text-2xl font-bold">{t('dashboard', 'reportTitle')}</h1>
      {errorKey && (
        <p role="alert" className="mb-4 rounded bg-red-50 p-3 text-sm text-red-700">{t('dashboard', errorKey)}</p>
      )}
      {!report && !errorKey && <p className="text-gray-500">{t('dashboard', 'reportLoading')}</p>}
      {report && (
        <article className="prose prose-sm max-w-none">
          <div className="mb-3 space-y-1 text-xs text-gray-500">
            <p>{t('dashboard', 'statusLabel')}: <span className="font-mono">{statusLabels[report.status] ?? report.status}</span></p>
            <p>{t('dashboard', 'modelLabel')}: <span className="font-mono" dir="ltr">{payload.model ?? '—'}</span></p>
            <p>{t('dashboard', 'createdAt')}: <span dir="auto">{formatDate(report.createdAt, locale, { dateStyle: 'medium', timeStyle: 'short' })}</span></p>
          </div>
          {payload.scores && payload.scoreScale?.minimum === 1 &&
            payload.scoreScale.maximum === 5 && payload.scoreScale.aggregation === 'mean' && (
            <section className="mb-5 rounded-xl border border-gray-200 p-4">
              <h2 className="mb-2 text-base font-semibold">{t('dashboard', 'reportScoresTitle')}</h2>
              <p className="mb-4 text-xs leading-6 text-gray-500">{t('dashboard', 'reportScoreNote')}</p>
              <div className="space-y-3">
                {DIMENSIONS.map((dimension) => {
                  const value = payload.scores?.[dimension];
                  if (typeof value !== 'number' || !Number.isFinite(value) || value < 1 || value > 5) return null;
                  return (
                    <div key={dimension} className="grid grid-cols-[minmax(5rem,1fr)_3fr_2.5rem] items-center gap-3">
                      <span className="text-xs text-gray-700">{t('dashboard', DIMENSION_KEYS[dimension])}</span>
                      <div className="h-2 overflow-hidden rounded-full bg-gray-100" dir="ltr">
                        <div className="h-full rounded-full bg-[#39296a]" style={{ width: `${(value / 5) * 100}%` }} />
                      </div>
                      <span className="text-xs tabular-nums text-gray-700" dir="ltr">{formatNumber(value, locale)} / {formatNumber(5, locale)}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
          <div dir={direction} className="whitespace-pre-wrap rounded bg-gray-50 p-4 text-sm leading-7">
            {payload.text || t('dashboard', 'noReportText')}
          </div>
          <p className="mt-4 rounded bg-yellow-50 p-3 text-xs leading-6 text-yellow-800">{t('dashboard', 'reportDisclaimer')}</p>
        </article>
      )}
    </main>
  );
}
