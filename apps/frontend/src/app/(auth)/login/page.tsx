'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, ApiError } from '@/lib/api';
import { isAuthenticated, logout, saveToken, type AuthUser } from '@/lib/auth';
import { ConstellationScene } from '@/components/three/ConstellationScene';
import { useLocale } from '@/i18n/LocaleProvider';

interface VerifyResponse {
  accessToken: string;
  user: AuthUser;
}

export default function LoginPage() {
  const { t, direction } = useLocale();
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [code, setCode] = useState('');
  const [codeFocused, setCodeFocused] = useState(false);
  const verifyInFlight = useRef(false);
  const [authMethod, setAuthMethod] = useState<'sms' | 'totp'>('sms');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [loginAccess, setLoginAccess] = useState<
    'checking' | 'allowed' | 'redirecting' | 'error'
  >('checking');

  useEffect(() => {
    setMounted(true);
    setReducedMotion(
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    );
  }, []);

  useEffect(() => {
    let active = true;

    async function redirectAuthenticatedUser() {
      if (!isAuthenticated()) {
        setLoginAccess('allowed');
        return;
      }

      try {
        await apiFetch<{ user: AuthUser }>('/auth/me');

        if (!active) return;

        const lastDashboardPath = sessionStorage.getItem(
          'tookepa_last_dashboard_path',
        );

        const destination =
          lastDashboardPath &&
          (lastDashboardPath.startsWith('/dashboard') ||
            lastDashboardPath.startsWith('/profile') ||
            lastDashboardPath.startsWith('/report')) &&
          !lastDashboardPath.startsWith('//')
            ? lastDashboardPath
            : '/dashboard';

        setLoginAccess('redirecting');
        router.replace(destination);
      } catch (err) {
        if (!active) return;

        if (err instanceof ApiError && err.status === 401) {
          logout();
          setLoginAccess('allowed');
          return;
        }

        setLoginAccess('error');
      }
    }

    void redirectAuthenticatedUser();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!/^09\d{9}$/.test(phone)) {
      setError(t('login', 'invalidPhone'));
      return;
    }

    setLoading(true);
    try {
      const result = await apiFetch<{ sent: boolean; method?: 'sms' | 'totp' }>('/auth/request-otp', {
        method: 'POST',
        body: JSON.stringify({ phone }),
      });
      setAuthMethod(result.method === 'totp' ? 'totp' : 'sms');
      setStep('otp');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('login', 'sendCodeError'));
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(
    e?: React.FormEvent,
    submittedCode: string = code,
  ) {
    e?.preventDefault();

    if (verifyInFlight.current) return;

    setError(null);

    if (!/^\d{6}$/.test(submittedCode)) {
      setError(t('login', 'invalidCode'));
      return;
    }

    verifyInFlight.current = true;
    setLoading(true);
    try {
      const res = await apiFetch<VerifyResponse>('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ phone, code: submittedCode }),
      });
      saveToken(res.accessToken, res.user);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('login', 'verifyCodeError'));
    } finally {
      verifyInFlight.current = false;
      setLoading(false);
    }
  }

  if (loginAccess !== 'allowed') {
    return (
      <main
        dir={direction}
        className="flex min-h-screen items-center justify-center bg-[#090615] px-4 text-white"
      >
        <div className="text-center">
          {loginAccess === 'error' ? (
            <>
              <p className="text-sm font-medium">
                {direction === 'rtl'
                  ? 'بررسی وضعیت ورود امکان‌پذیر نیست.'
                  : 'Unable to verify your session.'}
              </p>
              <p className="mt-2 text-xs text-white/60">
                {direction === 'rtl'
                  ? 'لطفاً اتصال و سرویس را بررسی و دوباره تلاش کنید.'
                  : 'Check your connection and try again.'}
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-5 rounded-lg bg-gradient-to-l from-[#83205e] to-[#39296a] px-5 py-2.5 text-sm font-semibold text-white"
              >
                {direction === 'rtl' ? 'تلاش دوباره' : 'Try again'}
              </button>
            </>
          ) : (
            <>
              <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white" />
              <p className="text-sm text-white/70">
                {direction === 'rtl'
                  ? 'در حال بررسی وضعیت ورود...'
                  : 'Checking your session...'}
              </p>
            </>
          )}
        </div>
      </main>
    );
  }

  return (
    <main
      dir={direction}
      className="relative isolate flex h-screen h-dvh min-h-0 items-center justify-center overflow-hidden bg-[#090615] px-4 py-3 sm:px-6"
    >
      {/* Static galaxy appears immediately, then gives way to the live scene. */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <picture
          className="absolute inset-0 block"
          style={{
            opacity: sceneReady && !reducedMotion ? 0 : 1,
            transition: 'opacity 1200ms ease',
          }}
        >
          <source
            media="(max-width: 767px)"
            srcSet="/images/galaxy/tookepa-galaxy-750x1334.png"
          />
          <source
            media="(max-width: 1199px)"
            srcSet="/images/galaxy/tookepa-galaxy-1024x1365.png"
          />
          <img
            src="/images/galaxy/tookepa-galaxy-1920x1080.png"
            alt=""
            className="h-full w-full object-cover"
          />
        </picture>

        {mounted && !reducedMotion && (
          <div
            className="absolute inset-0"
            style={{
              opacity: sceneReady ? 0.9 : 0,
              transition: 'opacity 1400ms ease',
            }}
          >
            <ConstellationScene onReady={() => setSceneReady(true)} />
          </div>
        )}

        <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(9,6,21,0.42),rgba(22,10,39,0.25)_48%,rgba(9,6,21,0.72))]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_10%,rgba(9,6,21,0.48)_100%)]" />
      </div>

      <div className="relative z-10 flex max-h-full w-full max-w-md flex-col items-center justify-center">
        <div className="mb-4 shrink-0 text-center">
          <Link href="/" className="inline-block transition-opacity hover:opacity-80">
            <Image
              src="/logo.png"
              alt={t('login', 'logoAlt')}
              width={300}
              height={300}
              unoptimized
              priority
              className="mx-auto h-16 w-16 object-contain"
            />
            <p className="text-sm font-medium tracking-wide text-white/75">
              {t('login', 'tagline')}
            </p>
          </Link>
        </div>

        <div className="w-full">
          <Link
            href="/"
            aria-label="Home"
            title="بازگشت به صفحه اصلی"
            className="mr-auto flex w-fit items-center justify-center p-1 text-white/75 transition hover:text-white"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-5 w-5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 12H5" />
              <path d="m12 19-7-7 7-7" />
            </svg>
          </Link>
          <section className="w-full shrink-0 overflow-hidden rounded-[26px] border border-white/25 bg-[linear-gradient(145deg,rgba(57,41,106,0.025),rgba(20,12,39,0.045)_55%,rgba(131,32,94,0.025))] p-5 shadow-[0_16px_50px_rgba(0,0,0,0.10),0_0_30px_rgba(57,41,106,0.05)] backdrop-blur-[5px] sm:p-7">
          <div className="mb-5 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/5 shadow-[0_0_24px_rgba(131,32,94,0.18)]">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-7 w-7 text-white"
                aria-hidden="true"
              >
                <rect
                  x="5"
                  y="10"
                  width="14"
                  height="11"
                  rx="2"
                  stroke="currentColor"
                  strokeWidth="1.6"
                />
                <path
                  d="M8 10V7a4 4 0 1 1 8 0v3"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <h1 className="text-2xl font-extrabold text-white sm:text-[28px]">
              {step === 'phone'
                ? t('login', 'welcomeTitle')
                : t('login', 'verifyTitle')}
            </h1>
            <p className="mt-3 text-sm leading-7 text-white/65">
              {step === 'phone'
                ? t('login', 'phoneDescription')
                : t('login', 'codeDescription')}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-300/25 bg-red-500/10 px-4 py-3 text-sm leading-6 text-red-100"
            >
              {error}
            </div>
          )}

          {step === 'phone' ? (
            <form onSubmit={handleRequestOtp} className="space-y-5">
              <label className="block">
                <input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  dir="ltr"
                  placeholder={t('login', 'phonePlaceholder')}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-white/20 bg-black/20 px-4 py-4 text-start text-base text-white outline-none transition placeholder:text-white/35 focus:border-[#b66aab] focus:ring-2 focus:ring-[#83205e]/40 disabled:opacity-50"
                  maxLength={11}
                  disabled={loading}
                  required
                />
              </label>

              <button
                type="submit"
                className="group relative w-full overflow-hidden rounded-xl bg-gradient-to-l from-[#83205e] to-[#39296a] px-5 py-4 font-bold text-white shadow-[0_8px_28px_rgba(90,27,91,0.35)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_34px_rgba(131,32,94,0.4)] disabled:cursor-not-allowed disabled:opacity-60"
                disabled={loading}
              >
                <span className="relative z-10 inline-flex items-center justify-center gap-2">
                  <svg className={`h-[18px] w-[18px] ${loading ? 'animate-spin' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {loading ? <path d="M21 12a9 9 0 1 1-2.64-6.36" /> : <path d="M21 15a4 4 0 0 1-4 4H7l-4 2V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z" />}
                  </svg>
                  <span>
                    {loading
                      ? t('login', 'sendingCode')
                      : t('login', 'requestCode')}
                  </span>
                </span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-center text-sm leading-6 text-white/75">
                {authMethod === 'totp'
                  ? direction === 'rtl'
                    ? 'کد شش‌رقمی فعلی را از برنامه Authenticator خود وارد کنید.'
                    : 'Enter the current six-digit code from your authenticator app.'
                  : <>
                      {t('login', 'codeSentTo')}{' '}
                      <span dir="ltr" className="inline-block font-semibold text-white">
                        {phone}
                      </span>{' '}
                      {t('login', 'codeSentSuffix')}
                    </>}
              </p>

              <label className="block">
                <span className="mb-3 block text-sm font-medium text-white/85">
                  {authMethod === 'totp'
                    ? direction === 'rtl' ? 'کد برنامه احراز هویت' : 'Authenticator code'
                    : t('login', 'codeLabel')}
                </span>
                <div className="relative flex items-center justify-center gap-2" dir="ltr">
                  {Array.from({ length: 6 }, (_, index) => {
                    const isActiveCell =
                      codeFocused && index === code.length && code.length < 6;

                    return (
                      <span
                        key={index}
                        aria-hidden="true"
                        className={`flex h-12 min-w-0 flex-1 max-w-12 items-center justify-center rounded-xl border bg-black/25 text-2xl font-bold text-white transition sm:h-14 ${
                          isActiveCell
                            ? 'border-[#b66aab] bg-white/10 ring-2 ring-[#83205e]/45'
                            : code[index]
                              ? 'border-[#b66aab]/80 bg-white/10'
                              : 'border-white/25'
                        }`}
                      >
                        {code[index] || (
                          isActiveCell ? (
                            <span className="h-6 w-0.5 animate-pulse rounded-full bg-white" />
                          ) : ''
                        )}
                      </span>
                    );
                  })}
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    aria-label={authMethod === 'totp' ? (direction === 'rtl' ? 'کد برنامه احراز هویت' : 'Authenticator code') : t('login', 'codeLabel')}
                    dir="ltr"
                    value={code}
                    onChange={(e) => {
                      const nextCode = e.target.value.replace(/\D/g, '').slice(0, 6);
                      setCode(nextCode);

                      if (nextCode.length === 6) {
                        void handleVerifyOtp(undefined, nextCode);
                      }
                    }}
                    className="absolute inset-0 h-full w-full cursor-text opacity-0"
                    onFocus={() => setCodeFocused(true)}
                    onBlur={() => setCodeFocused(false)}
                    maxLength={6}
                    disabled={loading}
                    required
                  />
                </div>
              </label>

              <button
                type="submit"
                className="w-full rounded-xl bg-gradient-to-l from-[#83205e] to-[#39296a] px-5 py-4 font-bold text-white shadow-[0_8px_28px_rgba(90,27,91,0.35)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_34px_rgba(131,32,94,0.4)] disabled:cursor-not-allowed disabled:opacity-60"
                disabled={loading}
              >
                <span className="inline-flex items-center justify-center gap-2">
                  <svg className={`h-[18px] w-[18px] ${loading ? 'animate-spin' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {loading ? <path d="M21 12a9 9 0 1 1-2.64-6.36" /> : <><path d="M9 12l2 2 4-4" /><path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z" /></>}
                  </svg>
                  <span>
                    {loading
                      ? t('login', 'verifyingCode')
                      : t('login', 'verifyAndLogin')}
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep('phone');
                  setCode('');
                  setCodeFocused(false);
                  setError(null);
                }}
                className="w-full py-2 text-sm text-white/65 transition hover:text-white disabled:opacity-50"
                disabled={loading}
              >
                <span className="inline-flex items-center justify-center gap-2">
                  <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
                  </svg>
                  <span>{t('login', 'changePhone')}</span>
                </span>
              </button>
            </form>
          )}

          <div className="mt-5 border-t border-white/10 pt-3 text-center">
            <p className="text-xs leading-6 text-white/45">
              {t('login', 'loginNotice')}
            </p>
          </div>
          </section>
        </div>

        <p className="mt-3 shrink-0 text-[11px] text-white/35">
          {t('login', 'footerTagline')}
        </p>
      </div>
    </main>
  );
}
