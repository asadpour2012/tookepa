'use client';

import { useState } from 'react';
import { useLocale } from '@/i18n/LocaleProvider';

// P134: Beta invite form (تصمیم ۱۱ — کانال‌های بتا: والدین/مدارس)
type InviteRole = 'PARENT' | 'SCHOOL';

export default function InvitePage() {
  const { t, direction } = useLocale();
  const [role, setRole] = useState<InviteRole>('PARENT');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000'}/invites`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role, name, phone }),
        },
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setSubmitted(true);
    } catch (err) {
      setError(`${t('invite', 'errorPrefix')}: ${String(err)}`);
    }
  }

  if (submitted) {
    return (
      <main dir={direction} className="mx-auto max-w-md p-6">
        <h1 className="mb-4 text-xl font-bold">{t('invite', 'successTitle')}</h1>
        <p className="text-sm text-gray-600">
          {t('invite', 'successDescription')}
        </p>
      </main>
    );
  }

  return (
    <main dir={direction} className="mx-auto max-w-md p-6">
      <h1 className="mb-6 text-xl font-bold">{t('invite', 'title')}</h1>
      <p className="mb-4 text-sm text-gray-600">
        {t('invite', 'description')}
      </p>
      {error && <p className="mb-3 rounded bg-red-50 p-2 text-xs text-red-700">{error}</p>}
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium">{t('invite', 'role')}</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as InviteRole)}
            className="w-full rounded border p-2"
          >
            <option value="PARENT">{t('invite', 'parent')}</option>
            <option value="SCHOOL">{t('invite', 'school')}</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">{t('invite', 'name')}</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded border p-2"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">{t('invite', 'phone')}</label>
          <input
            required
            type="tel"
            pattern="09[0-9]{9}"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded border p-2 tabular-nums"
            placeholder="09xxxxxxxxx"
          />
        </div>
        <button
          type="submit"
          className="w-full rounded-lg bg-blue-600 px-4 py-2 text-white"
        >
          <span className="inline-flex items-center justify-center gap-2">
            <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="10" cy="7" r="4" />
              <path d="M20 8v6m-3-3h6" />
            </svg>
            <span>{t('invite', 'submit')}</span>
          </span>
        </button>
      </form>
    </main>
  );
}