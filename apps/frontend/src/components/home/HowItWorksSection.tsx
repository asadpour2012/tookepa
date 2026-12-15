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

        <div className="relative grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-5">
          <div className="absolute right-[10%] top-8 hidden h-px w-[80%] bg-gradient-to-l from-purple-200 via-fuchsia-300 to-purple-200 lg:block" />
          {steps.map((step) => (
            <article key={step.number} className="relative rounded-2xl border border-slate-200 bg-white p-6 text-right shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl border-4 border-slate-50 bg-gradient-to-br from-purple-600 to-fuchsia-600 text-lg font-black text-white shadow-lg shadow-purple-900/15">
                {step.number}
              </div>
              <h3 className="mt-6 text-lg font-bold text-gray-900">{step.title}</h3>
              <p className="mt-3 text-sm leading-8 text-gray-600">{step.description}</p>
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
