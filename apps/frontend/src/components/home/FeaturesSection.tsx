'use client';

import { useEffect, useRef } from 'react';
import {
  CompassIcon, MapIcon, BriefcaseIcon, ChartIcon,
  LightbulbIcon, ScaleIcon, ClipboardIcon, TrendIcon,
  RefreshIcon, TargetIcon, BookIcon, UsersIcon,
  BuildingIcon, FamilyIcon, ToolIcon,
} from './FeatureIcons';

const audiences = [
  {
    title: 'برای دانش‌آموزان و نوجوانان',
    subtitle: '۷ تا ۱۸ سال',
    image: 'https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?auto=format&fit=crop&w=1200&q=85',
    imageAlt: 'دانش‌آموزان در محیط آموزشی و یادگیری',
    icon: <CompassIcon className="w-8 h-8" />,
    features: [
      { icon: <CompassIcon />, title: 'تحلیل شکاف', description: 'دقیقاً می‌فهمی برای رسیدن به شغل رؤیایی‌ات چه شکاف‌هایی داری.' },
      { icon: <MapIcon />, title: 'نقشه ۹۰ روزه', description: 'یک برنامه گام‌به‌گام و عملی برای پر کردن شکاف‌ها در ۹۰ روز.' },
      { icon: <BriefcaseIcon />, title: 'بانک شغلی بومی', description: 'بیش از ۲۰۰ شغل با اطلاعات درآمد، تقاضا و مسیر ورود در بازار ایران.' },
      { icon: <ChartIcon />, title: 'پیگیری پیشرفت', description: 'پیشرفتت را در طول زمان دنبال کن و نقشه‌ات را به‌روز کن.' },
    ],
  },
  {
    title: 'برای صاحبان کسب‌وکار',
    subtitle: 'کارآفرینان و صاحبان ایده',
    image: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1200&q=85',
    imageAlt: 'تیم کارآفرینی در حال همکاری و برنامه‌ریزی',
    icon: <LightbulbIcon className="w-8 h-8" />,
    features: [
      { icon: <LightbulbIcon />, title: 'ارزیابی ایده', description: 'ایده‌ات را قبل از سرمایه‌گذاری بسنج. آیا در بازار ایران شدنی است؟' },
      { icon: <ScaleIcon />, title: 'ریسک‌سنجی ایران‌محور', description: 'نمره ریسک در ۸ بُعد: بازار، رقابت، ارز، مجوز، سرمایه و...' },
      { icon: <ClipboardIcon />, title: 'نقشه راه‌اندازی', description: '۱۰ گام ۳۰ روزه برای شروع کسب‌وکار خرد خانگی یا استارتاپ.' },
      { icon: <TrendIcon />, title: 'سناریوسازی', description: 'سه سناریو ۱۲ ماهه برای مسیر پیش رو، با فرض‌های واقعی.' },
    ],
  },
  {
    title: 'برای جویای کار و شاغل',
    subtitle: '۱۹ تا ۳۰ سال',
    image: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=85',
    imageAlt: 'جوانان در حال یادگیری و توسعه مهارت‌های شغلی',
    icon: <BriefcaseIcon className="w-8 h-8" />,
    features: [
      { icon: <RefreshIcon />, title: 'تغییر مسیر شغلی', description: 'مسیرت را اشتباه رفته‌ای؟ تحلیل شکاف مهارتی و نقشه بازآموزی بگیر.' },
      { icon: <TargetIcon />, title: 'تطبیق با شغل هدف', description: 'فاصله مهارت‌های فعلی‌ات تا شغل رؤیایی را دقیق ببین.' },
      { icon: <BookIcon />, title: 'منابع یادگیری', description: 'کتاب، دوره و وب‌سایت فارسی برای هر شکاف مهارتی.' },
      { icon: <UsersIcon />, title: 'شبکه‌سازی', description: 'با مشاوران و متخصصان مسیر شغلی‌ات در ارتباط باش.' },
    ],
  },
  {
    title: 'برای سازمان‌ها و مشاوران',
    subtitle: 'B2B — مدارس، شرکت‌ها، مشاوران',
    image: 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1200&q=85',
    imageAlt: 'محیط کاری مدرن و همکاری سازمانی',
    icon: <BuildingIcon className="w-8 h-8" />,
    features: [
      { icon: <BuildingIcon />, title: 'پنل سازمان', description: 'ویژگی‌های شخصیتی موردانتظار را تعریف کن و استعدادهای مطابق را ببین.' },
      { icon: <ChartIcon />, title: 'رتبه‌بندی استعداد', description: 'فقط نمرات و برچسب‌ها — بدون متن آزاد. هم‌راستا با حریم خصوصی.' },
      { icon: <FamilyIcon />, title: 'گزارش والدین', description: 'گزارش حرفه‌ای و قابل ارائه به والدین، به زبان ساده و محافظه‌کارانه.' },
      { icon: <ToolIcon />, title: 'ابزار مشاوره', description: 'زمان مشاوره را نصف کن. تحلیل شکاف خودکار و نقشه راه آماده.' },
    ],
  },
];



function FeatureCard({
  feature,
}: {
  feature: { icon: React.ReactNode; title: string; description: string };
}) {
  return (
    <div
      data-feature-card
      className="p-6 bg-gray-50 rounded-2xl border border-gray-200 shadow-sm hover:shadow-lg hover:border-purple-500/50 transition-[box-shadow,border-color] duration-300 ease-out text-center"
      style={{
        opacity: 0,
        transform: 'translate3d(0, 0, 0)',
        willChange: 'transform, opacity',
      }}
    >
      <div className="text-purple-600 mb-4 flex justify-center">{feature.icon}</div>
      <h4 className="text-lg font-semibold text-gray-900 mb-2 text-center">{feature.title}</h4>
      <p className="text-gray-600 text-sm text-center">{feature.description}</p>
    </div>
  );
}

export function FeaturesSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const rows = Array.from(
      section.querySelectorAll<HTMLElement>('[data-feature-row]')
    );

    if (!rows.length) return;

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    );

    const allCards = Array.from(
      section.querySelectorAll<HTMLElement>('[data-feature-card]')
    );

    if (reducedMotion.matches) {
      allCards.forEach((card) => {
        card.style.opacity = '1';
        card.style.transform = 'none';
        card.style.willChange = 'auto';
      });
      return;
    }

    let active = true;
    const pendingFrames: number[] = [];

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          const row = entry.target as HTMLElement;
          observer.unobserve(row);

          const cards = Array.from(
            row.querySelectorAll<HTMLElement>('[data-feature-card]')
          );

          cards.forEach((card) => {
            const rect = card.getBoundingClientRect();

            // Start at the top edge of the viewport.
            const startOffset = -rect.top;

            // Random, independent delay for every card.
            const randomDelay = Math.floor(Math.random() * 1000);

            card.style.transition = 'none';
            card.style.transform = `translate3d(0, ${startOffset}px, 0)`;
            card.style.opacity = '0';
            card.style.willChange = 'transform, opacity';

            // Commit the starting position before beginning the fall.
            void card.offsetHeight;

            const frame = window.requestAnimationFrame(() => {
              if (!active) return;

              card.style.transition =
                `transform 1500ms cubic-bezier(0.22, 0.75, 0.25, 1) ${randomDelay}ms, ` +
                `opacity 1100ms ease-out ${randomDelay}ms`;

              card.style.transform = 'translate3d(0, 0, 0)';
              card.style.opacity = '1';
            });

            pendingFrames.push(frame);

            card.addEventListener(
              'transitionend',
              (event) => {
                if (event.propertyName === 'transform') {
                  card.style.willChange = 'auto';
                }
              },
              { once: true }
            );
          });
        });
      },
      {
        root: null,
        rootMargin: '0px 0px -10% 0px',
        threshold: 0.05,
      }
    );

    rows.forEach((row) => observer.observe(row));

    return () => {
      active = false;
      observer.disconnect();
      pendingFrames.forEach((frame) => {
        window.cancelAnimationFrame(frame);
      });
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="features"
      className="relative py-24 bg-white"
    >
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center mb-16">
          <h2 className="text-2xl sm:text-3xl md:text-5xl font-bold text-gray-900 text-center">
            چرا <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">tookepa</span>؟
          </h2>
          <p className="mt-4 text-base sm:text-lg text-gray-600 max-w-3xl mx-auto text-center px-4">
            تست، محصول نیست. تحلیل شکاف و نقشه مسیر، محصول است. برای هر مرحله از مسیر شغلی‌ات، ابزار مناسب داری.
          </p>
        </div>

        <div className="space-y-24">
          {audiences.map((audience, idx) => (
            <div
              key={idx}
              data-feature-row
              className="grid grid-cols-1 lg:grid-cols-5 gap-8 lg:gap-12 items-center"
            >
              <div
                className={`relative group lg:col-span-2 ${
                  idx % 2 === 0 ? 'lg:order-1' : 'lg:order-2'
                }`}
              >
                <div className="relative overflow-hidden rounded-[2rem] shadow-xl aspect-[4/3] lg:aspect-[4/5]">
                  <img
                    src={audience.image}
                    alt={audience.imageAlt}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-gray-950/55 via-transparent to-transparent" />
                  <div className="absolute bottom-5 right-5 left-5 text-white">
                    <div className="inline-flex items-center gap-2 rounded-full bg-white/20 backdrop-blur-md border border-white/30 px-4 py-2">
                      <span className="text-white">{audience.icon}</span>
                      <span className="text-sm font-medium">{audience.subtitle}</span>
                    </div>
                  </div>
                </div>
                <div className="absolute -z-10 -bottom-4 -right-4 w-2/3 h-2/3 rounded-[2rem] bg-purple-100/70" />
              </div>

              <div
                className={`lg:col-span-3 ${
                  idx % 2 === 0 ? 'lg:order-2' : 'lg:order-1'
                }`}
              >
                <div className="flex items-center gap-3 mb-7">
                  <span className="flex items-center justify-center w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 shrink-0">
                    {audience.icon}
                  </span>
                  <div>
                    <h3 className="text-2xl md:text-3xl font-bold text-gray-900">
                      {audience.title}
                    </h3>
                    <p className="text-sm text-gray-500 mt-1">{audience.subtitle}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {audience.features.map((feature, i) => (
                    <FeatureCard
                      key={i}
                      feature={feature}
                    />
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}