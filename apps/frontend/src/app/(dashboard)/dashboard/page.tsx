'use client';

import { useEffect, useState } from 'react';

// P141: User dashboard — Nexus structure + MotionSites glass (KPI grid + SVG chart)
const DIMENSIONS = ['R', 'I', 'A', 'S', 'E', 'C'] as const;
type Dimension = (typeof DIMENSIONS)[number];

const DIM_LABELS: Record<Dimension, string> = {
  R: 'واقع‌گرا', I: 'جستجوگر', A: 'هنری', S: 'اجتماعی', E: 'متهور', C: 'منظم',
};

export default function DashboardPage() {
  const [scores, setScores] = useState<Record<Dimension, number> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000'}/assessment/me`, {
      credentials: 'include',
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data: { scores?: Array<{ dimension: string; value: number }> }) => {
        const map: Record<Dimension, number> = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
        for (const s of data.scores ?? []) {
          if ((DIMENSIONS as readonly string[]).includes(s.dimension)) {
            map[s.dimension as Dimension] = s.value;
          }
        }
        setScores(map);
      })
      .catch((e) => setError(`خطا: ${String(e)}`));
  }, []);

  const topDim = scores ? DIMENSIONS.reduce((a, b) => (scores[a] > scores[b] ? a : b)) : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <h1 className="text-3xl font-light">داشبورد</h1>

      {error && <div className="liquid-glass rounded-xl p-4 text-sm text-red-400">{error}</div>}

      {/* P141: KPI grid (Nexus) */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="liquid-glass rounded-2xl p-6">
          <p className="text-xs text-white/40">آخرین ارزیابی</p>
          <p className="mt-2 text-2xl font-light">{scores ? 'تکمیل شده' : '—'}</p>
        </div>
        <div className="liquid-glass rounded-2xl p-6">
          <p className="text-xs text-white/40">بُعد برتر</p>
          <p className="mt-2 text-2xl font-light">{topDim ? DIM_LABELS[topDim] : '—'}</p>
        </div>
        <div className="liquid-glass rounded-2xl p-6">
          <p className="text-xs text-white/40">نمره کل</p>
          <p className="mt-2 text-2xl font-light">
            {scores ? Math.round(Object.values(scores).reduce((a, b) => a + b, 0) / 6) : '—'}
          </p>
        </div>
      </div>

      {/* P141: SVG radar-style bars (Nexus zero-dep) */}
      <div className="liquid-glass rounded-2xl p-8">
        <h2 className="mb-6 text-lg font-light">نمای ۶ بُعدی</h2>
        {scores ? (
          <div className="flex h-48 items-end gap-3">
            {DIMENSIONS.map((dim) => (
              <div key={dim} className="flex flex-1 flex-col items-center gap-2">
                <div
                  className="w-full rounded-t-md bg-white/20 transition-all"
                  style={{ height: `${Math.max(4, scores[dim])}%` }}
                />
                <span className="text-[10px] text-white/40">{dim}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-white/40">در حال بارگذاری…</p>
        )}
      </div>

      <a
        href="/report/latest"
        className="liquid-glass-strong inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm"
      >
        <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 3v18h18" />
          <path d="m19 9-5 5-4-4-5 5" />
        </svg>
        <span>مشاهده گزارش کامل</span>
      </a>
    </div>
  );
}