'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, ApiError } from '@/lib/api';
import { isAuthenticated, getUser, logout, type AuthUser } from '@/lib/auth';

interface MeResponse {
  user: AuthUser;
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
          setError('خطا در دریافت اطلاعات کاربر');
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
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">در حال بارگذاری...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen p-6">
      <div className="max-w-2xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">پروفایل کاربری</h1>
          <button
            onClick={handleLogout}
            className="text-sm text-red-600 hover:text-red-700"
          >
            <span className="inline-flex items-center gap-2">
              <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <path d="M16 17l5-5-5-5" />
                <path d="M21 12H9" />
              </svg>
              <span>خروج</span>
            </span>
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm">
            {error}
          </div>
        )}

        {user && (
          <div className="card mb-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-brand-primary text-white flex items-center justify-center text-2xl font-bold">
                {user.phone.slice(-2)}
              </div>
              <div>
                <p className="font-bold text-lg" dir="ltr">
                  {user.phone}
                </p>
                <p className="text-xs text-gray-400">نقش: {user.role}</p>
              </div>
            </div>
          </div>
        )}

        <div className="card">
          <h2 className="font-bold mb-4">به‌زودی</h2>
          <ul className="space-y-2 text-sm text-gray-600">
            <li>• ارزیابی استعداد (فاز ۱ — P77)</li>
            <li>• برنامه‌ریزی رشد فردی (فاز ۲ — تصمیم ۴۱)</li>
            <li>• دستیار هوش مصنوعی (فاز ۲ — تصمیم ۴۲)</li>
          </ul>
        </div>
      </div>
    </main>
  );
}