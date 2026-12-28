'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from '@/i18n/LocaleProvider';
import { apiFetch, ApiError } from '@/lib/api';
import { getUser, isAuthenticated } from '@/lib/auth';

type ChildBand = 'BAND_7_10' | 'BAND_11_14' | 'BAND_15_18';
type ChildProfile = {
  id: string;
  parentId: string;
  name: string;
  birthYear: number;
  band: ChildBand;
  createdAt: string;
};

const BAND_KEYS: Record<ChildBand, string> = {
  BAND_7_10: 'childrenBand7to10',
  BAND_11_14: 'childrenBand11to14',
  BAND_15_18: 'childrenBand15to18',
};

export default function ChildrenPage() {
  const router = useRouter();
  const { direction, locale, t } = useLocale();
  const [children, setChildren] = useState<ChildProfile[]>([]);
  const [name, setName] = useState('');
  const [birthYear, setBirthYear] = useState(String(new Date().getFullYear() - 12));
  const [band, setBand] = useState<ChildBand | ''>('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isParent, setIsParent] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [formError, setFormError] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace('/login');
      return;
    }
    const user = getUser();
    if (user?.role !== 'PARENT') {
      setIsParent(false);
      setLoading(false);
      return;
    }
    setIsParent(true);
    apiFetch<ChildProfile[]>('/child-profiles')
      .then(setChildren)
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  }, [router]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !band || !consentAccepted) return;

    setSaving(true);
    setFormError(false);
    setSuccess(false);
    try {
      const created = await apiFetch<ChildProfile>('/child-profiles', {
        method: 'POST',
        body: JSON.stringify({
          name,
          birthYear: Number(birthYear),
          band,
          consentAccepted: true,
          locale,
        }),
      });
      setChildren((current) => [created, ...current]);
      setName('');
      setConsentAccepted(false);
      setSuccess(true);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        router.replace('/login');
      } else {
        setFormError(true);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <main dir={direction} className="mx-auto w-full max-w-5xl space-y-6 pb-10">
      <section className="relative isolate overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-br from-[#39296a] via-[#49306f] to-[#83205e] px-5 py-7 sm:px-8 sm:py-9">
        <div className="pointer-events-none absolute -end-16 -top-20 h-56 w-56 rounded-full border border-white/10" />
        <div className="relative max-w-2xl">
          <p className="text-[11px] font-semibold tracking-[0.15em] text-white/60">{t('dashboard', 'connections')}</p>
          <h1 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">{t('dashboard', 'childrenPageTitle')}</h1>
          <p className="mt-3 text-sm leading-7 text-white/70">{t('dashboard', 'childrenPageDescription')}</p>
        </div>
      </section>

      {!isParent && !loading && (
        <div role="alert" className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 text-sm leading-7 text-white/70">
          {t('dashboard', 'childrenParentAccessRequired')}
        </div>
      )}

      {isParent && (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.9fr)]">
          <section className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 sm:p-7">
            <h2 className="text-lg font-semibold text-white">{t('dashboard', 'childrenAddTitle')}</h2>
            <form onSubmit={handleCreate} className="mt-6 space-y-5">
              <label className="block">
                <span className="mb-2 block text-xs font-medium text-white/65">{t('dashboard', 'childrenName')}</span>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder={t('dashboard', 'childrenNamePlaceholder')}
                  maxLength={80}
                  required
                  disabled={saving}
                  className="w-full rounded-xl border border-white/10 bg-black/15 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-[#83205e] focus:ring-2 focus:ring-[#83205e]/20 disabled:opacity-60"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-xs font-medium text-white/65">{t('dashboard', 'childrenBirthYear')}</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={new Date().getFullYear() - 18}
                    max={new Date().getFullYear() - 6}
                    value={birthYear}
                    onChange={(event) => setBirthYear(event.target.value)}
                    required
                    disabled={saving}
                    className="w-full rounded-xl border border-white/10 bg-black/15 px-4 py-3 text-sm text-white outline-none transition focus:border-[#83205e] focus:ring-2 focus:ring-[#83205e]/20 disabled:opacity-60"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-xs font-medium text-white/65">{t('dashboard', 'childrenBand')}</span>
                  <select
                    value={band}
                    onChange={(event) => setBand(event.target.value as ChildBand | '')}
                    required
                    disabled={saving}
                    className="w-full rounded-xl border border-white/10 bg-[#21183c] px-4 py-3 text-sm text-white outline-none transition focus:border-[#83205e] focus:ring-2 focus:ring-[#83205e]/20 disabled:opacity-60"
                  >
                    <option value="">{t('dashboard', 'childrenBand')}</option>
                    <option value="BAND_7_10">{t('dashboard', BAND_KEYS.BAND_7_10)}</option>
                    <option value="BAND_11_14">{t('dashboard', BAND_KEYS.BAND_11_14)}</option>
                    <option value="BAND_15_18">{t('dashboard', BAND_KEYS.BAND_15_18)}</option>
                  </select>
                </label>
              </div>

              <label className="flex items-start gap-3 rounded-xl border border-white/10 bg-black/10 p-4">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(event) => setConsentAccepted(event.target.checked)}
                  disabled={saving}
                  className="mt-1 h-4 w-4 shrink-0 accent-[#83205e]"
                />
                <span className="text-xs leading-6 text-white/65">{t('dashboard', 'childrenConsent')}</span>
              </label>

              {formError && <p role="alert" className="rounded-xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-100">{t('dashboard', 'childrenCreateError')}</p>}
              {success && <p role="status" className="rounded-xl border border-emerald-300/20 bg-emerald-300/10 px-4 py-3 text-sm text-emerald-100">{t('dashboard', 'childrenCreateSuccess')}</p>}

              <button
                type="submit"
                disabled={saving || !name.trim() || !birthYear || !band || !consentAccepted}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#39296a] to-[#83205e] px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {saving ? t('dashboard', 'childrenCreating') : t('dashboard', 'childrenCreate')}
              </button>
            </form>
          </section>

          <aside className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-white">{t('dashboard', 'childrenPageTitle')}</h2>
              <span className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-xs tabular-nums text-white/65">{children.length}</span>
            </div>

            {loading ? (
              <p className="mt-5 text-sm text-white/45">{t('common', 'loading')}</p>
            ) : loadError ? (
              <p role="alert" className="mt-5 text-sm leading-6 text-rose-200">{t('dashboard', 'childrenLoadError')}</p>
            ) : children.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-white/15 px-4 py-8 text-center">
                <h3 className="text-sm font-semibold text-white">{t('dashboard', 'childrenEmptyTitle')}</h3>
                <p className="mt-2 text-xs leading-6 text-white/50">{t('dashboard', 'childrenEmptyDescription')}</p>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {children.map((child) => (
                  <article key={child.id} className="rounded-xl border border-white/10 bg-black/10 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-white">{child.name}</h3>
                        <p className="mt-1 text-xs text-white/50">{t('dashboard', 'childrenBirthYear')}: {child.birthYear}</p>
                      </div>
                      <span className="rounded-full border border-[#83205e]/30 bg-[#83205e]/15 px-3 py-1 text-[11px] text-white/80">{t('dashboard', BAND_KEYS[child.band])}</span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}
