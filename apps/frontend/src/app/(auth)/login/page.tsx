'use client';

import { useState } from 'react';

export default function LoginPage() {
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [code, setCode] = useState('');

  function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!/^09\d{9}$/.test(phone)) {
      alert('شماره موبایل باید با 09 شروع و ۱۱ رقم باشد');
      return;
    }
    // TODO (P76): اتصال به POST /auth/request-otp
    console.log('[MOCK] requestOtp:', phone);
    setStep('otp');
  }

  function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      alert('کد باید ۶ رقم باشد');
      return;
    }
    // TODO (P76): اتصال به POST /auth/verify-otp + ذخیره JWT
    console.log('[MOCK] verifyOtp:', phone, code);
    alert('ورود موفق (mock) — اتصال واقعی در P76');
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="card w-full max-w-md">
        <h2 className="text-2xl font-bold text-center mb-2">ورود به tookepa</h2>
        <p className="text-sm text-gray-500 text-center mb-6">
          {step === 'phone' ? 'شماره موبایل خود را وارد کنید' : 'کد ۶ رقمی ارسال‌شده را وارد کنید'}
        </p>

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
            />
            <button type="submit" className="btn-primary w-full">
              دریافت کد
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <p className="text-sm text-gray-600 text-center">
              کد به {phone} ارسال شد
            </p>
            <input
              type="text"
              inputMode="numeric"
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="input-field text-center text-2xl tracking-widest"
              maxLength={6}
            />
            <button type="submit" className="btn-primary w-full">
              تأیید و ورود
            </button>
            <button
              type="button"
              onClick={() => setStep('phone')}
              className="text-sm text-gray-500 hover:text-gray-700 w-full"
            >
              تغییر شماره
            </button>
          </form>
        )}
      </div>
    </main>
  );
}