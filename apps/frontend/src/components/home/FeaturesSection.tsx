'use client';

import { useEffect, useRef, useState } from 'react';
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

        <div className="space-y-20">
          {audiences.map((audience, idx) => (
              <div key={idx} data-feature-row>              <div className="flex items-center justify-center gap-3 mb-8">
                <span className="text-purple-600">{audience.icon}</span>
                <div className="text-center">
                  <h3 className="text-2xl font-bold text-gray-900">{audience.title}</h3>
                  <p className="text-sm text-gray-500">{audience.subtitle}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                {audience.features.map((feature, i) => (
                  <FeatureCard
                    key={i}
                    feature={feature}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}