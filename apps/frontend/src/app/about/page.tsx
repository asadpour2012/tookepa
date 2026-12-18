import type { Metadata } from 'next';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';

export const metadata: Metadata = {
  title: 'درباره ما | توکپا',
  description:
    'با توکپا آشنا شوید؛ بستری هوشمند برای شناخت استعدادها، توسعه توانمندی‌ها و ساختن مسیرهای بهتر برای رشد فردی، آموزشی و حرفه‌ای.',
  alternates: {
    canonical: '/about',
  },
  openGraph: {
    title: 'درباره توکپا',
    description:
      'توکپا؛ از شناخت استعدادها تا توسعه توانمندی‌ها و ایجاد فرصت‌های تازه برای رشد و همکاری.',
    url: 'https://tookepa.ir/about',
    type: 'website',
  },
};

const principles = [
  {
    number: '۰۱',
    title: 'شناخت پیش از انتخاب',
    description:
      'تصمیم بهتر با شناخت دقیق‌تر آغاز می‌شود. توکپا تلاش می‌کند علایق، ویژگی‌های فردی و توانمندی‌ها را به تصویری روشن‌تر برای انتخاب مسیر تبدیل کند.',
  },
  {
    number: '۰۲',
    title: 'رشد با برنامه و استمرار',
    description:
      'شناخت زمانی ارزشمندتر می‌شود که به هدف‌گذاری، برنامه‌ریزی و اقدام‌های قابل پیگیری در زندگی و مسیر حرفه‌ای منتهی شود.',
  },
  {
    number: '۰۳',
    title: 'فرصت از مسیر ارتباط',
    description:
      'رشد فقط یک مسیر فردی نیست. ارتباط سازنده میان افراد، خانواده‌ها، مراکز آموزشی، متخصصان و کسب‌وکارها می‌تواند فرصت‌های تازه‌ای ایجاد کند.',
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white">
      <Header />

      <main>
        <section className="relative isolate overflow-hidden bg-[#17102c] pb-20 pt-32 text-white sm:pb-28 sm:pt-40">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_15%_20%,rgba(124,58,237,0.32),transparent_45%),radial-gradient(ellipse_at_85%_75%,rgba(192,38,211,0.24),transparent_45%)]" />
          <div className="pointer-events-none absolute -left-32 top-10 h-80 w-80 rounded-full bg-violet-600/20 blur-[100px]" />
          <div className="pointer-events-none absolute -right-32 bottom-0 h-80 w-80 rounded-full bg-fuchsia-500/20 blur-[100px]" />

          <div className="container relative mx-auto px-4">
            <div className="mx-auto max-w-4xl text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-purple-200/20 bg-white/[0.08] px-5 py-2 text-xs font-bold text-purple-100 backdrop-blur-xl">
                <span aria-hidden="true" className="text-fuchsia-300">✦</span>
                درباره توکپا
              </span>

              <h1 className="mt-8 text-4xl font-black leading-[1.6] sm:text-5xl lg:text-6xl">
                هر رشد بزرگی،
                <span className="block bg-gradient-to-l from-fuchsia-300 via-purple-200 to-indigo-300 bg-clip-text text-transparent">
                  با شناخت آغاز می‌شود
                </span>
              </h1>

              <p className="mx-auto mt-7 max-w-3xl text-base leading-9 text-purple-100/80 sm:text-lg sm:leading-10">
                توکپا بستری هوشمند برای شناخت استعدادها، توسعه توانمندی‌ها
                و تصمیم‌گیری آگاهانه است؛ مسیری که شناخت فردی را به
                برنامه‌ریزی، رشد و در نهایت ارتباط با افراد و فرصت‌های تازه پیوند می‌دهد.
              </p>

              <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center rounded-full bg-gradient-to-l from-fuchsia-600 to-purple-700 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-purple-950/30 transition hover:-translate-y-0.5 hover:brightness-110"
                >
                  شروع آشنایی با توکپا
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex items-center justify-center rounded-full border border-white/20 bg-white/5 px-7 py-3.5 text-sm font-bold text-white transition hover:bg-white/10"
                >
                  مشاهده تعرفه‌ها
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 sm:py-24">
          <div className="container mx-auto px-4">
            <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2 lg:gap-16">
              <div>
                <span className="text-xs font-extrabold text-purple-700">
                  توکپا چیست؟
                </span>
                <h2 className="mt-4 text-3xl font-black leading-relaxed text-slate-900 sm:text-4xl">
                  بستری برای شناخت، رشد و ساختن فرصت
                </h2>
                <p className="mt-6 text-sm leading-9 text-slate-600 sm:text-base">
                  توکپا با این ایده شکل گرفته است که شناخت بهتر خود، نقطه
                  شروع تصمیم‌های آگاهانه‌تر درباره تحصیل، شغل و آینده است.
                  هدف ما فراهم کردن تجربه‌ای یکپارچه است که افراد بتوانند
                  توانمندی‌ها و علایق خود را بهتر بشناسند، مسیرهای متناسب را
                  بررسی کنند و برای پیشرفت خود برنامه داشته باشند.
                </p>
                <p className="mt-4 text-sm leading-9 text-slate-600 sm:text-base">
                  این مسیر در چشم‌انداز توکپا به ارتباط و همکاری میان افراد،
                  خانواده‌ها، مراکز آموزشی، مشاوران و کسب‌وکارها نیز گسترش پیدا می‌کند.
                </p>
              </div>

              <div className="relative overflow-hidden rounded-[2rem] border border-purple-100 bg-gradient-to-br from-violet-50 via-white to-fuchsia-50 p-7 shadow-[0_20px_60px_rgba(46,30,90,0.08)] sm:p-10">
                <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-purple-200/40 blur-3xl" />
                <div className="relative space-y-5">
                  {[
                    ['شناخت', 'شناخت علایق، ویژگی‌ها و توانمندی‌ها'],
                    ['انتخاب', 'بررسی مسیرهای متناسب با ظرفیت‌های فردی'],
                    ['اقدام', 'تبدیل شناخت به برنامه و گام‌های عملی'],
                    ['ارتباط', 'پیوند با افراد، متخصصان و فرصت‌های رشد'],
                  ].map(([title, description], index) => (
                    <div
                      key={title}
                      className="flex items-center gap-4 rounded-2xl border border-white bg-white/85 p-4 shadow-sm"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-100 to-fuchsia-100 text-sm font-black text-purple-800">
                        ۰{index + 1}
                      </span>
                      <div>
                        <h3 className="font-black text-slate-900">{title}</h3>
                        <p className="mt-1 text-xs leading-6 text-slate-600 sm:text-sm">
                          {description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-slate-50 py-20 sm:py-24">
          <div className="container mx-auto px-4">
            <header className="mx-auto mb-12 max-w-3xl text-center">
              <span className="text-xs font-extrabold text-purple-700">
                رویکرد ما
              </span>
              <h2 className="mt-4 text-3xl font-black leading-relaxed text-slate-900 sm:text-4xl">
                اصولی که مسیر توکپا را شکل می‌دهند
              </h2>
              <p className="mt-4 text-sm leading-8 text-slate-600 sm:text-base">
                ما رشد را فرایندی پیوسته می‌دانیم؛ از شناخت و انتخاب تا اقدام و ارتباط.
              </p>
            </header>

            <div className="mx-auto grid max-w-6xl gap-5 md:grid-cols-3">
              {principles.map((item) => (
                <article
                  key={item.number}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg sm:p-7"
                >
                  <span className="inline-flex rounded-xl bg-purple-50 px-3 py-2 font-mono text-sm font-black text-purple-700">
                    {item.number}
                  </span>
                  <h3 className="mt-5 text-lg font-black text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm leading-8 text-slate-600">
                    {item.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 sm:py-24">
          <div className="container mx-auto px-4">
            <div className="mx-auto max-w-5xl rounded-[2rem] border border-purple-100 bg-gradient-to-l from-purple-50 via-white to-fuchsia-50 p-7 text-center shadow-sm sm:p-12">
              <span className="text-xs font-extrabold text-purple-700">
                امروز و فردای توکپا
              </span>
              <h2 className="mt-4 text-2xl font-black leading-relaxed text-slate-900 sm:text-3xl">
                از ارزیابی و شناخت فردی تا یک اکوسیستم هوشمند رشد
              </h2>
              <p className="mx-auto mt-5 max-w-3xl text-sm leading-9 text-slate-600 sm:text-base">
                نقطه شروع تجربه فعلی توکپا، ارزیابی و شناخت بهتر علایق،
                ویژگی‌های فردی و مسیرهای شغلی متناسب است. در چشم‌انداز بلندمدت،
                توسعه ابزارهای برنامه‌ریزی و رشد فردی و ایجاد شبکه ارتباط و
                همکاری نیز دنبال می‌شود. همه این قابلیت‌ها به معنای فعال بودن
                آن‌ها در نسخه فعلی نیستند.
              </p>
              <Link
                href="/faq"
                className="mt-7 inline-flex items-center justify-center rounded-full bg-purple-700 px-7 py-3.5 text-sm font-bold text-white transition hover:bg-purple-800"
              >
                پاسخ پرسش‌های متداول
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}