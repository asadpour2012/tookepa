'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, ApiError } from '@/lib/api';
import { isAuthenticated, getUser, logout, type AuthUser } from '@/lib/auth';
import { useLocale } from '@/i18n/LocaleProvider';

interface MeResponse {
  user: AuthUser;
}

export default function ProfilePage() {
  const router = useRouter();
  const { direction, t } = useLocale();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace('/login');
      return;
    }

    setUser(getUser());

    apiFetch<MeResponse>('/auth/me')
      .then((res) => {
        setUser(res.user);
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

  function handleLogout() {
    logout();
    router.replace('/login');
  }

  return (
    <section
      dir={direction}
      className="mx-auto min-h-[300px] w-full max-w-2xl rounded-xl border border-[#d8dce4] bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="mb-7 flex items-center gap-3 border-b border-[#e5e7eb] pb-5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#edeef3] text-[#0862d9]">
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
      ) : null}
    </section>
  );
}