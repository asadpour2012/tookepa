import Image from 'next/image';
import Link from 'next/link';

const footerGroups = [
  {
    title: 'شناخت و رشد',
    links: [
      { label: 'خدمات توکپا', href: '/#features' },
      { label: 'مخاطبان توکپا', href: '/#audiences' },
      { label: 'مسیر استفاده', href: '/#how-it-works' },
      { label: 'نظرات کاربران', href: '/#testimonials' },
      { label: 'نمونه گزارش', href: '/sample-report' },
    ],
  },
  {
    title: 'اکوسیستم توکپا',
    links: [
      { label: 'چشم‌انداز و قابلیت‌های آینده', href: '/#future' },
      { label: 'شبکه استعدادها و فرصت‌های شغلی', href: '/#future' },
      { label: 'همکاری سازمانی و تجاری', href: '/#future' },
      { label: 'شبکه مشاوران و متخصصان', href: '/#future' },
    ],
  },
  {
    title: 'راهنما و ارتباط',
    links: [
      { label: 'تعرفه‌ها', href: '/pricing' },
      { label: 'پرسش‌های متداول', href: '/faq' },
      { label: 'تماس با ما', href: '/contact' },
      { label: 'حریم خصوصی', href: '/privacy' },
      { label: 'شرایط استفاده', href: '/terms' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-[#17102c] py-16 text-white">
      <div className="pointer-events-none absolute -left-32 top-0 h-80 w-80 rounded-full bg-[#39296a]/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-32 bottom-0 h-80 w-80 rounded-full bg-[#83205e]/20 blur-3xl" />

      <div className="container relative mx-auto px-4">
        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-3"
              aria-label="صفحه اصلی توکپا"
            >
              <Image
                src="/logo.png"
                alt="توکپا"
                width={300}
                height={300}
                unoptimized
                className="h-12 w-12 shrink-0 object-contain"
              />
              <span className="bg-gradient-to-l from-[#83205e] to-[#39296a] bg-clip-text text-3xl font-black text-transparent">
                tookepa
              </span>
            </Link>

            <p className="mt-5 max-w-xs text-sm leading-8 text-white/65">
              توکپا بستری هوشمند برای شناخت استعدادها، رشد فردی،
              توسعه آموزشی و حرفه‌ای و ایجاد ارتباط میان افراد،
              متخصصان و کسب‌وکارهاست.
            </p>

            <p className="mt-4 max-w-xs text-xs leading-7 text-white/45">
              از شناخت توانمندی‌ها تا ساخت فرصت‌های تازه برای رشد،
              یادگیری و همکاری.
            </p>
          </div>

          {footerGroups.map((group) => (
            <div key={group.title}>
              <h2 className="mb-5 text-sm font-bold text-white">
                {group.title}
              </h2>
              <ul className="space-y-3 text-sm text-white/60">
                {group.links.map((link) => (
                  <li key={`${group.title}-${link.label}`}>
                    <Link
                      href={link.href}
                      className="transition-colors duration-200 hover:text-[#d9a8c8]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-14 border-t border-white/10 pt-8">
          <div className="flex flex-col items-center justify-between gap-5 text-center sm:flex-row sm:text-right">
            <p className="text-sm text-white/50">
              © ۲۰۲۶ توکپا. تمامی حقوق محفوظ است.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-5 text-sm text-white/55">
              <a
                href="https://instagram.com/tookepa"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-white"
              >
                اینستاگرام
              </a>
              <a
                href="https://t.me/tookepa"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-white"
              >
                تلگرام
              </a>
              <a
                href="https://linkedin.com/company/tookepa"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-white"
              >
                لینکدین
              </a>
            </div>
          </div>

          <p className="mx-auto mt-6 max-w-4xl text-center text-xs leading-8 text-white/40">
            نتایج ارزیابی توکپا برای خودشناسی و برنامه‌ریزی آموزشی و شغلی
            ارائه می‌شوند و به‌تنهایی تشخیص قطعی درباره توانایی، آینده یا
            مناسب بودن یک شغل نیستند. این ابزار جایگزین تشخیص بالینی یا
            مشاوره تخصصی روان‌شناسی نیست. قابلیت‌های معرفی‌شده در چشم‌انداز
            توسعه نیز لزوماً در نسخه فعلی فعال نیستند.
          </p>
        </div>
      </div>
    </footer>
  );
}
