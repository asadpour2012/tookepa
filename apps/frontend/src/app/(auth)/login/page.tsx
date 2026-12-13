'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, ApiError } from '@/lib/api';
import { saveToken, type AuthUser } from '@/lib/auth';

interface VerifyResponse {
  accessToken: string;
  user: AuthUser;
}

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^09\d{9}$/.test(phone)) {
      setError('شماره موبایل باید با 09 شروع و ۱۱ رقم باشد');
      return;
    }
    setLoading(true);
    try {
      await apiFetch<{ sent: boolean }>('/auth/request-otp', {
        method: 'POST',
        body: JSON.stringify({ phone }),
      });
      setStep('otp');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'خطا در ارسال کد');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^\d{6}$/.test(code)) {
      setError('کد باید ۶ رقم باشد');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<VerifyResponse>('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ phone, code }),
      });
      saveToken(res.accessToken, res.user);
      router.push('/profile');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'خطا در تأیید کد');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="card w-full max-w-md">
        <h2 className="text-2xl font-bold text-center mb-2">ورود به tookepa</h2>
        <p className="text-sm text-gray-500 text-center mb-6">
          {step === 'phone'
            ? 'شماره موبایل خود را وارد کنید'
            : 'کد ۶ رقمی ارسال‌شده را وارد کنید'}
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm">
            {error}
          </div>
        )}

        {step === 'phone' ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <input
              type="tel"
              inputMode="numeric"
              placeholder="09123456789"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input-field"
              maxLength={11}
              disabled={loading}
            />
            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? 'در حال ارسال...' : 'دریافت کد'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <p className="text-sm text-gray-600 text-center">
              کد به {phone} ارسال شد (در dev: console بک‌اند)
            </p>
            <input
              type="text"
              inputMode="numeric"
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="input-field text-center text-2xl tracking-widest"
              maxLength={6}
              disabled={loading}
            />
            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? 'در حال تأیید...' : 'تأیید و ورود'}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep('phone');
                setCode('');
                setError(null);
              }}
              className="text-sm text-gray-500 hover:text-gray-700 w-full"
              disabled={loading}
            >
              تغییر شماره
            </button>
          </form>
        )}
      </div>
    </main>
  );
}