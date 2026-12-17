import Link from 'next/link';

const steps = [
  {
    number: '۰۱',
    title: 'ثبت‌نام و معرفی هدف',
    description: 'حساب کاربری بساز و مسیرهای شغلی موردعلاقه‌ات را مشخص کن.',
  },
  {
    number: '۰۲',
    title: 'انجام ارزیابی',
    description: 'به پرسش‌های مربوط به علایق، ویژگی‌های شخصیتی، توانایی‌های شناختی و ارزش‌های کاری پاسخ بده.',
  },
  {
    number: '۰۳',
    title: 'مشاهده نتیجه اولیه',
    description: 'با تیپ علاقه شغلی، سه شغل نزدیک‌تر و زمینه‌های اصلی قابل بهبود آشنا شو.',
  },
  {
    number: '۰۴',
    title: 'بررسی گزارش کامل',
    description: 'در صورت تمایل، گزارش تحلیلی شامل جزئیات بیشتر و تحلیل فاصله تا مسیر هدف را دریافت کن.',
  },
  {
    number: '۰۵',
    title: 'تبدیل شناخت به اقدام',
    description: 'از برنامه پیشنهادی ۹۰ روزه گزارش برای شروع قدم‌های بعدی استفاده کن.',
  },
];

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="relative overflow-hidden bg-slate-50 py-24 sm:py-28">
      <div className="pointer-events-none absolute left-0 top-0 h-80 w-80 rounded-full bg-purple-100/50 blur-3xl" />
      <div className="container relative mx-auto px-4">
        <header className="mx-auto mb-16 max-w-3xl text-center">
          <span className="rounded-full border border-purple-200 bg-white px-4 py-2 text-xs font-bold text-purple-700">
            تجربه‌ای مرحله‌به‌مرحله
          </span>
          <h2 className="mt-6 text-3xl font-black leading-relaxed text-gray-900 sm:text-4xl md:text-5xl">
            شروع مسیر رشد با شناخت بهتر
          </h2>
          <p className="mt-5 text-base leading-9 text-gray-600 sm:text-lg">
            در نسخه فعلی، تجربه توکپا با ارزیابی نوجوانان آغاز می‌شود؛ از شناخت
            علایق و توانمندی‌ها تا دریافت نتیجه اولیه و در صورت تمایل،
            گزارش تحلیلی و برنامه اقدام.
          </p>
        </header>

        <div className="relative isolate grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-5 lg:gap-5">
          {/* Decorative background: ambient glows and a curved journey path */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -inset-y-12 z-0 overflow-visible">
            <div className="absolute -right-16 top-8 h-56 w-56 rounded-full bg-purple-200/35 blur-[85px]" />
            <div className="absolute -left-16 bottom-0 h-56 w-56 rounded-full bg-fuchsia-200/30 blur-[85px]" />
            <div className="absolute left-[38%] top-[42%] h-40 w-40 rounded-full bg-violet-100/35 blur-[75px]" />
            <svg className="absolute inset-0 hidden h-full w-full overflow-visible lg:block" viewBox="0 0 1000 340" fill="none" preserveAspectRatio="none">
              <path d="M70 150 C155 35 245 35 330 150 S505 265 590 150 S765 35 850 150 S940 235 970 150" stroke="url(#journey-gradient)" strokeWidth="2" strokeDasharray="5 9" opacity="0.65" />
              <path d="M70 150 C155 35 245 35 330 150 S505 265 590 150 S765 35 850 150 S940 235 970 150" stroke="url(#journey-gradient)" strokeWidth="8" opacity="0.08" />
              {[70, 290, 500, 710, 930].map((x, i) => (
                <g key={x}>
                  <circle cx={x} cy={i % 2 === 0 ? 150 : 90} r="9" fill="#c084fc" opacity="0.12" />
                  <circle cx={x} cy={i % 2 === 0 ? 150 : 90} r="3" fill="#a855f7" opacity="0.65" />
                </g>
              ))}
              <defs>
                <linearGradient id="journey-gradient" x1="70" y1="150" x2="970" y2="150" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#c084fc" stopOpacity="0.15" />
                  <stop offset="0.5" stopColor="#a855f7" />
                  <stop offset="1" stopColor="#e879f9" stopOpacity="0.2" />
                </linearGradient>
              </defs>
            </svg>
            <span className="absolute right-[5%] top-[18%] text-xl text-purple-300/70">✦</span>
            <span className="absolute left-[8%] top-[68%] text-sm text-fuchsia-300/70">✧</span>
            <span className="absolute right-[48%] bottom-[5%] h-2 w-2 rounded-full bg-purple-300/50 shadow-[0_0_16px_5px_rgba(192,132,252,0.2)]" />
          </div>
          <div className="pointer-events-none absolute right-[8%] top-14 z-[1] hidden h-px w-[84%] bg-gradient-to-l from-purple-200/20 via-fuchsia-300 to-purple-200/20 lg:block" />
          {steps.map((step, index) => (
            <article
              key={step.number}
              className={`group relative flex min-h-[270px] flex-col items-center overflow-hidden rounded-[1.75rem] border border-purple-100/80 bg-white/90 px-5 py-7 text-center shadow-[0_8px_30px_rgba(88,28,135,0.06)] backdrop-blur-sm transition-all duration-500 hover:-translate-y-2 hover:border-purple-200 hover:shadow-[0_20px_45px_rgba(88,28,135,0.14)] motion-reduce:transform-none ${
                index % 2 === 1 ? 'lg:translate-y-3' : ''
              }`}
            >
              <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-purple-100/50 blur-2xl transition-all duration-700 group-hover:scale-150 group-hover:bg-fuchsia-100/70" />
              <div className="pointer-events-none absolute -bottom-16 -left-12 h-32 w-32 rounded-full bg-fuchsia-100/30 blur-2xl transition-all duration-700 group-hover:scale-125" />

              <div className="relative z-10 flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-[5px] border-purple-50 bg-gradient-to-br from-purple-600 via-purple-700 to-fuchsia-600 text-lg font-black text-white shadow-[0_8px_22px_rgba(126,34,206,0.25)] transition-all duration-500 group-hover:rotate-[8deg] group-hover:scale-110 group-hover:shadow-[0_12px_28px_rgba(126,34,206,0.35)]">
                {step.number}
              </div>

              <span className="relative z-10 mt-5 text-[10px] font-extrabold tracking-[0.18em] text-purple-500">
                مرحله {index + 1}
              </span>
              <h3 className="relative z-10 mt-2 text-base font-extrabold leading-8 text-gray-900 transition-colors duration-300 group-hover:text-purple-800">
                {step.title}
              </h3>
              <p className="relative z-10 mt-3 text-sm leading-8 text-gray-600">
                {step.description}
              </p>

              <div className="relative z-10 mt-auto flex items-center justify-center gap-1 pt-5 opacity-60 transition-all duration-300 group-hover:gap-2 group-hover:opacity-100">
                <span className="h-1 w-1 rounded-full bg-purple-300" />
                <span className="h-1.5 w-5 rounded-full bg-gradient-to-l from-purple-400 to-fuchsia-400" />
                <span className="h-1 w-1 rounded-full bg-fuchsia-300" />
              </div>
            </article>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
          <Link href="/register" className="rounded-full bg-purple-700 px-8 py-4 text-sm font-bold text-white transition hover:bg-purple-800">
            شروع ارزیابی رایگان
          </Link>
          <Link href="/sample-report" className="rounded-full border border-purple-200 bg-white px-8 py-4 text-sm font-bold text-purple-800 transition hover:bg-purple-50">
            دیدن نمونه گزارش
          </Link>
        </div>
      </div>
    </section>
  );
}
