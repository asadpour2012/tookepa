'use client';

import { useEffect, useState } from 'react';

// P142: Admin overview — Nexus KPI + activity timeline + data table
type Invite = { id: string; role: string; name: string; phone: string; status: string; createdAt: string };

export default function AdminPage() {
  const [invites, setInvites] = useState<Invite[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000'}/invites`, {
      credentials: 'include',
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data: Invite[]) => setInvites(data))
      .catch((e) => setError(`خطا: ${String(e)}`));
  }, []);

  const pending = invites.filter((i) => i.status === 'PENDING').length;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <h1 className="text-3xl font-light">نمای کلی</h1>

      {error && <div className="liquid-glass rounded-xl p-4 text-sm text-red-400">{error}</div>}

      {/* KPI grid (Nexus) */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="liquid-glass rounded-2xl p-6">
          <p className="text-xs text-white/40">کل دعوت‌ها</p>
          <p className="mt-2 text-2xl font-light tabular-nums">{invites.length}</p>
        </div>
        <div className="liquid-glass rounded-2xl p-6">
          <p className="text-xs text-white/40">در انتظار</p>
          <p className="mt-2 text-2xl font-light tabular-nums text-amber-400">{pending}</p>
        </div>
        <div className="liquid-glass rounded-2xl p-6">
          <p className="text-xs text-white/40">تأیید شده</p>
          <p className="mt-2 text-2xl font-light tabular-nums text-green-400">
            {invites.filter((i) => i.status === 'APPROVED').length}
          </p>
        </div>
        <div className="liquid-glass rounded-2xl p-6">
          <p className="text-xs text-white/40">رد شده</p>
          <p className="mt-2 text-2xl font-light tabular-nums text-red-400">
            {invites.filter((i) => i.status === 'REJECTED').length}
          </p>
        </div>
      </div>

      {/* Data table (Nexus) */}
      <div className="liquid-glass overflow-hidden rounded-2xl">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/10 text-right text-xs text-white/40">
              <th className="px-4 py-3 font-normal">نام</th>
              <th className="px-4 py-3 font-normal">موبایل</th>
              <th className="px-4 py-3 font-normal">نقش</th>
              <th className="px-4 py-3 font-normal">وضعیت</th>
            </tr>
          </thead>
          <tbody>
            {invites.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-white/30">داده‌ای نیست</td></tr>
            )}
            {invites.map((i) => (
              <tr key={i.id} className="border-b border-white/5 text-white/70">
                <td className="px-4 py-3">{i.name}</td>
                <td className="px-4 py-3 tabular-nums">{i.phone}</td>
                <td className="px-4 py-3">{i.role === 'PARENT' ? 'والد' : 'مدرسه'}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs ${
                    i.status === 'PENDING' ? 'bg-amber-500/20 text-amber-400' :
                    i.status === 'APPROVED' ? 'bg-green-500/20 text-green-400' :
                    'bg-red-500/20 text-red-400'
                  }`}>
                    {i.status === 'PENDING' ? 'در انتظار' : i.status === 'APPROVED' ? 'تأیید' : 'رد'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}