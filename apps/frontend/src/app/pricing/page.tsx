import type { Metadata } from 'next';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';

export const metadata: Metadata = {
  title: 'تعرفه‌ها و قیمت خدمات',
  description:
    'آشنایی با تعرفه خدمات توکپا؛ ارزیابی رایگان علایق و توانمندی‌ها و دریافت گزارش تحلیلی مسیر شغلی.',
  alternates: {
    canonical: '/pricing',
  },
  openGraph: {
    title: 'تعرفه‌ها و قیمت خدمات | توکپا',
    description:
      'ارزیابی اولیه رایگان است. برای دریافت گزارش تحلیلی کامل، جزئیات قیمت پیش از پرداخت نمایش داده می‌شود.',
    url: 'https://tookepa.ir/pricing',
    type: 'website',
  },
};

const faqs = [
  {
    question: 'آیا ارزیابی اولیه رایگان است؟',
    answer:
      'بله. انجام ارزیابی اولیه رایگان است و می‌توانید نتیجه مقدماتی شامل تیپ شخصیتی و سه شغل نزدیک به ویژگی‌های خود را دریافت کنید.',
  },
  {
    question: 'برای دریافت گزارش کامل باید هزینه پرداخت کنم؟',
    answer:
      'بله. گزارش تحلیلی کامل از خدمات پولی توکپا است. مبلغ نهایی و جزئیات آن پیش از تأیید پرداخت به شما نمایش داده می‌شود.',
  },
  {
    question: 'گزارش تحلیلی کامل چه چیزهایی دارد؟',
    answer:
      'این گزارش شامل تحلیل فاصله وضعیت فعلی با مسیر پیشنهادی و نقشه راه عملی ۹۰ روزه برای رشد و توسعه فردی است.',
  },
  {
    question: 'آیا بعد از خرید گزارش، اشتراک ماهانه هم لازم است؟',
    answer:
      'خیر. خرید گزارش تحلیلی به‌صورت مستقل انجام می‌شود و برای دریافت آن نیازی به اشتراک ماهانه ندارید. خدمات پیگیری ماهانه در برنامه توسعه آینده توکپا قرار دارد.',
  },
  {
    question: 'آیا قیمت‌ها به ریال هستند؟',
    answer:
      'خیر. تمام قیمت‌های اعلام‌شده در توکپا بر اساس تومان هستند و واحد پول پیش از پرداخت نیز به‌صورت شفاف نمایش داده می‌شود.',
  },
];

const futureServices = [
  {
    title: 'اشتراک پیگیری ماهانه',
    description:
      'امکان پیگیری مستمر مسیر رشد، بررسی پیشرفت و دریافت پیشنهادهای دوره‌ای.',
    label: 'برنامه توسعه آینده',
  },
  {
    title: 'خدمات ویژه مدارس',
    description:
      'راهکارهای سازمانی برای مدارس با هدف کمک به شناخت بهتر علایق و توانمندی‌های دانش‌آموزان.',
    label: 'برنامه توسعه آینده',
  },
];

export default function PricingPage() {
  return (
    <>
      <Header />

      <main className="min-h-screen bg-slate-50 text-slate-800" dir="rtl">
        <section className="relative overflow-hidden bg-gradient-to-bl from-[#24183f] via-[#482064] to-[#82215d] px-4 pb-20 pt-32 text-white sm:px-6 sm:pb-24 sm:pt-40">
          <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-white/5 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 -right-20 h-80 w-80 rounded-full bg-pink-400/10 blur-3xl" />

          <div className="relative mx-auto max-w-5xl text-center">
            <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm text-purple-100">
              تعرفه خدمات توکپا
            </span>

            <h1 className="mt-7 text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
              مسیر شناخت خودت را
              <span className="mt-2 block text-pink-200">
                رایگان شروع کن
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-purple-100 sm:text-lg">
              در توکپا می‌توانی ارزیابی اولیه را رایگان انجام بدهی و پس از
              شناخت بهتر علایق و توانمندی‌هایت، در صورت تمایل گزارش تحلیلی
              کامل دریافت کنی.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/login"
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-white px-7 py-3 font-bold text-[#482064] transition hover:bg-purple-50"
              >
                شروع ارزیابی رایگان
              </Link>
              <Link
                href="/faq"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/30 px-7 py-3 font-semibold text-white transition hover:bg-white/10"
              >
                مشاهده سوالات متداول
              </Link>
            </div>
          </div>
        </section>

        <section className="px-4 py-16 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                تعرفه خدمات
              </h2>
              <p className="mt-4 leading-8 text-slate-600">
                ابتدا رایگان شروع کن؛ سپس متناسب با نیازت گزارش تحلیلی کامل
                دریافت کن.
              </p>
            </div>

            <div className="mx-auto grid max-w-4xl gap-7 md:grid-cols-2">
              <article className="flex flex-col rounded-3xl border border-emerald-200 bg-white p-7 shadow-sm sm:p-8">
                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-bold text-emerald-700">
                    رایگان
                  </span>
                  <span className="text-sm text-slate-500">
                    شروع مسیر شناخت
                  </span>
                </div>

                <h3 className="mt-7 text-2xl font-extrabold text-slate-900">
                  ارزیابی اولیه
                </h3>
                <p className="mt-3 min-h-14 leading-7 text-slate-600">
                  شناخت مقدماتی علایق و ویژگی‌های فردی برای پیدا کردن مسیرهای
                  شغلی نزدیک‌تر به تو.
                </p>

                <div className="my-7 border-y border-slate-100 py-6">
                  <div className="text-3xl font-extrabold text-emerald-700">
                    رایگان
                  </div>
                  <p className="mt-2 text-sm text-slate-500">
                    بدون پرداخت هزینه برای ارزیابی اولیه
                  </p>
                </div>

                <ul className="flex-1 space-y-4 text-sm leading-7 text-slate-700">
                  <li className="flex gap-3">
                    <span className="font-bold text-emerald-600">✓</span>
                    انجام ارزیابی اولیه در حدود ۱۰ تا ۱۵ دقیقه
                  </li>
                  <li className="flex gap-3">
                    <span className="font-bold text-emerald-600">✓</span>
                    دریافت نتیجه مقدماتی
                  </li>
                  <li className="flex gap-3">
                    <span className="font-bold text-emerald-600">✓</span>
                    مشاهده تیپ شخصیتی و سه شغل نزدیک به ویژگی‌هایت
                  </li>
                </ul>

                <Link
                  href="/login"
                  className="mt-8 inline-flex min-h-12 items-center justify-center rounded-xl border border-emerald-600 px-5 py-3 font-bold text-emerald-700 transition hover:bg-emerald-50"
                >
                  شروع رایگان
                </Link>
              </article>

              <article className="relative flex flex-col overflow-hidden rounded-3xl border border-purple-200 bg-white p-7 shadow-lg shadow-purple-900/5 sm:p-8">
                <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-l from-[#82215d] to-[#482064]" />

                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-full bg-purple-50 px-3 py-1.5 text-sm font-bold text-purple-700">
                    خدمت پولی
                  </span>
                  <span className="text-sm text-slate-500">
                    تحلیل عمیق‌تر
                  </span>
                </div>

                <h3 className="mt-7 text-2xl font-extrabold text-slate-900">
                  گزارش تحلیلی کامل
                </h3>
                <p className="mt-3 min-h-14 leading-7 text-slate-600">
                  شناخت دقیق‌تر فاصله وضعیت فعلی با مسیر پیشنهادی و دریافت
                  برنامه عملی برای حرکت به سمت اهداف.
                </p>

                <div className="my-7 border-y border-slate-100 py-6">
                  <div className="text-3xl font-extrabold text-[#482064]">
                    ۱۹۹ تا ۳۴۹
                  </div>
                  <p className="mt-2 text-sm text-slate-500">
                    هزار تومان؛ محدوده قیمت برنامه‌ریزی‌شده
                  </p>
                  <p className="mt-2 text-xs leading-6 text-slate-500">
                    مبلغ نهایی و شرایط خرید پیش از پرداخت نمایش داده می‌شود.
                  </p>
                </div>

                <ul className="flex-1 space-y-4 text-sm leading-7 text-slate-700">
                  <li className="flex gap-3">
                    <span className="font-bold text-purple-600">✓</span>
                    تحلیل فاصله وضعیت فعلی با مسیر پیشنهادی
                  </li>
                  <li className="flex gap-3">
                    <span className="font-bold text-purple-600">✓</span>
                    بررسی و تحلیل عمیق‌تر مسیرهای رشد
                  </li>
                  <li className="flex gap-3">
                    <span className="font-bold text-purple-600">✓</span>
                    نقشه راه عملی ۹۰ روزه
                  </li>
                </ul>

                <Link
                  href="/login"
                  className="mt-8 inline-flex min-h-12 items-center justify-center rounded-xl bg-gradient-to-l from-[#482064] to-[#82215d] px-5 py-3 font-bold text-white transition hover:brightness-110"
                >
                  ورود و دریافت گزارش
                </Link>
              </article>
            </div>

            <p className="mx-auto mt-8 max-w-3xl text-center text-sm leading-7 text-slate-500">
              انجام ارزیابی اولیه و مشاهده نتیجه مقدماتی رایگان است. خرید
              گزارش تحلیلی کامل اختیاری است و مبلغ قابل پرداخت پیش از تأیید
              نهایی به شما اعلام خواهد شد.
            </p>
          </div>
        </section>

        <section className="border-y border-slate-100 bg-white px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-5xl">
            <div className="text-center">
              <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                خدماتی که در آینده توسعه می‌یابند
              </h2>
              <p className="mt-4 leading-8 text-slate-600">
                توکپا در مسیر توسعه، خدمات تکمیلی دیگری نیز ارائه خواهد کرد.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {futureServices.map((service) => (
                <article
                  key={service.title}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-6"
                >
                  <span className="inline-flex rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
                    {service.label}
                  </span>
                  <h3 className="mt-5 text-xl font-bold text-slate-900">
                    {service.title}
                  </h3>
                  <p className="mt-3 leading-8 text-slate-600">
                    {service.description}
                  </p>
                </article>
              ))}
            </div>

            <p className="mt-7 text-center text-sm text-slate-500">
              این خدمات در حال حاضر جزو امکانات فعال نسخه اولیه نیستند.
            </p>
          </div>
        </section>

        <section className="px-4 py-16 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-4xl">
            <div className="text-center">
              <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                سوالات درباره تعرفه‌ها
              </h2>
              <p className="mt-4 text-slate-600">
                پاسخ پرسش‌های رایج درباره هزینه‌ها و خدمات توکپا
              </p>
            </div>

            <div className="mt-9 space-y-4">
              {faqs.map((faq) => (
                <details
                  key={faq.question}
                  className="group rounded-2xl border border-slate-200 bg-white p-5 open:border-purple-200 open:shadow-sm sm:p-6"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-slate-800">
                    <span>{faq.question}</span>
                    <span
                      aria-hidden="true"
                      className="text-xl text-purple-600 transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-4 border-t border-slate-100 pt-4 text-sm leading-8 text-slate-600">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>

            <div className="mt-12 rounded-3xl bg-gradient-to-bl from-[#24183f] to-[#82215d] px-6 py-10 text-center text-white sm:px-10">
              <h2 className="text-2xl font-extrabold">
                آماده‌ای مسیرت را بشناسی؟
              </h2>
              <p className="mx-auto mt-4 max-w-xl leading-8 text-purple-100">
                همین حالا ارزیابی رایگان را شروع کن و قدم اول را برای شناخت
                بهتر توانمندی‌هایت بردار.
              </p>
              <Link
                href="/login"
                className="mt-7 inline-flex min-h-12 items-center justify-center rounded-xl bg-white px-7 py-3 font-bold text-[#482064] transition hover:bg-purple-50"
              >
                شروع ارزیابی رایگان
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}