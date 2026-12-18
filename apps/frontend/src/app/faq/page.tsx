import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'سوالات متداول',
  description:
    'پاسخ پرسش‌های متداول درباره توکپا، ارزیابی علایق و توانمندی‌ها، گزارش تحلیلی، مسیر رشد فردی و نحوه استفاده از خدمات.',
  alternates: {
    canonical: '/faq',
  },
  openGraph: {
    title: 'سوالات متداول | توکپا',
    description:
      'پاسخ پرسش‌های شما درباره ارزیابی، گزارش تحلیلی و مسیر رشد در توکپا.',
    url: 'https://tookepa.ir/faq',
    type: 'website',
  },
};

const faqGroups = [
  {
    title: 'آشنایی با توکپا',
    description: 'توکپا چیست و چه کمکی به مسیر رشد می‌کند؟',
    questions: [
      {
        question: 'توکپا چیست؟',
        answer:
          'توکپا بستری هوشمند برای شناخت استعدادها، علایق و توانمندی‌ها و بررسی مسیرهای تحصیلی و شغلی است. هدف آن کمک به خودشناسی، تصمیم‌گیری آگاهانه‌تر و برنامه‌ریزی برای رشد فردی و حرفه‌ای است.',
      },
      {
        question: 'توکپا برای چه افرادی طراحی شده است؟',
        answer:
          'مخاطب اصلی نسخه فعلی توکپا نوجوانان ۱۵ تا ۱۸ سال هستند که می‌خواهند شناخت بهتری از علایق و توانمندی‌های خود به دست آورند. همراهی والدین نیز در تجربه محصول مورد توجه قرار گرفته است. توسعه خدمات برای دانشجویان، بزرگسالان و سازمان‌ها در چشم‌انداز آینده قرار دارد.',
      },
      {
        question: 'آیا همه قابلیت‌های معرفی‌شده در سایت هم‌اکنون فعال هستند؟',
        answer:
          'خیر. برخی امکانات در نسخه فعلی قابل استفاده‌اند و برخی دیگر بخشی از چشم‌انداز توسعه توکپا هستند. وضعیت هر قابلیت در بخش مربوط به آن مشخص شده است و معرفی یک قابلیت به معنای فعال بودن قطعی آن نیست.',
      },
    ],
  },
  {
    title: 'ارزیابی و شناخت توانمندی‌ها',
    description: 'درباره فرایند ارزیابی و مفهوم نتایج بیشتر بدانید.',
    questions: [
      {
        question: 'ارزیابی توکپا چه مواردی را بررسی می‌کند؟',
        answer:
          'ارزیابی توکپا ابعادی مانند علایق شغلی، ویژگی‌های شخصیتی، توانایی‌های شناختی و ارزش‌های کاری را بررسی می‌کند تا تصویری روشن‌تر از زمینه‌های مورد علاقه و توانمندی‌های فرد ارائه دهد.',
      },
      {
        question: 'آیا نتیجه ارزیابی، شغل قطعی آینده من را مشخص می‌کند؟',
        answer:
          'خیر. نتیجه ارزیابی برای خودشناسی و بررسی گزینه‌های احتمالی تحصیلی و شغلی است. این نتیجه یک پیشنهاد تحلیلی است، نه پیش‌بینی قطعی آینده یا تعیین اجباری یک شغل. علاقه، تجربه، آموزش، شرایط فردی و تصمیم‌های شما نیز اهمیت دارند.',
      },
      {
        question: 'برای استفاده از ارزیابی باید چه کاری انجام دهم؟',
        answer:
          'ابتدا وارد حساب کاربری خود شوید یا ثبت‌نام کنید. سپس مراحل ارزیابی در دسترس را دنبال کنید و اطلاعات را با دقت و بر اساس شرایط واقعی خود پاسخ دهید.',
      },
    ],
  },
  {
    title: 'گزارش تحلیلی و مسیر رشد',
    description: 'با خروجی ارزیابی و نحوه استفاده از آن آشنا شوید.',
    questions: [
      {
        question: 'گزارش تحلیلی توکپا شامل چه اطلاعاتی است؟',
        answer:
          'گزارش کامل می‌تواند شامل تحلیل ابعاد ارزیابی، پیشنهادهای شغلی، نقاط قوت، زمینه‌های قابل توسعه و برنامه اقدام پیشنهادی باشد. برای آشنایی با ساختار خروجی می‌توانید نمونه گزارش را مشاهده کنید.',
      },
      {
        question: 'آیا می‌توانم قبل از تهیه گزارش، نمونه آن را ببینم؟',
        answer:
          'بله. صفحه نمونه گزارش برای آشنایی با ساختار و نوع تحلیل گزارش در نظر گرفته شده است. برای مشاهده آن از لینک زیر استفاده کنید.',
        link: {
          label: 'مشاهده نمونه گزارش',
          href: '/sample-report',
        },
      },
      {
        question: 'برنامه اقدام ۹۰ روزه چه کاربردی دارد؟',
        answer:
          'برنامه اقدام ۹۰ روزه به تبدیل شناخت و هدف‌ها به گام‌های عملی کمک می‌کند. این برنامه می‌تواند اولویت‌ها و فعالیت‌هایی را برای حرکت تدریجی در مسیر رشد مشخص کند.',
      },
    ],
  },
  {
    title: 'حساب کاربری و استفاده از خدمات',
    description: 'پرسش‌های مربوط به شروع استفاده از توکپا.',
    questions: [
      {
        question: 'چگونه در توکپا حساب کاربری ایجاد کنم؟',
        answer:
          'از گزینه ورود / ثبت‌نام در ناوبری سایت استفاده کنید و مراحل نمایش‌داده‌شده را تکمیل کنید. پس از ورود می‌توانید به بخش‌های در دسترس حساب کاربری خود مراجعه کنید.',
      },
      {
        question: 'اگر در استفاده از سایت با مشکل مواجه شوم چه کار کنم؟',
        answer:
          'در صورت بروز مشکل یا داشتن پرسش درباره خدمات، می‌توانید از صفحه تماس با ما با تیم توکپا ارتباط بگیرید.',
        link: {
          label: 'ارتباط با توکپا',
          href: '/contact',
        },
      },
      {
        question: 'آیا نتایج توکپا جایگزین مشاوره تخصصی هستند؟',
        answer:
          'خیر. نتایج توکپا ابزاری برای خودشناسی و برنامه‌ریزی آموزشی و شغلی هستند و جایگزین تشخیص بالینی، ارزیابی تخصصی یا مشاوره حرفه‌ای روان‌شناسی و تحصیلی نیستند.',
      },
    ],
  },
];

const allQuestions = faqGroups.flatMap((group) => group.questions);

const structuredData = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: allQuestions.map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.answer,
    },
  })),
};

export default function FAQPage() {
  return (
    <main className="min-h-screen bg-slate-50 pb-20 pt-32 sm:pt-40">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
        }}
      />

      <section className="relative isolate overflow-hidden bg-[#24183f] pb-20 pt-10 text-white sm:pb-24">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-purple-600/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-fuchsia-600/20 blur-3xl" />

        <div className="container relative mx-auto px-4">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-purple-300/20 bg-white/5 px-4 py-2 text-xs font-bold text-purple-200">
              راهنمای استفاده از توکپا
            </span>
            <h1 className="mt-7 text-3xl font-black leading-relaxed sm:text-4xl md:text-5xl">
              سوالات متداول
            </h1>
            <p className="mt-5 text-sm leading-9 text-purple-100/75 sm:text-base">
              پاسخ پرسش‌های خود درباره توکپا، ارزیابی توانمندی‌ها،
              گزارش تحلیلی و مسیر رشد را اینجا پیدا کنید.
            </p>
          </div>
        </div>
      </section>

      <section className="container mx-auto -mt-8 px-4">
        <div className="mx-auto max-w-4xl space-y-7">
          {faqGroups.map((group, groupIndex) => (
            <section
              key={group.title}
              aria-labelledby={`faq-group-${groupIndex}`}
              className="overflow-hidden rounded-3xl border border-purple-100 bg-white p-5 shadow-[0_12px_40px_rgba(88,28,135,0.06)] sm:p-8"
            >
              <div className="mb-6">
                <h2
                  id={`faq-group-${groupIndex}`}
                  className="text-lg font-black text-gray-900 sm:text-xl"
                >
                  {group.title}
                </h2>
                <p className="mt-2 text-sm leading-7 text-gray-500">
                  {group.description}
                </p>
              </div>

              <div className="divide-y divide-purple-100">
                {group.questions.map((item, questionIndex) => (
                  <details
                    key={item.question}
                    className="group py-4 first:pt-0 last:pb-0"
                    open={groupIndex === 0 && questionIndex === 0}
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold leading-8 text-gray-800 transition-colors hover:text-purple-700 [&::-webkit-details-marker]:hidden">
                      <span>{item.question}</span>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-purple-50 text-purple-700 transition-transform duration-300 group-open:rotate-180">
                        <svg
                          className="h-4 w-4"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="m6 9 6 6 6-6" />
                        </svg>
                      </span>
                    </summary>

                    <div className="pt-3 pe-1 text-sm leading-9 text-gray-600">
                      <p>{item.answer}</p>
                      {'link' in item && item.link && (
                        <Link
                          href={item.link.href}
                          className="mt-3 inline-flex items-center gap-2 font-bold text-purple-700 transition hover:text-fuchsia-700"
                        >
                          {item.link.label}
                          <span aria-hidden="true">←</span>
                        </Link>
                      )}
                    </div>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>
      </section>

      <section className="container mx-auto px-4 pt-16">
        <div className="mx-auto max-w-4xl overflow-hidden rounded-3xl border border-purple-100 bg-gradient-to-l from-purple-50 via-white to-fuchsia-50 p-7 text-center sm:p-10">
          <h2 className="text-xl font-black text-gray-900 sm:text-2xl">
            هنوز سوالی دارید؟
          </h2>
          <p className="mt-3 text-sm leading-8 text-gray-600">
            اگر پاسخ پرسش خود را پیدا نکردید، از طریق صفحه تماس با ما
            با تیم توکپا در ارتباط باشید.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/contact"
              className="inline-flex items-center justify-center rounded-full bg-purple-700 px-7 py-3.5 text-sm font-bold text-white transition hover:bg-purple-800"
            >
              تماس با ما
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-full border border-purple-200 bg-white px-7 py-3.5 text-sm font-bold text-purple-800 transition hover:bg-purple-50"
            >
              بازگشت به صفحه اصلی
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}