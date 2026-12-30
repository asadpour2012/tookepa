'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useLocale } from '@/i18n/LocaleProvider';
import { formatDate, formatNumber } from '@/i18n/format';
import { getToken, getUser } from '@/lib/auth';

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

type AssessmentState = 'loading' | 'none' | 'inProgress' | 'abandoned' | 'completed' | 'error';
type ReportState = 'loading' | 'none' | 'available' | 'error';
type DashboardUser = { id: string; phone: string; role: string; firstName?: string | null; lastName?: string | null };
type DashboardReport = { id: string; status: 'PENDING' | 'GENERATED' | 'PAID' | 'FAILED'; createdAt: string };

function errorKeyForStatus(status: number): string {
  if (status === 401) return 'httpUnauthorized';
  if (status === 403) return 'httpForbidden';
  if (status === 404) return 'httpNotFound';
  if (status === 409) return 'httpConflict';
  if (status >= 500) return 'httpUnavailable';
  return 'httpGeneric';
}

function ArrowIcon({ direction }: { direction: 'rtl' | 'ltr' }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {direction === 'rtl' ? <path d="M19 12H5m7 7-7-7 7-7" /> : <path d="M5 12h14m-7-7 7 7-7 7" />}
    </svg>
  );
}

function ActionIcon({ kind }: { kind: 'profile' | 'explore' | 'assessment' }) {
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.65,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true" {...common}>
      {kind === 'profile' && <><circle cx="12" cy="8" r="3.5" /><path d="M5 21v-1.5a7 7 0 0 1 14 0V21" /></>}
      {kind === 'explore' && <><circle cx="12" cy="12" r="9" /><path d="m15.8 8.2-2.2 5.4-5.4 2.2 2.2-5.4z" /> </>}
      {kind === 'assessment' && <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h3m3-1 1.5 1.5L20 13" /></>}
    </svg>
  );
}

export default function DashboardPage() {
  const { locale, direction, t } = useLocale();
  const [scores, setScores] = useState<Record<Dimension, number> | null>(null);
  const [assessmentState, setAssessmentState] = useState<AssessmentState>('loading');
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [assessmentId, setAssessmentId] = useState<string | null>(null);
  const [profileUser, setProfileUser] = useState<DashboardUser | null>(null);
  const [latestReport, setLatestReport] = useState<DashboardReport | null>(null);
  const [reportState, setReportState] = useState<ReportState>('loading');

  useEffect(() => {
    const user = getUser();
    const name = [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim();
    setDisplayName(name);

    const token = getToken();
    const controller = new AbortController();
    const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

    fetch(apiBase + '/auth/me', {
      headers: token ? { Authorization: 'Bearer ' + token } : {},
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw response.status;
        return response.json();
      })
      .then((data: { user?: DashboardUser }) => {
        if (!data.user) return;
        setProfileUser(data.user);
        const fullName = [data.user.firstName, data.user.lastName].filter(Boolean).join(' ').trim();
        if (fullName) setDisplayName(fullName);
      })
      .catch(() => {
        // Keep the cached account name if the profile endpoint is temporarily unavailable.
      });

    fetch(apiBase + '/reports/me', {
      headers: token ? { Authorization: 'Bearer ' + token } : {},
      signal: controller.signal,
    })
      .then(async (response) => {
        if (response.status === 404) return null;
        if (!response.ok) throw response.status;
        return response.json();
      })
      .then((data: DashboardReport | null) => {
        if (controller.signal.aborted) return;
        setLatestReport(data);
        setReportState(data?.id ? 'available' : 'none');
      })
      .catch(() => {
        if (!controller.signal.aborted) setReportState('error');
      });

    fetch(apiBase + '/assessment/me', {
      headers: token ? { Authorization: 'Bearer ' + token } : {},
      signal: controller.signal,
    })
      .then(async (response) => {
        if (response.status === 404) {
          setAssessmentState('none');
          return null;
        }
        if (!response.ok) throw response.status;
        return response.json();
      })
      .then((data: { id?: string; status?: string; scores?: Array<{ dimension: string; value: number }> } | null) => {
        if (!data) return;
        if (typeof data.id === 'string') setAssessmentId(data.id);
        if (data.status === 'IN_PROGRESS') {
          setAssessmentState('inProgress');
          return;
        }
        if (data.status === 'ABANDONED') {
          setAssessmentState('abandoned');
          return;
        }
        if (data.status !== 'COMPLETED') {
          setAssessmentState('error');
          setErrorKey('httpGeneric');
          return;
        }

        const rows = data.scores ?? [];
        const map = {} as Record<Dimension, number>;
        for (const dimension of DIMENSIONS) {
          const matching = rows.filter((score) => score.dimension === dimension);
          if (
            matching.length !== 1 ||
            typeof matching[0].value !== 'number' ||
            !Number.isFinite(matching[0].value) ||
            matching[0].value < 1 ||
            matching[0].value > 5
          ) {
            setAssessmentState('error');
            setErrorKey('httpGeneric');
            return;
          }
          map[dimension] = matching[0].value;
        }
        if (rows.length !== DIMENSIONS.length) {
          setAssessmentState('error');
          setErrorKey('httpGeneric');
          return;
        }
        setScores(map);
        setAssessmentState('completed');
      })
      .catch((status: unknown) => {
        if (controller.signal.aborted) return;
        setAssessmentState('error');
        setErrorKey(errorKeyForStatus(typeof status === 'number' ? status : 0));
      });

    return () => controller.abort();
  }, []);

  const topDim = scores
    ? DIMENSIONS.reduce((a, b) => (scores[a] > scores[b] ? a : b))
    : null;

  const stateLabels: Record<Exclude<AssessmentState, 'loading' | 'error'>, string> = {
    none: t('dashboard', 'assessmentNoResult'),
    inProgress: t('dashboard', 'assessmentInProgress'),
    abandoned: t('dashboard', 'assessmentAbandoned'),
    completed: t('dashboard', 'completed'),
  };

  return (
    <div dir={direction} className="tk-dashboard-content mx-auto w-full max-w-6xl space-y-6 pb-8">
      <section className="relative isolate overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-br from-[#39296a] via-[#49306f] to-[#83205e] px-5 py-7 shadow-[0_24px_70px_rgba(27,17,58,0.22)] sm:px-8 sm:py-9">
        <div className="pointer-events-none absolute -end-16 -top-24 h-64 w-64 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -end-4 -top-12 h-44 w-44 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-28 start-1/3 h-64 w-64 rounded-full bg-white/[0.045] blur-2xl" />
        <div className="relative grid gap-7 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div className="max-w-2xl">
            <p className="mb-3 text-xs font-semibold tracking-[0.16em] text-white/80">{t('dashboard', 'welcomeEyebrow')}</p>
            <h1 className="text-2xl font-semibold leading-relaxed text-white sm:text-3xl">
              {displayName ? t('dashboard', 'welcomeBack') + ' ' + displayName : t('dashboard', 'welcomeTitle')}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-7 text-white/85 sm:text-base">{t('dashboard', 'welcomeDescription')}</p>
          </div>
          <div className="flex flex-col items-start gap-2 md:items-end">
            <span className="text-xs text-white/75">{t('dashboard', 'lastAssessment')}</span>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/10 px-4 py-2 text-sm text-white backdrop-blur">
              <span className={'h-2 w-2 rounded-full ' + (assessmentState === 'completed' ? 'bg-emerald-300' : assessmentState === 'error' ? 'bg-rose-300' : 'bg-white/60')} />
              {assessmentState === 'loading'
                ? t('dashboard', 'loadingAssessment')
                : assessmentState === 'error'
                  ? t('dashboard', 'httpGeneric')
                  : stateLabels[assessmentState]}
            </span>
          </div>
        </div>
      </section>

      {errorKey && (
        <div role="alert" className="rounded-2xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-100">
          {t('dashboard', errorKey)}
        </div>
      )}

      <section aria-label={t('dashboard', 'dashboardActions')} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Link href="/profile" className="group flex min-h-28 items-center gap-4 rounded-2xl border border-white/10 bg-[#211832] p-5 shadow-[0_12px_32px_rgba(0,0,0,0.18)] transition hover:-translate-y-0.5 hover:border-white/20 hover:bg-[#2b2140] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#83205e]">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#39296a]/70 text-white ring-1 ring-white/10"><ActionIcon kind="profile" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-white">{t('dashboard', 'profileShortcutTitle')}</span>
            <span className="mt-1 block text-xs leading-5 text-white/70">{t('dashboard', 'profileShortcutDescription')}</span>
          </span>
          <span className="text-white/60 transition group-hover:text-white"><ArrowIcon direction={direction} /></span>
        </Link>

        {(assessmentState === 'none' || assessmentState === 'inProgress' || assessmentState === 'abandoned') && (
          <Link
            href={assessmentState === 'inProgress' && assessmentId ? '/assessment/' + encodeURIComponent(assessmentId) : '/assessment'}
            className="group flex min-h-28 items-center gap-4 rounded-2xl border border-[#83205e]/25 bg-gradient-to-br from-[#39296a]/35 to-[#83205e]/20 p-5 transition hover:-translate-y-0.5 hover:border-[#83205e]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#83205e]"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#83205e]/35 text-white ring-1 ring-white/10"><ActionIcon kind="assessment" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-white">{t('dashboard', 'assessmentShortcutTitle')}</span>
              <span className="mt-1 block text-xs leading-5 text-white/75">{t('dashboard', 'assessmentShortcutDescription')}</span>
            </span>
            <span className="text-white/60 transition group-hover:text-white"><ArrowIcon direction={direction} /></span>
          </Link>
        )}

        {assessmentState === 'completed' && (
          <Link href="/matching" className="group flex min-h-28 items-center gap-4 rounded-2xl border border-[#83205e]/25 bg-gradient-to-br from-[#39296a]/35 to-[#83205e]/20 p-5 transition hover:-translate-y-0.5 hover:border-[#83205e]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#83205e]">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#83205e]/35 text-white ring-1 ring-white/10"><ActionIcon kind="explore" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-white">{t('dashboard', 'matchingShortcutTitle')}</span>
              <span className="mt-1 block text-xs leading-5 text-white/75">{t('dashboard', 'matchingShortcutDescription')}</span>
            </span>
            <span className="text-white/60 transition group-hover:text-white"><ArrowIcon direction={direction} /></span>
          </Link>
        )}

        <Link href="/" className="group flex min-h-28 items-center gap-4 rounded-2xl border border-white/10 bg-[#211832] p-5 shadow-[0_12px_32px_rgba(0,0,0,0.18)] transition hover:-translate-y-0.5 hover:border-white/20 hover:bg-[#2b2140] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#83205e]">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/10"><ActionIcon kind="explore" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-white">{t('dashboard', 'exploreShortcutTitle')}</span>
            <span className="mt-1 block text-xs leading-5 text-white/70">{t('dashboard', 'exploreShortcutDescription')}</span>
          </span>
          <span className="text-white/60 transition group-hover:text-white"><ArrowIcon direction={direction} /></span>
        </Link>
      </section>


      <section aria-labelledby="collaboration-spaces-title" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="collaboration-spaces-title" className="text-lg font-semibold text-white">{t('dashboard', 'collaborationTitle')}</h2>
            <p className="mt-1 max-w-2xl text-xs leading-6 text-white/70">{t('dashboard', 'collaborationDescription')}</p>
          </div>
          <span className="rounded-full border border-white/15 bg-[#2b2140] px-3 py-1.5 text-[11px] text-white/70">{t('dashboard', 'collaborationPlanned')}</span>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <article className="rounded-2xl border border-white/10 bg-[#211832] p-5 shadow-[0_12px_32px_rgba(0,0,0,0.18)]">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#39296a]/60 text-white ring-1 ring-white/10">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M3 20v-1a6 6 0 0 1 12 0v1m1-5a5 5 0 0 1 5 5" />
              </svg>
            </div>
            <h3 className="text-sm font-semibold text-white">{t('dashboard', 'referralSpaceTitle')}</h3>
            <p className="mt-2 text-xs leading-6 text-white/70">{t('dashboard', 'referralSpaceDescription')}</p>
          </article>

          <article className="rounded-2xl border border-white/10 bg-[#211832] p-5 shadow-[0_12px_32px_rgba(0,0,0,0.18)]">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#83205e]/35 text-white ring-1 ring-white/10">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="16" rx="2" /><path d="M8 4v4h8V4M7 13h3m4 0h3m-10 3h10" />
              </svg>
            </div>
            <h3 className="text-sm font-semibold text-white">{t('dashboard', 'organizationSpaceTitle')}</h3>
            <p className="mt-2 text-xs leading-6 text-white/70">{t('dashboard', 'organizationSpaceDescription')}</p>
          </article>

          <article className="rounded-2xl border border-white/10 bg-[#211832] p-5 shadow-[0_12px_32px_rgba(0,0,0,0.18)]">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.08] text-white ring-1 ring-white/10">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="8" height="7" rx="1.5" /><rect x="13" y="4" width="8" height="7" rx="1.5" /><rect x="8" y="14" width="8" height="7" rx="1.5" />
              </svg>
            </div>
            <h3 className="text-sm font-semibold text-white">{t('dashboard', 'teamSpaceTitle')}</h3>
            <p className="mt-2 text-xs leading-6 text-white/70">{t('dashboard', 'teamSpaceDescription')}</p>
          </article>
        </div>
        <p className="text-[11px] leading-5 text-white/60">{t('dashboard', 'collaborationPrivacyNote')}</p>
      </section>

      <section className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(17rem,0.85fr)]">
        <div className="min-w-0 rounded-2xl border border-white/10 bg-[#211832] p-5 shadow-[0_12px_32px_rgba(0,0,0,0.18)] shadow-[0_12px_32px_rgba(0,0,0,0.18)] sm:p-7">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-white">{t('dashboard', 'journeyTitle')}</h2>
              <p className="mt-1 text-xs leading-6 text-white/65">{t('dashboard', 'journeyDescription')}</p>
            </div>
            {assessmentState === 'completed' && <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-xs text-emerald-100">{t('dashboard', 'completed')}</span>}
          </div>

          {assessmentState === 'completed' && scores ? (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-black/10 p-4">
                  <p className="text-xs text-white/65">{t('dashboard', 'topDimension')}</p>
                  <p className="mt-2 text-lg font-semibold text-white">{topDim ? t('dashboard', DIMENSION_KEYS[topDim]) : '—'}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/10 p-4">
                  <p className="text-xs text-white/65">{t('dashboard', 'scoreScale')}</p>
                  <p className="mt-2 text-lg font-semibold text-white" dir="ltr">{t('dashboard', 'scoreScaleValue')}</p>
                </div>
              </div>

              <div className="space-y-4 pt-2">
                {DIMENSIONS.map((dimension) => (
                  <div key={dimension} className="grid grid-cols-[minmax(5.5rem,0.8fr)_minmax(0,2fr)_2.5rem] items-center gap-3 sm:grid-cols-[minmax(7rem,0.9fr)_minmax(0,2fr)_3rem]">
                    <span className="truncate text-xs text-white/85">{t('dashboard', DIMENSION_KEYS[dimension])}</span>
                    <div className="h-2.5 overflow-hidden rounded-full bg-white/10" dir="ltr">
                      <div className="h-full rounded-full bg-gradient-to-r from-[#39296a] to-[#83205e] transition-[width] duration-700" style={{ width: ((scores[dimension] / 5) * 100) + '%' }} role="img" aria-label={t('dashboard', DIMENSION_KEYS[dimension]) + ': ' + formatNumber(scores[dimension], locale) + ' / 5'} />
                    </div>
                    <span className="text-end text-xs tabular-nums text-white/85" dir="ltr">{formatNumber(scores[dimension], locale) + ' / ' + formatNumber(5, locale)}</span>
                  </div>
                ))}
              </div>
              <p className="border-t border-white/10 pt-4 text-xs leading-6 text-white/60">{t('dashboard', 'relativeHighestNote')}</p>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-white/15 bg-[#181222] px-5 py-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.07] text-white/85"><ActionIcon kind="explore" /></div>
              <h3 className="mt-4 text-base font-semibold text-white">
                {assessmentState === 'loading'
                  ? t('dashboard', 'loadingAssessment')
                  : assessmentState === 'none'
                    ? t('dashboard', 'assessmentEmptyTitle')
                    : assessmentState === 'inProgress'
                      ? t('dashboard', 'assessmentProgressTitle')
                      : assessmentState === 'abandoned'
                        ? t('dashboard', 'assessmentAbandonedTitle')
                        : t('dashboard', 'assessmentEmptyTitle')}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-white/70">
                {assessmentState === 'none'
                  ? t('dashboard', 'assessmentEmptyDescription')
                  : assessmentState === 'inProgress'
                    ? t('dashboard', 'assessmentProgressDescription')
                    : assessmentState === 'abandoned'
                      ? t('dashboard', 'assessmentAbandonedDescription')
                      : t('dashboard', 'journeyDescription')}
              </p>
            </div>
          )}
        </div>

        <aside className="space-y-5">
          <div className="rounded-2xl border border-white/10 bg-[#211832] p-5 shadow-[0_12px_32px_rgba(0,0,0,0.18)]">
            <h2 className="text-base font-semibold text-white">{t('dashboard', 'dashboardTipTitle')}</h2>
            <p className="mt-2 text-sm leading-7 text-white/70">{t('dashboard', 'dashboardTipDescription')}</p>
          </div>

          <section className="rounded-2xl border border-white/10 bg-[#211832] p-5 shadow-[0_12px_32px_rgba(0,0,0,0.18)]">
            <p className="text-xs font-semibold text-white/70">{t('dashboard', 'profileSummaryTitle')}</p>
            <h3 className="mt-2 text-base font-semibold text-white">
              {profileUser ? [profileUser.firstName, profileUser.lastName].filter(Boolean).join(' ') || displayName || '—' : displayName || '—'}
            </h3>
            <p dir="ltr" className="mt-2 text-xs text-white/65">{profileUser?.phone ?? '—'}</p>
            <Link href="/profile" className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-white/80 transition hover:text-white">
              {t('dashboard', 'profileShortcutAction')} <ArrowIcon direction={direction} />
            </Link>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#211832] p-5 shadow-[0_12px_32px_rgba(0,0,0,0.18)]">
            <p className="text-xs font-semibold text-white/70">{t('dashboard', 'reportSummaryTitle')}</p>
            {reportState === 'loading' ? (
              <p className="mt-3 text-sm text-white/70">{t('dashboard', 'reportLoading')}</p>
            ) : reportState === 'available' && latestReport ? (
              <>
                <p className="mt-3 text-sm font-semibold text-white">{t('dashboard', 'status' + latestReport.status.charAt(0) + latestReport.status.slice(1).toLowerCase())}</p>
                <p className="mt-2 text-xs text-white/60">{t('dashboard', 'createdAt')}: {formatDate(latestReport.createdAt, locale, { dateStyle: 'medium' })}</p>
                <Link href={'/report/' + encodeURIComponent(latestReport.id)} className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                  {t('dashboard', 'reportSummaryOpen')} <ArrowIcon direction={direction} />
                </Link>
              </>
            ) : (
              <p className="mt-3 text-sm leading-6 text-white/70">
                {t('dashboard', reportState === 'error' ? 'reportSummaryError' : 'reportSummaryEmpty')}
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#211832] p-5 shadow-[0_12px_32px_rgba(0,0,0,0.18)]">
            <p className="text-xs font-semibold text-white/70">{t('dashboard', 'insightProfileTitle')}</p>
            <p className="mt-3 text-sm leading-6 text-white/70">{t('dashboard', 'insightProfileUnavailable')}</p>
            <span className="mt-4 inline-flex rounded-full border border-white/10 bg-[#2b2140] px-3 py-1.5 text-[11px] text-white/60">{t('dashboard', 'collaborationPlanned')}</span>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#211832] p-5 shadow-[0_12px_32px_rgba(0,0,0,0.18)]">
            <p className="text-xs font-semibold text-white/70">{t('dashboard', 'growthPlanSummaryTitle')}</p>
            <p className="mt-3 text-sm leading-6 text-white/70">{t('dashboard', 'growthPlanUnavailable')}</p>
            <span className="mt-4 inline-flex rounded-full border border-white/10 bg-[#2b2140] px-3 py-1.5 text-[11px] text-white/60">{t('dashboard', 'collaborationPlanned')}</span>
          </section>

        </aside>
      </section>
    </main>
  );
}
