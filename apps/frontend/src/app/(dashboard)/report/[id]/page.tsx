'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

// P134: Report page — نمایش payload گزارش (تصمیم ۱۰ — کش)
type ReportPayload = { text?: string; model?: string; tokensUsed?: number };
type Report = {
  id: string;
  status: 'PENDING' | 'GENERATED' | 'PAID' | 'FAILED';
  payload: ReportPayload;
  createdAt: string;
};

export default function ReportPage() {
  const params = useParams<{ id: string }>();
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.id) return;
    fetch(
      `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000'}/reports/${params.id}`,
      { credentials: 'include' },
    )
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data: Report) => setReport(data))
      .catch((e) => setError(`خطا در دریافت گزارش: ${String(e)}`));
  }, [params?.id]);

  return (
    <main dir="rtl" className="mx-auto max-w-2xl p-4">
      <h1 className="mb-6 text-2xl font-bold">گزارش مسیرسنجی</h1>
      {error && <p className="mb-4 rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {!report && !error && <p className="text-gray-500">در حال بارگذاری…</p>}
      {report && (
        <article className="prose prose-sm max-w-none">
          <div className="mb-3 text-xs text-gray-500">
            وضعیت: <span className="font-mono">{report.status}</span> — مدل:{' '}
            <span className="font-mono">{report.payload.model ?? '—'}</span>
          </div>
          <div className="whitespace-pre-wrap rounded bg-gray-50 p-4 text-sm leading-7">
            {report.payload.text ?? '(متنی موجود نیست)'}
          </div>
          <p className="mt-4 rounded bg-yellow-50 p-3 text-xs text-yellow-800">
            سلب مسئولیت: این گزارش یک ابزار آموزشی مسیرسنج است و نه ارزیابی روان‌شناختی معتبر.
            (Section 15-2 — خط قرمز ۱۳)
          </p>
        </article>
      )}
    </main>
  );
}