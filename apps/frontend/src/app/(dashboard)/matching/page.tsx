'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from '@/i18n/LocaleProvider';
import { formatNumber } from '@/i18n/format';
import { apiFetch, ApiError } from '@/lib/api';
import { isAuthenticated } from '@/lib/auth';

type Dimension = 'R' | 'I' | 'A' | 'S' | 'E' | 'C';
type MatchingJob = {
  id: string;
  titleFa: string;
  titleEn: string;
  cluster: string;
  description: string;
  riasecCode: string;
  matchedDimensions: Dimension[];
  interestScore: number;
  keySkills: string[];
  entryPath: string;
  demandStatus: string;
  tools: string[];
  restrictions: string | null;
};
type MatchingResponse = {
  assessmentId: string;
  algorithmVersion: string;
  catalogStatus: 'EMPTY' | 'READY';
  totalCatalogJobs: number;
  jobs: MatchingJob[];
};
type PageState = 'loading' | 'noAssessment' | 'emptyCatalog' | 'noResults' | 'results' | 'error';

const DIMENSION_KEYS: Record<Dimension, string> = {
  R: 'dimensionR',
  I: 'dimensionI',
  A: 'dimensionA',
  S: 'dimensionS',
  E: 'dimensionE',
  C: 'dimensionC',
};

export default function MatchingPage() {
  const router = useRouter();
  const { direction, locale, t } = useLocale();
  const [pageState, setPageState] = useState<PageState>('loading');
  const [jobs, setJobs] = useState<MatchingJob[]>([]);
  const [error, setError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace('/login');
      return;
    }

    setPageState('loading');
    setError(false);
    apiFetch<{ id: string; status: string }>('/assessment/me')
      .then(async (assessment) => {
        if (assessment.status !== 'COMPLETED') {
          setPageState('noAssessment');
          return;
        }
        const result = await apiFetch<MatchingResponse>('/matching/find-jobs', {
          method: 'POST',
          body: JSON.stringify({ assessmentId: assessment.id }),
        });
        setJobs(result.jobs ?? []);
        if (result.catalogStatus === 'EMPTY') setPageState('emptyCatalog');
        else if (!result.jobs?.length) setPageState('noResults');
        else setPageState('results');
      })
      .catch((cause) => {
        if (cause instanceof ApiError && (cause.status === 404 || cause.status === 409)) {
          setPageState('noAssessment');
        } else {
          setError(true);
          setPageState('error');
        }
      });
  }, [retryCount, router]);

  return (
    <main dir={direction} className="mx-auto w-full max-w-5xl space-y-6 pb-10">
      <section className="relative isolate overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-br from-[#39296a] via-[#49306f] to-[#83205e] px-5 py-7 sm:px-8 sm:py-9">
        <div className="pointer-events-none absolute -end-16 -top-20 h-56 w-56 rounded-full border border-white/10" />
        <div className="relative max-w-2xl">
          <p className="text-[11px] font-semibold tracking-[0.15em] text-white/60">{t('dashboard', 'matchingPageTitle')}</p>
          <h1 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">{t('dashboard', 'matchingPageTitle')}</h1>
          <p className="mt-3 text-sm leading-7 text-white/70">{t('dashboard', 'matchingPageDescription')}</p>
        </div>
      </section>

      {pageState === 'loading' && (
        <div className="animate-pulse rounded-2xl border border-white/10 bg-white/[0.045] p-7">
          <div className="h-5 w-48 rounded bg-white/10" />
          <div className="mt-5 h-24 rounded-xl bg-white/10" />
          <div className="mt-3 h-24 rounded-xl bg-white/10" />
        </div>
      )}

      {pageState === 'noAssessment' && (
        <section className="rounded-2xl border border-white/10 bg-white/[0.045] p-7 text-center">
          <h2 className="text-lg font-semibold text-white">{t('dashboard', 'matchingNoAssessmentTitle')}</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-white/55">{t('dashboard', 'matchingNoAssessmentDescription')}</p>
          <Link href="/assessment" className="mt-6 inline-flex rounded-full bg-gradient-to-r from-[#39296a] to-[#83205e] px-6 py-3 text-sm font-semibold text-white">{t('dashboard', 'assessmentStart')}</Link>
        </section>
      )}

      {pageState === 'emptyCatalog' && (
        <section className="rounded-2xl border border-white/10 bg-white/[0.045] p-7 text-center">
          <h2 className="text-lg font-semibold text-white">{t('dashboard', 'matchingEmptyCatalogTitle')}</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-white/55">{t('dashboard', 'matchingEmptyCatalogDescription')}</p>
        </section>
      )}

      {pageState === 'noResults' && (
        <section className="rounded-2xl border border-white/10 bg-white/[0.045] p-7 text-center">
          <h2 className="text-lg font-semibold text-white">{t('dashboard', 'matchingNoResultsTitle')}</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-white/55">{t('dashboard', 'matchingNoResultsDescription')}</p>
        </section>
      )}

      {pageState === 'error' && (
        <section role="alert" className="rounded-2xl border border-rose-300/20 bg-rose-300/10 p-6 text-sm text-rose-100">
          {t('dashboard', 'matchingLoadError')}
          <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="ms-3 underline underline-offset-4">{t('dashboard', 'matchingTryAgain')}</button>
        </section>
      )}

      {pageState === 'results' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-white">{t('dashboard', 'matchingResultsTitle')}</h2>
            <span className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs text-white/60">{formatNumber(jobs.length, locale)}</span>
          </div>

          <div className="grid gap-4">
            {jobs.map((job, index) => (
              <article key={job.id} className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-[#83205e]/30 bg-[#83205e]/15 px-2.5 py-1 text-[11px] text-white/75">{formatNumber(index + 1, locale)}</span>
                      <span className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[11px] text-white/55" dir="ltr">{job.riasecCode}</span>
                      {job.cluster && <span className="text-[11px] text-white/40">{job.cluster}</span>}
                    </div>
                    <h3 className="mt-3 text-lg font-semibold text-white">{locale === 'fa' ? job.titleFa : job.titleEn}</h3>
                    <p className="mt-2 text-sm leading-7 text-white/60">{job.description}</p>
                  </div>
                  <div className="min-w-28 rounded-xl border border-white/10 bg-black/10 px-4 py-3 text-center">
                    <p className="text-[10px] leading-5 text-white/45">{t('dashboard', 'matchingInterestScore')}</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums text-white" dir="ltr">{formatNumber(job.interestScore, locale) + ' / ' + formatNumber(5, locale)}</p>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 border-t border-white/10 pt-4 sm:grid-cols-2">
                  <div>
                    <h4 className="text-xs font-semibold text-white/65">{t('dashboard', 'matchingMatchedDimensions')}</h4>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {job.matchedDimensions.map((dimension) => <span key={dimension} className="rounded-full bg-white/[0.07] px-3 py-1 text-xs text-white/70">{t('dashboard', DIMENSION_KEYS[dimension])}</span>)}
                    </div>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-white/65">{t('dashboard', 'matchingKeySkills')}</h4>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {job.keySkills.map((skill) => <span key={skill} className="rounded-full bg-white/[0.07] px-3 py-1 text-xs text-white/70">{skill}</span>)}
                    </div>
                  </div>
                </div>

                {job.entryPath && (
                  <div className="mt-4 rounded-xl border border-white/10 bg-black/[0.08] p-4">
                    <h4 className="text-xs font-semibold text-white/65">{t('dashboard', 'matchingEntryPath')}</h4>
                    <p className="mt-2 text-xs leading-6 text-white/55">{job.entryPath}</p>
                  </div>
                )}
              </article>
            ))}
          </div>

          <p className="rounded-xl border border-white/10 bg-white/[0.035] p-4 text-xs leading-7 text-white/45">{t('dashboard', 'matchingMethodNote')}</p>
        </>
      )}

      {error && <span className="sr-only">{t('dashboard', 'matchingLoadError')}</span>}
    </main>
  );
}
