'use client';

import { useState } from 'react';

// P134: Beta invite form (تصمیم ۱۱ — کانال‌های بتا: والدین/مدارس)
type InviteRole = 'PARENT' | 'SCHOOL';

export default function InvitePage() {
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
      setError(`ثبت دعوت ناموفق: ${String(err)}`);
    }
  }

  if (submitted) {
    return (
      <main dir="rtl" className="mx-auto max-w-md p-6">
        <h1 className="mb-4 text-xl font-bold">ثبت شد ✅</h1>
        <p className="text-sm text-gray-600">
          درخواست شما ثبت شد. تیم tookepa در اولین فرصت با شما تماس می‌گیرد.
        </p>
      </main>
    );
  }

  return (
    <main dir="rtl" className="mx-auto max-w-md p-6">
      <h1 className="mb-6 text-xl font-bold">دعوت به بتای tookepa</h1>
      <p className="mb-4 text-sm text-gray-600">
        برای دریافت دسترسی زودهنگام، فرم زیر را تکمیل کنید.
      </p>
      {error && <p className="mb-3 rounded bg-red-50 p-2 text-xs text-red-700">{error}</p>}
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium">نقش</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as InviteRole)}
            className="w-full rounded border p-2"
          >
            <option value="PARENT">والد/سرپرست</option>
            <option value="SCHOOL">مدرسه/مشاور</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">نام</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded border p-2"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">شماره موبایل</label>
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
          ثبت درخواست
        </button>
      </form>
    </main>
  );
}