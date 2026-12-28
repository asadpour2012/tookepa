'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useLocale } from '@/i18n/LocaleProvider';
import { formatNumber } from '@/i18n/format';
import { localizeAssessmentItem } from '@/i18n/assessment-items';
import { getToken } from '@/lib/auth';

type AssessmentItem = { id: string; text: string; dimension: string };
type AssessmentAnswer = { itemId: string; valueNum: number };
type AssessmentRecord = { id: string; status: 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED'; answers: AssessmentAnswer[] };
type PageState = 'loading' | 'ready' | 'completed' | 'abandoned' | 'error';

function apiUrl(path: string): string {
  return (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3101') + path;
}

export default function AssessmentRunPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { locale, direction, t } = useLocale();
  const assessmentId = params.id;
  const [items, setItems] = useState<AssessmentItem[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [pageState, setPageState] = useState<PageState>('loading');
  const [saving, setSaving] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [reportGenerating, setReportGenerating] = useState(false);

  const token = getToken();
  const headers = useMemo<HeadersInit>(() => {
    const value: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) value.Authorization = 'Bearer ' + token;
    return value;
  }, [token]);

  useEffect(() => {
    if (!token) {
      router.replace('/login');
      return;
    }
    const controller = new AbortController();

    Promise.all([
      fetch(apiUrl('/assessment/' + encodeURIComponent(assessmentId)), { headers, signal: controller.signal }),
      fetch(apiUrl('/assessment/' + encodeURIComponent(assessmentId) + '/items'), { headers, signal: controller.signal }),
    ])
      .then(async ([recordResponse, itemsResponse]) => {
        if (!recordResponse.ok || !itemsResponse.ok) throw new Error('ASSESSMENT_LOAD_FAILED');
        return Promise.all([recordResponse.json(), itemsResponse.json()]);
      })
      .then(([record, itemResult]: [AssessmentRecord, { items: AssessmentItem[] }]) => {
        if (record.status === 'COMPLETED') {
          setPageState('completed');
          return;
        }
        if (record.status === 'ABANDONED') {
          setPageState('abandoned');
          return;
        }
        const rows = Array.isArray(itemResult.items) ? itemResult.items : [];
        if (rows.length === 0) throw new Error('ASSESSMENT_ITEMS_MISSING');
        const saved: Record<string, number> = {};
        for (const answer of record.answers ?? []) {
          if (typeof answer.itemId === 'string' && Number.isInteger(answer.valueNum) && answer.valueNum >= 1 && answer.valueNum <= 5) {
            saved[answer.itemId] = answer.valueNum;
          }
        }
        setItems(rows);
        setAnswers(saved);
        const firstUnanswered = rows.findIndex((item) => saved[item.id] === undefined);
        setCurrentIndex(firstUnanswered >= 0 ? firstUnanswered : Math.max(0, rows.length - 1));
        setPageState('ready');
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setErrorKey('assessmentQuestionLoadError');
        setPageState('error');
      });

    return () => controller.abort();
  }, [assessmentId, headers, retryCount, router, token]);

  const currentItem = items[currentIndex];
  const answeredCount = items.filter((item) => answers[item.id] !== undefined).length;
  const progress = items.length > 0 ? (answeredCount / items.length) * 100 : 0;
  const selectedValue = currentItem ? answers[currentItem.id] : undefined;

  const handleAnswer = useCallback(async (valueNum: number) => {
    if (!currentItem || saving || pageState !== 'ready') return;
    setSaving(true);
    setErrorKey(null);
    try {
      const response = await fetch(apiUrl('/assessment/' + encodeURIComponent(assessmentId) + '/answer'), {
        method: 'POST',
        headers,
        body: JSON.stringify({ itemId: currentItem.id, valueNum }),
      });
      if (!response.ok) throw new Error('ANSWER_SAVE_FAILED');
      setAnswers((previous) => ({ ...previous, [currentItem.id]: valueNum }));
      if (currentIndex < items.length - 1) setCurrentIndex((index) => index + 1);
    } catch {
      setErrorKey('assessmentSaveError');
    } finally {
      setSaving(false);
    }
  }, [assessmentId, currentIndex, currentItem, headers, items.length, pageState, saving]);

  async function handleGenerateReport() {
    if (reportGenerating) return;
    setReportGenerating(true);
    setErrorKey(null);
    try {
      const response = await fetch(apiUrl('/reports/generate'), {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + token,
          'Content-Type': 'application/json',
          'Accept-Language': locale,
        },
        body: JSON.stringify({ assessmentId }),
      });
      if (!response.ok) throw new Error('REPORT_GENERATE_FAILED');
      const result = await response.json() as { id?: string };
      if (!result.id || typeof result.id !== 'string') throw new Error('REPORT_ID_MISSING');
      router.push('/report/' + encodeURIComponent(result.id));
    } catch {
      setErrorKey('reportGenerateError');
    } finally {
      setReportGenerating(false);
    }
  }

  async function handleComplete() {
    if (saving || answeredCount !== items.length || items.length === 0) return;
    setSaving(true);
    setErrorKey(null);
    try {
      const response = await fetch(apiUrl('/assessment/' + encodeURIComponent(assessmentId) + '/complete'), {
        method: 'POST',
        headers,
      });
      if (!response.ok) throw new Error('ASSESSMENT_COMPLETE_FAILED');
      setPageState('completed');
      await handleGenerateReport();
    } catch {
      setErrorKey('assessmentCompleteError');
    } finally {
      setSaving(false);
    }
  }

  const scaleLabels = [
    t('dashboard', 'assessmentScale1'),
    t('dashboard', 'assessmentScale2'),
    t('dashboard', 'assessmentScale3'),
    t('dashboard', 'assessmentScale4'),
    t('dashboard', 'assessmentScale5'),
  ];

  return (
    <main dir={direction} className="mx-auto w-full max-w-4xl space-y-5 pb-10">
      <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-white/55 transition hover:text-white">
        <span aria-hidden="true">{direction === 'rtl' ? '→' : '←'}</span>
        {t('dashboard', 'dashboardPage')}
      </Link>

      {pageState === 'loading' && (
        <div className="animate-pulse rounded-2xl border border-white/10 bg-white/[0.045] p-8">
          <div className="h-4 w-32 rounded bg-white/10" />
          <div className="mt-6 h-7 w-3/4 rounded bg-white/10" />
          <div className="mt-4 h-3 w-full rounded bg-white/10" />
          <div className="mt-10 grid grid-cols-5 gap-3">
            {Array.from({ length: 5 }).map((_, index) => <div key={index} className="h-20 rounded-xl bg-white/10" />)}
          </div>
        </div>
      )}

      {pageState === 'completed' && (
        <section className="rounded-2xl border border-emerald-300/20 bg-emerald-300/[0.07] p-7 text-center sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-300/10 text-emerald-100">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>
          </div>
          <h1 className="mt-5 text-xl font-semibold text-white">{t('dashboard', 'assessmentCompleteSuccess')}</h1>
          <p className="mt-3 text-sm leading-7 text-white/60">{t('dashboard', 'assessmentCompleteDescription')}</p>
          {errorKey === 'reportGenerateError' && <p role="alert" className="mt-5 rounded-xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-100">{t('dashboard', 'reportGenerateError')}</p>}
          <button type="button" disabled={reportGenerating} onClick={() => void handleGenerateReport()} className="mt-6 inline-flex rounded-full bg-gradient-to-r from-[#39296a] to-[#83205e] px-6 py-3 text-sm font-semibold text-white disabled:opacity-50">{reportGenerating ? t('dashboard', 'reportGenerating') : t('dashboard', 'reportGenerateAction')}</button>
          <Link href="/dashboard" className="ms-3 mt-6 inline-flex rounded-full border border-white/15 px-5 py-3 text-sm text-white/75">{t('dashboard', 'dashboardPage')}</Link>
        </section>
      )}

      {pageState === 'abandoned' && (
        <section className="rounded-2xl border border-white/10 bg-white/[0.045] p-7 text-center">
          <h1 className="text-xl font-semibold text-white">{t('dashboard', 'assessmentAbandonedTitle')}</h1>
          <p className="mt-3 text-sm leading-7 text-white/60">{t('dashboard', 'assessmentAbandonedDescription')}</p>
          <Link href="/assessment" className="mt-6 inline-flex rounded-full border border-white/20 px-5 py-3 text-sm text-white">{t('dashboard', 'assessmentStart')}</Link>
        </section>
      )}

      {pageState === 'error' && (
        <section role="alert" className="rounded-2xl border border-rose-300/20 bg-rose-300/10 p-6 text-sm text-rose-100">
          {t('dashboard', errorKey ?? 'assessmentQuestionLoadError')}
          <button type="button" onClick={() => { setErrorKey(null); setPageState('loading'); setRetryCount((count) => count + 1); }} className="ms-3 underline underline-offset-4">{t('dashboard', 'retry')}</button>
        </section>
      )}

      {pageState === 'ready' && currentItem && (
        <>
          <section className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-semibold tracking-wide text-white/55">{t('dashboard', 'assessmentQuestion')}</p>
              <p className="text-xs tabular-nums text-white/65" dir="ltr">
                {t('dashboard', 'assessmentQuestionPosition')} {formatNumber(currentIndex + 1, locale)} / {formatNumber(items.length, locale)}
              </p>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10" dir="ltr">
              <div className="h-full rounded-full bg-gradient-to-r from-[#39296a] to-[#83205e] transition-[width] duration-300" style={{ width: progress + '%' }} />
            </div>
            {answeredCount === items.length && items.length > 0 && (
              <p className="mt-4 rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-sm leading-6 text-white/80">
                {t('dashboard', 'assessmentAllAnswered')}
              </p>
            )}
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
              <span className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[11px] text-white/55">{t('dashboard', 'assessmentAnswered')}: {formatNumber(answeredCount, locale)}</span>
              <span className="text-[11px] text-white/40">{t('dashboard', 'assessmentAutosaveNote')}</span>
            </div>
            <h1 className="mt-7 min-h-20 text-xl font-semibold leading-9 text-white sm:text-2xl" aria-live="polite">
              {localizeAssessmentItem(currentItem.id, locale, currentItem.text)}
            </h1>
            <p className="mt-3 text-xs leading-6 text-white/45">{t('dashboard', 'assessmentScaleTitle')}</p>

            <div className="mt-6 grid grid-cols-5 gap-2 sm:gap-3">
              {[1, 2, 3, 4, 5].map((value) => {
                const selected = selectedValue === value;
                return (
                  <button
                    key={value}
                    type="button"
                    disabled={saving}
                    aria-pressed={selected}
                    onClick={() => void handleAnswer(value)}
                    className={'flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl border px-2 py-3 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#83205e] disabled:opacity-50 ' + (selected ? 'border-[#83205e] bg-[#83205e]/20 text-white' : 'border-white/10 bg-black/10 text-white/70 hover:border-white/25 hover:bg-white/[0.06]')}
                  >
                    <span className="text-lg font-semibold tabular-nums" dir="ltr">{formatNumber(value, locale)}</span>
                    <span className="text-[10px] leading-4 sm:text-xs">{scaleLabels[value - 1]}</span>
                  </button>
                );
              })}
            </div>

            {errorKey && <p role="alert" className="mt-5 rounded-xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-xs text-rose-100">{t('dashboard', errorKey)}</p>}

            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
              <button type="button" disabled={currentIndex === 0 || saving} onClick={() => setCurrentIndex((index) => Math.max(0, index - 1))} className="rounded-full border border-white/15 px-5 py-2.5 text-xs text-white/75 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30">{t('dashboard', 'assessmentPrevious')}</button>
              {answeredCount === items.length ? (
                <button type="button" disabled={saving} onClick={() => void handleComplete()} className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#39296a] to-[#83205e] px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50">
                  {saving ? t('dashboard', 'assessmentCompleting') : t('dashboard', 'assessmentComplete')}
                </button>
              ) : (
                <button type="button" disabled={saving || selectedValue === undefined || currentIndex >= items.length - 1} onClick={() => setCurrentIndex((index) => Math.min(items.length - 1, index + 1))} className="rounded-full bg-white/10 px-5 py-2.5 text-xs text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-30">{t('dashboard', 'assessmentNext')}</button>
              )}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
