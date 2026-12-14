'use client';

import { useEffect, useRef, useState } from 'react';
import { Starfall } from './Starfall';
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

function FeatureCard({ feature, index }: { feature: { icon: React.ReactNode; title: string; description: string }; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`p-6 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 shadow-lg hover:border-purple-400/50 transition-all duration-700 text-center ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-16'
      }`}
      style={{ transitionDelay: `${index * 100}ms` }}
    >
      <div className="text-white mb-4 flex justify-center">{feature.icon}</div>
      <h4 className="text-lg font-semibold text-white mb-2 text-center">{feature.title}</h4>
      <p className="text-gray-200 text-sm text-center">{feature.description}</p>
    </div>
  );
}

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="relative py-24 overflow-hidden"
      style={{
        background: 'linear-gradient(135deg, #82215d 0%, #392969 60%, #1a1a2e 100%)',
      }}
    >
      {/* هاله نور کهکشان در بالای بخش */}
      <div
        className="absolute top-0 left-0 right-0 h-96 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at 30% 0%, rgba(130, 33, 93, 0.6) 0%, rgba(57, 41, 105, 0.3) 40%, transparent 70%)',
        }}
      />
      {/* ریزش ستاره‌ها */}
      <Starfall />

      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center mb-16">
          <h2 className="text-2xl sm:text-3xl md:text-5xl font-bold text-white text-center">
            چرا <span className="bg-gradient-to-r from-purple-300 to-pink-300 bg-clip-text text-transparent">tookepa</span>؟
          </h2>
          <p className="mt-4 text-base sm:text-lg text-gray-200 max-w-3xl mx-auto text-center px-4">
            تست، محصول نیست. تحلیل شکاف و نقشه مسیر، محصول است. برای هر مرحله از مسیر شغلی‌ات، ابزار مناسب داری.
          </p>
        </div>

        <div className="space-y-20">
          {audiences.map((audience, idx) => (
            <div key={idx}>
              <div className="flex items-center justify-center gap-3 mb-8">
                <span className="text-white">{audience.icon}</span>
                <div className="text-center">
                  <h3 className="text-2xl font-bold text-white">{audience.title}</h3>
                  <p className="text-sm text-gray-300">{audience.subtitle}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                {audience.features.map((feature, i) => (
                  <FeatureCard key={i} feature={feature} index={i} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}