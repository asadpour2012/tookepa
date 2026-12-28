'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, ApiError } from '@/lib/api';
import { isAuthenticated, getUser, logout, saveUser, type AuthUser } from '@/lib/auth';
import { useLocale } from '@/i18n/LocaleProvider';

interface MeResponse {
  user: AuthUser;
}

const COPY = {
  fa: {
    firstName: 'نام',
    lastName: 'نام خانوادگی',
    firstNamePlaceholder: 'نام کوچک',
    lastNamePlaceholder: 'نام خانوادگی',
    save: 'ذخیره تغییرات',
    saving: 'در حال ذخیره...',
    saved: 'اطلاعات پروفایل ذخیره شد.',
    saveError: 'ذخیره اطلاعات انجام نشد. دوباره تلاش کن.',
  },
  en: {
    firstName: 'First name',
    lastName: 'Last name',
    firstNamePlaceholder: 'First name',
    lastNamePlaceholder: 'Last name',
    save: 'Save changes',
    saving: 'Saving...',
    saved: 'Profile details saved.',
    saveError: 'Could not save your profile. Please try again.',
  },
  ar: {
    firstName: 'الاسم الأول',
    lastName: 'اسم العائلة',
    firstNamePlaceholder: 'الاسم الأول',
    lastNamePlaceholder: 'اسم العائلة',
    save: 'حفظ التغييرات',
    saving: 'جارٍ الحفظ...',
    saved: 'تم حفظ معلومات الملف الشخصي.',
    saveError: 'تعذر حفظ الملف الشخصي. حاول مرة أخرى.',
  },
  zh: {
    firstName: '名字',
    lastName: '姓氏',
    firstNamePlaceholder: '名字',
    lastNamePlaceholder: '姓氏',
    save: '保存更改',
    saving: '正在保存...',
    saved: '个人资料已保存。',
    saveError: '无法保存个人资料，请重试。',
  },
} as const;

function ProfileIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 21v-1.5a7 7 0 0 1 14 0V21" />
    </svg>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { direction, locale, t } = useLocale();
  const copy = COPY[locale];
  const [user, setUser] = useState<AuthUser | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace('/login');
      return;
    }

    const cachedUser = getUser();
    if (cachedUser) {
      setUser(cachedUser);
      setFirstName(cachedUser.firstName ?? '');
      setLastName(cachedUser.lastName ?? '');
    }

    apiFetch<MeResponse>('/auth/me')
      .then((res) => {
        setUser(res.user);
        setFirstName(res.user.firstName ?? '');
        setLastName(res.user.lastName ?? '');
        saveUser(res.user);
        setLoading(false);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          logout();
          router.replace('/login');
        } else {
          setError(true);
          setLoading(false);
        }
      });
  }, [router]);

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setSaveError(false);
    setSaved(false);
    try {
      const response = await apiFetch<MeResponse>('/users/me', {
        method: 'PATCH',
        body: JSON.stringify({ firstName, lastName }),
      });
      setUser(response.user);
      setFirstName(response.user.firstName ?? '');
      setLastName(response.user.lastName ?? '');
      saveUser(response.user);
      setSaved(true);
    } catch {
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main dir={direction} className="mx-auto w-full max-w-5xl space-y-6 pb-10">
      <section className="relative isolate overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-br from-[#39296a] via-[#49306f] to-[#83205e] px-5 py-7 sm:px-8 sm:py-9">
        <div className="pointer-events-none absolute -end-16 -top-20 h-56 w-56 rounded-full border border-white/10" />
        <div className="relative flex flex-wrap items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-white">
            <ProfileIcon />
          </div>
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold tracking-[0.15em] text-white/60">{t('dashboard', 'profileWorkspaceEyebrow')}</p>
            <h1 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">{t('dashboard', 'profilePage')}</h1>
            <p className="mt-2 text-sm leading-7 text-white/70">{t('dashboard', 'profileWorkspaceDescription')}</p>
          </div>
        </div>
      </section>

      {error && (
        <div role="alert" className="rounded-2xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-100">
          {t('dashboard', 'profileLoadError')}
        </div>
      )}

      {loading && !user ? (
        <div className="animate-pulse rounded-2xl border border-white/10 bg-white/[0.045] p-8">
          <div className="h-5 w-40 rounded bg-white/10" />
          <p className="mt-3 text-xs text-white/40">{t('common', 'loading')}</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="h-12 rounded-xl bg-white/10" />
            <div className="h-12 rounded-xl bg-white/10" />
          </div>
        </div>
      ) : user ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(16rem,0.8fr)]">
          <section className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 sm:p-7">
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-white">{t('dashboard', 'profileDetailsTitle')}</h2>
              <p className="mt-2 text-xs leading-6 text-white/50">{t('dashboard', 'profileAccountDescription')}</p>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-xs font-medium text-white/65">{copy.firstName}</span>
                  <input
                    value={firstName}
                    onChange={(event) => setFirstName(event.target.value)}
                    placeholder={copy.firstNamePlaceholder}
                    autoComplete="given-name"
                    maxLength={80}
                    required
                    disabled={saving}
                    className="w-full rounded-xl border border-white/10 bg-black/15 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-[#83205e] focus:ring-2 focus:ring-[#83205e]/20 disabled:opacity-60"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-xs font-medium text-white/65">{copy.lastName}</span>
                  <input
                    value={lastName}
                    onChange={(event) => setLastName(event.target.value)}
                    placeholder={copy.lastNamePlaceholder}
                    autoComplete="family-name"
                    maxLength={80}
                    required
                    disabled={saving}
                    className="w-full rounded-xl border border-white/10 bg-black/15 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-[#83205e] focus:ring-2 focus:ring-[#83205e]/20 disabled:opacity-60"
                  />
                </label>
              </div>

              {saveError && <p role="alert" className="rounded-xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-100">{copy.saveError}</p>}
              {saved && <p role="status" className="rounded-xl border border-emerald-300/20 bg-emerald-300/10 px-4 py-3 text-sm text-emerald-100">{copy.saved}</p>}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
                <span className="text-xs text-white/40">{t('dashboard', 'profileWorkspaceDescription')}</span>
                <button
                  type="submit"
                  disabled={saving || !firstName.trim() || !lastName.trim()}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#39296a] to-[#83205e] px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {saving ? copy.saving : copy.save}
                </button>
              </div>
            </form>
          </section>

          <aside className="space-y-5">
            <section className="rounded-2xl border border-white/10 bg-white/[0.045] p-5">
              <h2 className="text-base font-semibold text-white">{t('dashboard', 'profileAccountTitle')}</h2>
              <div className="mt-5 space-y-4">
                <div>
                  <p className="text-xs text-white/45">{t('dashboard', 'phoneLabel')}</p>
                  <p dir="ltr" className="mt-1 text-sm font-medium text-white">{user.phone}</p>
                </div>
                <div className="border-t border-white/10 pt-4">
                  <p className="text-xs text-white/45">{t('dashboard', 'roleLabel')}</p>
                  <p className="mt-1 text-sm font-medium text-white">{user.role}</p>
                </div>
                <div className="border-t border-white/10 pt-4">
                  <p className="text-xs text-white/45">{t('dashboard', 'userIdLabel')}</p>
                  <p dir="ltr" className="mt-1 break-all text-xs text-white/70">{user.id}</p>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-[#83205e]/25 bg-gradient-to-br from-[#39296a]/30 to-[#83205e]/15 p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white"><ProfileIcon /></div>
              <h2 className="mt-4 text-sm font-semibold text-white">{t('dashboard', 'profileAccountTitle')}</h2>
              <p className="mt-2 text-xs leading-6 text-white/55">{t('dashboard', 'profileWorkspaceDescription')}</p>
            </section>
          </aside>
        </div>
      ) : null}
    </main>
  );
}
