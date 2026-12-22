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

  if (loading && !user) {
    return (
      <main dir={direction} className="flex min-h-screen items-center justify-center">
        <p className="text-gray-500">{t('common', 'loading')}</p>
      </main>
    );
  }

  return (
    <main dir={direction} className="min-h-screen p-6">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold">{t('dashboard', 'profilePage')}</h1>
          <button
            type="button"
            onClick={handleLogout}
            className="text-sm text-red-600 hover:text-red-700"
          >
            <span className="inline-flex items-center gap-2">
              <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <path d="M16 17l5-5-5-5" />
                <path d="M21 12H9" />
              </svg>
              <span>{t('common', 'logout')}</span>
            </span>
          </button>
        </div>

        {error && (
          <div role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {t('dashboard', 'profileLoadError')}
          </div>
        )}

        {user && (
          <div className="card mb-4">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-primary text-2xl font-bold text-white">
                {user.phone.slice(-2)}
              </div>
              <div>
                <p className="text-lg font-bold" dir="ltr">
                  {user.phone}
                </p>
                <p className="text-xs text-gray-400">
                  {t('dashboard', 'roleLabel')}: {user.role}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="card">
          <h2 className="mb-4 font-bold">{t('dashboard', 'comingSoon')}</h2>
          <ul className="space-y-2 text-sm text-gray-600">
            <li>• {t('dashboard', 'plannedAssessment')}</li>
            <li>• {t('dashboard', 'plannedGrowth')}</li>
            <li>• {t('dashboard', 'plannedAssistant')}</li>
          </ul>
        </div>
      </div>
    </main>
  );
}