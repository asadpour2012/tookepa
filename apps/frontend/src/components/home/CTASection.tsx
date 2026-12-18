import Link from 'next/link';

export function CTASection() {
  return (
    <section className="relative overflow-hidden bg-white py-24 sm:py-28">
      <div className="container mx-auto px-4">
        <div className="relative overflow-hidden rounded-[2rem] border border-purple-800/20 bg-gradient-to-l from-[#24113f] via-[#482064] to-[#82215d] px-6 py-16 text-center shadow-2xl shadow-purple-950/15 sm:px-12 sm:py-20">
        <div className="cta-circle-breathe pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full border border-white/15" />
        <div className="cta-circle-breathe-delayed pointer-events-none absolute -left-10 -top-14 h-52 w-52 rounded-full border border-fuchsia-200/10" />
        <div className="cta-circle-breathe-delayed pointer-events-none absolute -bottom-40 -right-20 h-96 w-96 rounded-full border border-white/15" />
        <div className="cta-circle-breathe pointer-events-none absolute -bottom-28 -right-8 h-64 w-64 rounded-full border border-fuchsia-200/10" />

        <svg className="pointer-events-none absolute left-[12%] top-[18%] h-5 w-5 text-fuchsia-200/80 motion-safe:animate-pulse" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="m12 1 2.2 7.1L21 11l-6.8 2.9L12 21l-2.2-7.1L3 11l6.8-2.9L12 1Z" />
        </svg>
        <svg className="pointer-events-none absolute right-[15%] top-[22%] h-4 w-4 text-white/80 motion-safe:animate-[spin_12s_linear_infinite]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="m12 1 2.2 7.1L21 11l-6.8 2.9L12 21l-2.2-7.1L3 11l6.8-2.9L12 1Z" />
        </svg>
        <svg className="pointer-events-none absolute bottom-[20%] left-[22%] h-3 w-3 text-purple-200/80 motion-safe:animate-pulse" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="m12 1 2.2 7.1L21 11l-6.8 2.9L12 21l-2.2-7.1L3 11l6.8-2.9L12 1Z" />
        </svg>
        <svg className="pointer-events-none absolute bottom-[17%] right-[28%] h-5 w-5 text-fuchsia-100/70 motion-safe:animate-[spin_16s_linear_infinite]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="m12 1 2.2 7.1L21 11l-6.8 2.9L12 21l-2.2-7.1L3 11l6.8-2.9L12 1Z" />
        </svg>
        <span className="pointer-events-none absolute left-[38%] top-[12%] h-1.5 w-1.5 rounded-full bg-white/80 motion-safe:animate-ping" />
        <span className="pointer-events-none absolute bottom-[30%] right-[12%] h-1.5 w-1.5 rounded-full bg-fuchsia-200/80 motion-safe:animate-ping" />          <div className="relative z-10 mx-auto max-w-3xl">
            <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-fuchsia-100">
              توکپا؛ نقطه شروع یک مسیر بزرگ‌تر
            </span>
            <h2 className="mt-6 text-3xl font-black leading-relaxed text-white sm:text-4xl md:text-5xl">
              آینده‌ای که می‌خواهی بسازی، از شناخت و ارتباط آغاز می‌شود
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-9 text-purple-100/85">
              با تجربه فعلی توکپا از شناخت استعدادها و مسیرهای شغلی آغاز کن و
              با چشم‌انداز شبکه‌ای آشنا شو که برای رشد افراد، توسعه کسب‌وکارها
              و ایجاد فرصت‌های همکاری شکل می‌گیرد.
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-4">
              <Link href="/login" className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-8 py-4 text-sm font-black text-purple-800 shadow-xl transition hover:-translate-y-1 hover:bg-fuchsia-50 sm:text-base">
                <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="10" cy="7" r="4" />
                  <path d="M20 8v6m-3-3h6" />
                </svg>
                <span>شروع با اعتبار اولیه</span>
              </Link>
              <Link href="/sample-report" className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 bg-white/10 px-8 py-4 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20 sm:text-base">
                <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
                  <path d="M14 2v6h6M8 13h8M8 17h8" />
                </svg>
                <span>آشنایی با نمونه گزارش</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
