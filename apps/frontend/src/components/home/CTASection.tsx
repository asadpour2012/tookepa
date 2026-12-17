import Link from 'next/link';

export function CTASection() {
  return (
    <section className="relative overflow-hidden bg-white py-24 sm:py-28">
      <div className="container mx-auto px-4">
        <div className="relative overflow-hidden rounded-[2rem] border border-purple-800/20 bg-gradient-to-l from-[#24113f] via-[#482064] to-[#82215d] px-6 py-16 text-center shadow-2xl shadow-purple-950/15 sm:px-12 sm:py-20">
          <div className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -bottom-40 -right-20 h-96 w-96 rounded-full border border-white/10" />
          <div className="relative z-10 mx-auto max-w-3xl">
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
              <Link href="/register" className="rounded-full bg-white px-8 py-4 text-sm font-black text-purple-800 shadow-xl transition hover:-translate-y-1 hover:bg-fuchsia-50 sm:text-base">
                شروع با اعتبار اولیه
              </Link>
              <Link href="/sample-report" className="rounded-full border border-white/30 bg-white/10 px-8 py-4 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20 sm:text-base">
                آشنایی با نمونه گزارش
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
