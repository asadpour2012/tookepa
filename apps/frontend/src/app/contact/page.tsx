import type { Metadata } from 'next';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';

export const metadata: Metadata = {
  title: 'تماس با ما | توکپا',
  description:
    'برای پرسش، پیشنهاد، پشتیبانی و همکاری با تیم توکپا از راه‌های ارتباطی رسمی با ما در ارتباط باشید.',
  alternates: {
    canonical: '/contact',
  },
  openGraph: {
    title: 'تماس با ما | توکپا',
    description: 'راه‌های ارتباط با تیم توکپا',
    url: 'https://tookepa.ir/contact',
    type: 'website',
  },
};

const contactChannels = [
  {
    title: 'تلگرام',
    description: 'برای طرح پرسش‌ها و ارتباط مستقیم با توکپا',
    label: 'ارتباط در تلگرام',
    href: 'https://t.me/tookepa',
    icon: (
      <path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13" />
    ),
    color: 'from-sky-500 to-blue-600',
  },
  {
    title: 'اینستاگرام',
    description: 'برای دنبال کردن اخبار، محتوا و تازه‌های توکپا',
    label: 'صفحه اینستاگرام',
    href: 'https://instagram.com/tookepa',
    icon: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <path d="M17.5 6.5h.01" />
      </>
    ),
    color: 'from-fuchsia-500 to-purple-600',
  },
  {
    title: 'لینکدین',
    description: 'برای آشنایی با فعالیت‌ها و فرصت‌های همکاری حرفه‌ای',
    label: 'صفحه لینکدین',
    href: 'https://linkedin.com/company/tookepa',
    icon: (
      <>
        <path d="M4 9H2v13h4V9H4ZM4 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
        <path d="M10 9h4v2a4 4 0 0 1 7 3v8h-4v-7a2 2 0 0 0-4 0v7h-4V9Z" />
      </>
    ),
    color: 'from-blue-600 to-indigo-700',
  },
];

const topics = [
  {
    title: 'پرسش و راهنمایی',
    description:
      'اگر درباره خدمات توکپا، نحوه استفاده از ارزیابی یا دریافت گزارش پرسشی دارید، با ما مطرح کنید.',
  },
  {
    title: 'پیشنهاد و بازخورد',
    description:
      'دیدگاه‌ها و پیشنهادهای شما به بهتر شدن تجربه استفاده از توکپا کمک می‌کند.',
  },
  {
    title: 'همکاری و ارتباط سازمانی',
    description:
      'برای بررسی زمینه‌های همکاری آموزشی، تخصصی و تجاری با تیم توکپا در ارتباط باشید.',
  },
];

export default function ContactPage() {
  return (
    <>
      <Header />

      <main
        dir="rtl"
        className="min-h-screen overflow-hidden bg-gradient-to-b from-[#faf8ff] via-white to-[#f8f6fc]"
      >
        <section className="relative isolate overflow-hidden px-4 pb-16 pt-28 sm:pb-20 sm:pt-36">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-32 top-10 -z-10 h-80 w-80 rounded-full bg-purple-200/40 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-32 top-36 -z-10 h-80 w-80 rounded-full bg-fuchsia-200/30 blur-3xl"
          />

          <div className="container mx-auto max-w-5xl">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#83205e] to-[#39296a] text-white shadow-xl shadow-purple-900/15">
                <svg
                  viewBox="0 0 24 24"
                  className="h-8 w-8"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
                </svg>
              </div>

              <span className="mb-4 inline-flex rounded-full border border-purple-200 bg-white/80 px-4 py-2 text-sm font-semibold text-purple-800 shadow-sm">
                ارتباط با تیم توکپا
              </span>

              <h1 className="text-3xl font-black leading-tight text-[#24143d] sm:text-5xl sm:leading-tight">
                صدای شما را
                <span className="block bg-gradient-to-l from-[#83205e] to-[#51409a] bg-clip-text text-transparent">
                  می‌شنویم
                </span>
              </h1>

              <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg sm:leading-9">
                برای پرسیدن سؤال، ارسال پیشنهاد یا گفت‌وگو درباره همکاری،
                از راه‌های ارتباطی توکپا استفاده کنید. نظرات شما به ما کمک
                می‌کند تجربه بهتری برای شناخت و رشد بسازیم.
              </p>

              <a
                href="https://t.me/tookepa"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-8 inline-flex min-h-12 items-center justify-center gap-3 rounded-xl bg-gradient-to-l from-[#83205e] to-[#51409a] px-7 py-3 text-sm font-bold text-white shadow-lg shadow-purple-900/20 transition hover:-translate-y-0.5 hover:shadow-xl"
              >
                <span>شروع گفتگو در تلگرام</span>
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13" />
                </svg>
              </a>
            </div>
          </div>
        </section>

        <section className="px-4 pb-20">
          <div className="container mx-auto max-w-6xl">
            <div className="mb-10 text-center">
              <h2 className="text-2xl font-black text-[#24143d] sm:text-3xl">
                راه‌های ارتباطی
              </h2>
              <p className="mt-3 text-sm leading-7 text-slate-500 sm:text-base">
                از طریق صفحات رسمی توکپا با ما در ارتباط باشید.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {contactChannels.map((channel) => (
                <article
                  key={channel.title}
                  className="group rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-purple-200 hover:shadow-xl hover:shadow-purple-900/5"
                >
                  <div
                    className={`mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${channel.color} text-white shadow-lg`}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-6 w-6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {channel.icon}
                    </svg>
                  </div>

                  <h3 className="text-lg font-extrabold text-[#24143d]">
                    {channel.title}
                  </h3>
                  <p className="mt-3 min-h-14 text-sm leading-7 text-slate-500">
                    {channel.description}
                  </p>

                  <a
                    href={channel.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-purple-800 transition-colors hover:text-fuchsia-700"
                  >
                    {channel.label}
                    <span aria-hidden="true">←</span>
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 pb-20">
          <div className="container mx-auto max-w-5xl">
            <div className="rounded-3xl border border-purple-100 bg-white/80 p-6 shadow-sm sm:p-10">
              <div className="mb-8 text-center">
                <h2 className="text-2xl font-black text-[#24143d]">
                  درباره چه موضوعی می‌خواهید صحبت کنیم؟
                </h2>
                <p className="mt-3 text-sm leading-7 text-slate-500">
                  برای اینکه گفت‌وگو هدفمندتر باشد، می‌توانید موضوع پیام خود
                  را از میان این موارد مشخص کنید.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {topics.map((topic, index) => (
                  <div
                    key={topic.title}
                    className="rounded-2xl bg-gradient-to-br from-purple-50 to-fuchsia-50/60 p-5"
                  >
                    <span className="mb-4 flex h-9 w-9 items-center justify-center rounded-full bg-white text-sm font-black text-purple-800 shadow-sm">
                      {index + 1}
                    </span>
                    <h3 className="font-bold text-[#302047]">
                      {topic.title}
                    </h3>
                    <p className="mt-3 text-sm leading-7 text-slate-600">
                      {topic.description}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex flex-col items-center justify-between gap-5 rounded-2xl border border-purple-100 bg-white p-5 sm:flex-row">
                <div>
                  <h3 className="font-bold text-[#302047]">
                    آماده گفت‌وگو هستید؟
                  </h3>
                  <p className="mt-2 text-sm leading-7 text-slate-500">
                    پیام خود را از طریق صفحه رسمی توکپا در تلگرام ارسال کنید.
                  </p>
                </div>
                <a
                  href="https://t.me/tookepa"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-[#39296a] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#83205e]"
                >
                  ارتباط با توکپا
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="px-4 pb-20">
          <div className="container mx-auto max-w-3xl text-center">
            <h2 className="text-xl font-black text-[#24143d] sm:text-2xl">
              هنوز با توکپا آشنا نشده‌اید؟
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-500">
              می‌توانید ابتدا با خدمات و مسیر استفاده از توکپا آشنا شوید.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/about"
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-purple-200 bg-white px-6 py-3 text-sm font-bold text-purple-800 transition hover:bg-purple-50"
              >
                درباره توکپا
              </Link>
              <Link
                href="/pricing"
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-purple-800 px-6 py-3 text-sm font-bold text-white transition hover:bg-purple-900"
              >
                مشاهده تعرفه‌ها
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}