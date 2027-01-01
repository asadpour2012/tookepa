'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, ApiError } from '@/lib/api';
import {
  isAuthenticated,
  getUser,
  logout,
  saveUser,
  type AuthUser,
} from '@/lib/auth';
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
    <section
      dir={direction}
      className="tk-dashboard-page-content mx-auto min-h-[70vh] w-full max-w-2xl rounded-xl border border-[#d8dce4] bg-[#edeef3] p-4 shadow-sm sm:p-6"
    >
      <div className="mb-7 flex items-center gap-3 border-b border-[#e5e7eb] pb-5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#edeef3] text-[#39296a]">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="8" r="3.5" />
            <path d="M5 20a7 7 0 0 1 14 0" />
          </svg>
        </div>
        <div>
          <h1 className="text-lg font-bold text-[#252b38]">
            {t('dashboard', 'profilePage')}
          </h1>
          <p className="mt-1 text-xs text-[#777f8d]">
            {t('dashboard', 'profileDetailsTitle')}
          </p>
        </div>
      </div>

      {error && (
        <div role="alert" className="mb-5 rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-700">
          {t('dashboard', 'profileLoadError')}
        </div>
      )}

      {loading && !user ? (
        <div className="flex min-h-40 items-center justify-center">
          <p className="text-sm text-[#777f8d]">{t('common', 'loading')}</p>
        </div>
      ) : user ? (
        <div className="space-y-4">
          <form onSubmit={handleSaveProfile} className="space-y-4 rounded-lg border border-[#e5e7eb] p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-xs font-medium text-[#777f8d]">
                  {copy.firstName}
                </span>
                <input
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  placeholder={copy.firstNamePlaceholder}
                  autoComplete="given-name"
                  maxLength={80}
                  required
                  disabled={saving}
                  className="w-full rounded-lg border border-[#d8dce4] bg-white px-3 py-3 text-sm text-[#252b38] outline-none focus:border-[#6a4c99] focus:ring-2 focus:ring-[#39296a]/10 disabled:opacity-60"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-xs font-medium text-[#777f8d]">
                  {copy.lastName}
                </span>
                <input
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  placeholder={copy.lastNamePlaceholder}
                  autoComplete="family-name"
                  maxLength={80}
                  required
                  disabled={saving}
                  className="w-full rounded-lg border border-[#d8dce4] bg-white px-3 py-3 text-sm text-[#252b38] outline-none focus:border-[#6a4c99] focus:ring-2 focus:ring-[#39296a]/10 disabled:opacity-60"
                />
              </label>
            </div>

            {saveError && (
              <p role="alert" className="text-sm text-red-600">
                {copy.saveError}
              </p>
            )}
            {saved && (
              <p role="status" className="text-sm text-[#39734b]">
                {copy.saved}
              </p>
            )}

            <button
              type="submit"
              disabled={saving || !firstName.trim() || !lastName.trim()}
              className="rounded-lg bg-gradient-to-l from-[#83205e] to-[#39296a] px-5 py-3 text-sm font-bold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? copy.saving : copy.save}
            </button>
          </form>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-[#e5e7eb] bg-[#fafbfc] p-4">
              <p className="mb-2 text-xs font-medium text-[#777f8d]">
                {t('dashboard', 'phoneLabel')}
              </p>
              <p dir="ltr" className="text-sm font-semibold text-[#252b38]">
                {user.phone}
              </p>
            </div>

            <div className="rounded-lg border border-[#e5e7eb] bg-[#fafbfc] p-4">
              <p className="mb-2 text-xs font-medium text-[#777f8d]">
                {t('dashboard', 'roleLabel')}
              </p>
              <p className="text-sm font-semibold text-[#252b38]">
                {user.role}
              </p>
            </div>

            <div className="rounded-lg border border-[#e5e7eb] bg-[#fafbfc] p-4 sm:col-span-2">
              <p className="mb-2 text-xs font-medium text-[#777f8d]">
                {t('dashboard', 'userIdLabel')}
              </p>
              <p dir="ltr" className="break-all text-sm font-medium text-[#252b38]">
                {user.id}
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
