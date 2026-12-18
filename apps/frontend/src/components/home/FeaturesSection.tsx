'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
  CompassIcon, MapIcon, BriefcaseIcon, ChartIcon,
  LightbulbIcon, ScaleIcon, ClipboardIcon, TrendIcon,
  RefreshIcon, TargetIcon, BookIcon, UsersIcon,
  BuildingIcon, FamilyIcon, ToolIcon,
} from './FeatureIcons';


const audiences = [
  {
    title: 'برای نوجوانان؛ شناخت بهتر خود و آینده',
    subtitle: 'مخاطب اصلی نسخه فعلی · ۱۵ تا ۱۸ سال',
    variant: 'students' as const,
    visualSrc: '/images/audiences/teenagers.gif',
    icon: <CompassIcon className="h-8 w-8" />,
    status: 'available',
    statusLabel: 'نسخه فعلی',
    description: 'از شناخت علایق و ویژگی‌های فردی شروع کن و ببین چه مسیرهای شغلی می‌توانند با تو تناسب داشته باشند.',
    features: [
      { icon: <CompassIcon />, title: 'ارزیابی چندبُعدی', description: 'بررسی علایق شغلی، ویژگی‌های شخصیتی، توانایی‌های شناختی و ارزش‌های کاری.' },
      { icon: <TargetIcon />, title: 'آشنایی با نتیجه اولیه', description: 'با استفاده از اعتبار اولیه کیف پول، تیپ علاقه شغلی، سه شغل پیشنهادی و زمینه‌های اصلی قابل بهبود را تجربه کن.' },
      { icon: <ClipboardIcon />, title: 'گزارش تحلیلی', description: 'در گزارش کامل، شناخت دقیق‌تر ابعاد ارزیابی و تحلیل فاصله تا مسیرهای پیشنهادی را دریافت کن.' },
      { icon: <MapIcon />, title: 'برنامه اقدام ۹۰ روزه', description: 'گزارش کامل می‌تواند مسیر پیشنهادی و گام‌های اجرایی ۹۰ روز آینده را در اختیارت قرار دهد.' },
    ],
  },
  {
    title: 'برای والدین؛ همراهی آگاهانه‌تر',
    subtitle: 'همراه مسیر رشد فرزند',
    variant: 'organization' as const,
    visualSrc: '/images/audiences/parents.gif',
    icon: <FamilyIcon className="h-8 w-8" />,
    status: 'available',
    statusLabel: 'در محدوده MVP',
    description: 'به‌جای تصمیم‌گیری به‌جای فرزند، او را در شناخت توانمندی‌ها و بررسی انتخاب‌های آینده همراهی کنید.',
    features: [
      { icon: <UsersIcon />, title: 'شناخت بهتر فرزند', description: 'نتایج ارزیابی را به زبان روشن‌تر ببینید و درباره مسیرهای احتمالی گفت‌وگو کنید.' },
      { icon: <ClipboardIcon />, title: 'گزارش قابل بررسی', description: 'گزارش کامل، نقاط قوت و زمینه‌های قابل توسعه را با جزئیات بیشتری توضیح می‌دهد.' },
      { icon: <TargetIcon />, title: 'گام‌های عملی', description: 'برنامه ۹۰ روزه گزارش می‌تواند به تبدیل شناخت به اقدام‌های مشخص کمک کند.' },
      { icon: <ToolIcon />, title: 'توجه به حریم خصوصی', description: 'امکان مدیریت اطلاعات و درخواست حذف داده‌ها در تجربه والدین پیش‌بینی شده است.' },
    ],
  },
  {
    title: 'برای دانشجویان و بزرگسالان؛ توسعه مسیر حرفه‌ای',
    subtitle: 'چشم‌انداز توسعه محصول',
    variant: 'career' as const,
    visualSrc: '/images/audiences/students.gif',
    icon: <BriefcaseIcon className="h-8 w-8" />,
    status: 'planned',
    statusLabel: 'مسیر توسعه',
    description: 'توکپا در چشم‌انداز بلندمدت خود، تنها به انتخاب شغل اول محدود نمی‌شود؛ تغییر مسیر و رشد حرفه‌ای نیز بخشی از این مسیر است.',
    features: [
      { icon: <RefreshIcon />, title: 'بازنگری مسیر شغلی', description: 'کمک به بررسی تناسب مسیر فعلی با علایق و توانمندی‌های فردی.' },
      { icon: <TargetIcon />, title: 'تحلیل شکاف مهارتی', description: 'شناخت فاصله میان توانمندی‌های فعلی و نیازهای مسیر حرفه‌ای موردنظر.' },
      { icon: <BookIcon />, title: 'یادگیری هدفمند', description: 'پیشنهاد منابع و فعالیت‌های یادگیری متناسب با نیازهای توسعه فردی.' },
      { icon: <TrendIcon />, title: 'رشد در طول زمان', description: 'طراحی تجربه‌ای برای بازبینی هدف‌ها و دنبال کردن پیشرفت حرفه‌ای.' },
    ],
  },
  {
    title: 'برای کسب‌وکارها، مدارس و شبکه متخصصان',
    subtitle: 'چشم‌انداز همکاری‌های سازمانی',
    variant: 'business' as const,
    visualSrc: '/images/audiences/businesses.gif',
    icon: <BuildingIcon className="h-8 w-8" />,
    status: 'planned',
    statusLabel: 'مسیر توسعه',
    description: 'در چشم‌انداز توکپا، سازمان‌ها می‌توانند ظرفیت‌ها و نیازهای خود را بهتر بشناسند، استعدادها را کشف کنند، عملکرد را بهبود دهند و با مشاوران، متخصصان و سایر کسب‌وکارها ارتباط برقرار کنند.',
    features: [
      { icon: <BuildingIcon />, title: 'شناخت و ارزیابی سازمانی', description: 'ارزیابی ظرفیت‌ها، شناخت نیازها و شناسایی زمینه‌های بهبود و توسعه کسب‌وکار.' },
      { icon: <ChartIcon />, title: 'مدیریت و پایش عملکرد', description: 'کمک به مدیریت فعالیت‌های روزانه، پیگیری اهداف و شناسایی فاصله عملکرد با برنامه‌ها.' },
      { icon: <FamilyIcon />, title: 'شبکه ارتباط و همکاری', description: 'ایجاد ارتباط میان مشاوران، متخصصان، مدارس، افراد مستعد و سازمان‌های نیازمند همکاری.' },
      { icon: <ScaleIcon />, title: 'فرصت‌های رشد و بازار', description: 'فراهم شدن زمینه معرفی توانمندی‌ها، فرصت‌های شغلی، همکاری حرفه‌ای و عرضه محصولات و خدمات در شبکه توکپا.' },
    ],
  },
];

const growthAreas = [
  {
    icon: <CompassIcon />,
    title: 'خودشناسی و کشف توانمندی‌ها',
    description: 'شناخت بهتر شخصیت، علایق، استعدادها، نقاط قوت و زمینه‌های قابل بهبود؛ برای اینکه هر فرد تصویر روشن‌تری از خودش و ظرفیت‌های رشدش داشته باشد.',
  },
  {
    icon: <TargetIcon />,
    title: 'هدف‌گذاری و برنامه‌ریزی شخصی',
    description: 'تبدیل خواسته‌ها و آرزوها به هدف‌های مشخص و قابل پیگیری؛ با برنامه‌های روزانه، هفتگی و ماهانه متناسب با شرایط و اولویت‌های هر فرد.',
  },
  {
    icon: <ClipboardIcon />,
    title: 'تمرین روزانه و ساخت عادت‌های مثبت',
    description: 'انجام تمرین‌های کوچک و مستمر، ثبت فعالیت‌های روزانه و ایجاد عادت‌هایی که به یادگیری، نظم شخصی و پیشرفت تدریجی کمک می‌کنند.',
  },
  {
    icon: <TrendIcon />,
    title: 'امتیازدهی و رقابت سالم با خود',
    description: 'سنجش میزان تلاش و پایبندی به برنامه، مشاهده روند پیشرفت و مقایسه عملکرد امروز با روزهای گذشته؛ با هدف بهتر شدن نسبت به خودِ دیروز.',
  },
  {
    icon: <UsersIcon />,
    title: 'ارتباط با افراد هم‌مسیر و هم‌سطح',
    description: 'پیدا کردن افراد دارای علایق، هدف‌ها یا سطح پیشرفت نزدیک، تشکیل گروه‌های همراهی و تجربه رقابت سالم و انگیزه‌بخش در مسیر رشد.',
  },
  {
    icon: <LightbulbIcon />,
    title: 'اشتراک‌گذاری تجربه‌ها و دستاوردها',
    description: 'انتشار ایده‌ها، آموخته‌ها، تجربه‌ها و موفقیت‌های شخصی؛ تعامل با محتوای دیگران و الهام گرفتن از مسیر رشد اعضای جامعه توکپا.',
  },
];



function FeatureCardDeck({ children, className }: {
  children: React.ReactNode;
  className: string;
}) {
  const deckRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const deck = deckRef.current;
    if (!deck) return;

    const cards = Array.from(
      deck.querySelectorAll<HTMLElement>('.tk-drop-card'),
    );
    if (!cards.length) return;

    const arrangeStack = () => {
      const centerX = deck.clientWidth / 2;
      const centerY = deck.clientHeight / 2;

      cards.forEach((card, index) => {
        const layer = index - (cards.length - 1) / 2;
        const cardCenterX = card.offsetLeft + card.offsetWidth / 2;
        const cardCenterY = card.offsetTop + card.offsetHeight / 2;

        card.style.setProperty(
          '--tk-stack-x',
          `${centerX - cardCenterX + layer * 14}px`,
        );
        card.style.setProperty(
          '--tk-stack-y',
          `${centerY - cardCenterY + layer * 9}px`,
        );
        card.style.setProperty('--tk-stack-rotate', `${layer * 5.5}deg`);
        card.style.setProperty('--tk-deal-delay', `${index * 150}ms`);
        card.style.zIndex = String(cards.length - index);
      });
    };

    arrangeStack();

    let dealTimeout: number | undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          arrangeStack();
          deck.classList.remove('tk-card-deck--dealt');

          // Force the browser to register the stacked starting position.
          void deck.offsetHeight;

          if (dealTimeout !== undefined) {
            window.clearTimeout(dealTimeout);
          }

          // Keep the stacked cards visible before spreading them into the grid.
          dealTimeout = window.setTimeout(() => {
            deck.classList.add('tk-card-deck--dealt');
            dealTimeout = undefined;
          }, 420);
        } else {
          if (dealTimeout !== undefined) {
            window.clearTimeout(dealTimeout);
            dealTimeout = undefined;
          }

          deck.classList.remove('tk-card-deck--dealt');
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    );

    observer.observe(deck!);

    return () => {
      observer.disconnect();

      if (dealTimeout !== undefined) {
        window.clearTimeout(dealTimeout);
      }

      deck.classList.remove('tk-card-deck--dealt');
      cards.forEach((card) => {
        card.style.removeProperty('--tk-stack-x');
        card.style.removeProperty('--tk-stack-y');
        card.style.removeProperty('--tk-stack-rotate');
        card.style.removeProperty('--tk-deal-delay');
        card.style.removeProperty('z-index');
      });
    };
  }, []);

  return (
    <div ref={deckRef} className={`tk-card-deck ${className}`}>
      {children}
    </div>
  );
}

function FeatureCard({ feature, index = 0 }: {
  feature: { icon: React.ReactNode; title: string; description: string };
  index?: number;
}) {
  const cardRef = useRef<HTMLElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const element = cardRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const card = entry.target as HTMLElement;

        if (entry.isIntersecting) {
          const startOffset = -card.getBoundingClientRect().top;

          card.style.setProperty(
            '--tk-drop-start',
            `${startOffset}px`,
          );

          // Apply the starting position before triggering the drop.
          void card.offsetHeight;
          setIsVisible(true);
        } else {
          setIsVisible(false);
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <article
      ref={cardRef}
      style={{ '--tk-drop-delay': `${(index % 4) * 110}ms` } as React.CSSProperties}
      className={`tk-drop-card group/card flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white/95 px-4 py-4 text-center shadow-[0_8px_30px_rgba(30,27,75,0.06)] transition duration-300 hover:border-purple-300 hover:shadow-[0_16px_38px_rgba(109,40,217,0.12)] sm:p-6 ${isVisible ? 'tk-drop-card-visible' : ''}`}
    >
      <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-100 to-fuchsia-100 text-purple-700 transition-transform duration-300 group-hover/card:scale-110">
        {feature.icon}
      </div>
      <h4 className="mb-2 text-base font-bold text-slate-900 sm:text-lg">{feature.title}</h4>
      <p className="text-sm leading-7 text-slate-600">{feature.description}</p>
    </article>
  );
}

function AudienceShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;

    const interval = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % audiences.length);
    }, 5000);

    return () => window.clearInterval(interval);
  }, [isPaused]);

  const audience = audiences[activeIndex];

  const visualBackgrounds = [
    'from-violet-100 via-purple-50 to-fuchsia-100',
    'from-sky-100 via-indigo-50 to-blue-100',
    'from-cyan-100 via-teal-50 to-emerald-100',
    'from-amber-100 via-orange-50 to-rose-100',
  ];

  const visualAccents = [
    'bg-fuchsia-200/70',
    'bg-indigo-200/70',
    'bg-cyan-200/70',
    'bg-violet-200/70',
  ];

  const tabLabels = ['نوجوانان', 'والدین', 'دانشجویان', 'کسب‌وکارها'];

  return (
    <div
      id="audiences"
      className="mx-auto max-w-6xl"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div
        role="tablist"
        aria-label="خدمات توکپا برای گروه‌های مختلف"
        className="mx-auto mb-7 flex w-full max-w-full flex-nowrap items-center justify-center gap-1 overflow-x-auto rounded-2xl border border-purple-100 bg-white/80 p-1.5 shadow-sm backdrop-blur-sm sm:w-fit sm:gap-1.5 sm:p-2"
      >
        {audiences.map((item, index) => (
          <button
            key={item.variant}
            id={`audience-tab-${index}`}
            type="button"
            role="tab"
            aria-selected={activeIndex === index}
            aria-controls="audience-panel"
            onClick={() => setActiveIndex(index)}
            className={`relative flex min-h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-extrabold transition-all duration-300 sm:min-h-12 sm:gap-2 sm:rounded-xl sm:px-4 sm:text-sm ${
              activeIndex === index
                ? 'bg-gradient-to-l from-purple-700 to-fuchsia-600 text-white shadow-lg shadow-purple-200'
                : 'bg-transparent text-slate-600 hover:bg-purple-50 hover:text-purple-700'
            }`}
          >
            <span className="[&>svg]:h-5 [&>svg]:w-5" aria-hidden="true">
              {item.icon}
            </span>
            <span>{tabLabels[index]}</span>
            {activeIndex === index && (
              <span
                aria-hidden="true"
                className="absolute -bottom-[7px] left-1/2 h-0 w-0 -translate-x-1/2 border-x-[8px] border-t-[8px] border-x-transparent border-t-purple-700"
              />
            )}
          </button>
        ))}
      </div>

      <article
        id="audience-panel"
        role="tabpanel"
        aria-labelledby={`audience-tab-${activeIndex}`}
        aria-live="off"
        className="relative overflow-hidden rounded-[2rem] border border-purple-100 bg-white p-5 shadow-[0_20px_65px_rgba(46,30,90,0.09)] sm:p-8 lg:p-10"
      >


        <div
          key={audience.variant}
          className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-5 lg:gap-12"
        >
          <div className="relative lg:col-span-2">
            <div
              className={`group relative flex aspect-[5/4] flex-col items-center justify-center overflow-hidden rounded-[1.75rem] border border-white/80 bg-gradient-to-br ${visualBackgrounds[activeIndex]} shadow-[0_20px_55px_rgba(30,27,75,0.12)] sm:aspect-[4/3]`}
            >
              <div className="pointer-events-none absolute -left-12 -top-12 h-48 w-48 rounded-full bg-white/50 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-16 -right-10 h-56 w-56 rounded-full bg-white/60 blur-2xl" />

              <div className="relative z-10 flex h-24 w-24 items-center justify-center rounded-[1.75rem] border border-white/80 bg-white/75 text-purple-700 shadow-xl shadow-purple-900/10 backdrop-blur-sm transition duration-500 group-hover:scale-105 sm:h-32 sm:w-32">
                <span className="[&>svg]:h-12 [&>svg]:w-12 sm:[&>svg]:h-16 sm:[&>svg]:w-16">
                  {audience.icon}
                </span>
              </div>

              <div className="relative z-10 mt-6 max-w-[88%] text-center">
                <p className="text-xl font-black leading-9 text-slate-800 sm:text-2xl">
                  {tabLabels[activeIndex]}
                </p>
                <span className="mt-3 inline-flex rounded-full border border-white/80 bg-white/70 px-4 py-2 text-xs font-semibold text-slate-600 backdrop-blur-sm">
                  {audience.subtitle}
                </span>
              </div>

              <span className="absolute bottom-4 left-4 rounded-full border border-white/70 bg-white/65 px-3 py-2 text-xs font-bold text-slate-600 backdrop-blur-sm">
                ۰{activeIndex + 1} / ۰۴
              </span>

              <div className={`absolute -bottom-10 -right-10 h-36 w-36 rounded-full ${visualAccents[activeIndex]} opacity-70 blur-2xl`} />
            </div>
          </div>

          <div className="lg:col-span-3">
            <div className="mb-6 flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-100 to-fuchsia-100 text-purple-700 shadow-sm ring-1 ring-purple-200/70 sm:h-14 sm:w-14">
                {audience.icon}
              </span>

              <div className="min-w-0">
                <span
                  className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                    audience.status === 'available'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {audience.statusLabel}
                </span>

                <h3 className="mt-2 text-xl font-black leading-relaxed text-gray-900 sm:text-2xl md:text-3xl">
                  {audience.title}
                </h3>
                <p className="mt-2 text-sm leading-8 text-gray-600">
                  {audience.description}
                </p>
              </div>
            </div>

            <FeatureCardDeck
              key={audience.variant}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              {audience.features.map((feature, index) => (
                <FeatureCard
                  key={`${audience.variant}-${index}`}
                  feature={feature}
                />
              ))}
            </FeatureCardDeck>
          </div>
        </div>

        <div className="relative mt-8 flex items-center justify-between border-t border-purple-100 pt-5">
          <div className="flex items-center gap-2" aria-label={`اسلاید ${activeIndex + 1} از ۴`}>
            {audiences.map((item, index) => (
              <button
                key={item.variant}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`نمایش بخش ${tabLabels[index]}`}
                aria-current={activeIndex === index ? 'true' : undefined}
                className={`h-2 rounded-full transition-all duration-300 ${
                  activeIndex === index
                    ? 'w-8 bg-purple-700'
                    : 'w-2 bg-purple-200 hover:bg-purple-400'
                }`}
              />
            ))}
          </div>

          <span className="text-xs font-medium text-slate-400">
            {isPaused ? 'توقف با قرارگیری نشانگر روی اسلاید' : 'تغییر خودکار هر ۵ ثانیه'}
          </span>
        </div>
      </article>
    </div>
  );
}

export function FeaturesSection() {
  const headerRef = useRef<HTMLElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [sectionVisible, setSectionVisible] = useState(false);

  useEffect(() => {
    const element = headerRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHeaderVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.18, rootMargin: '0px 0px -8% 0px' },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = sectionRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => setSectionVisible(entry.isIntersecting),
      { threshold: 0 },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return;

    const deck = document.querySelector<HTMLElement>('.tk-future-deck');
    if (!deck) return;

    const cards = Array.from(
      deck?.querySelectorAll<HTMLElement>('[data-future-card]') ?? [],
    );

    if (!cards.length) return;

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    );

    let activeAnimations: Animation[] = [];
    let isVisible = false;
    let animationLayer: HTMLDivElement | null = null;
    const originalVisibility = new Map<HTMLElement, string>();

    const cancelAnimations = () => {
      activeAnimations.forEach((animation) => animation.cancel());
      activeAnimations = [];
    };

    const cleanupAnimationLayer = () => {
      animationLayer?.remove();
      animationLayer = null;

      originalVisibility.forEach((visibility, card) => {
        card.style.visibility = visibility;
      });
      originalVisibility.clear();
    };

    const resetCards = () => {
      cancelAnimations();
      cleanupAnimationLayer();

      cards.forEach((card) => {
        card.style.removeProperty('z-index');
        card.style.removeProperty('will-change');
      });
    };

    const playDealAnimation = () => {
      resetCards();

      if (reducedMotion.matches) return;

      const columnCount = Math.max(
        1,
        getComputedStyle(deck!).gridTemplateColumns
          .split(/\s+/)
          .filter(Boolean).length,
      );

      const lightSweep = deck!.animate(
        [
          {
            opacity: 0,
            transform: 'translate3d(-180%, 0, 0) skewX(-18deg)',
          },
          {
            opacity: 0.85,
            offset: 0.45,
            transform: 'translate3d(-15%, 0, 0) skewX(-18deg)',
          },
          {
            opacity: 0,
            transform: 'translate3d(180%, 0, 0) skewX(-18deg)',
          },
        ],
        {
          duration: 1250,
          delay: 100,
          easing: 'ease-in-out',
          pseudoElement: '::after',
        },
      );

      activeAnimations.push(lightSweep);

      const deckRect = deck!.getBoundingClientRect();

      const layer = document.createElement('div');
      layer.setAttribute('aria-hidden', 'true');

      Object.assign(layer.style, {
        position: 'fixed',
        inset: '0',
        zIndex: '999',
        overflow: 'visible',
        pointerEvents: 'none',
        perspective: '1250px',
        perspectiveOrigin: '50% 42%',
        transformStyle: 'preserve-3d',
      });

      document.body.appendChild(layer);
      animationLayer = layer;

      const cardAnimations: Animation[] = [];

      // Copy computed styles recursively so detached visual clones retain
      // the original card appearance, including child-specific CSS rules.
      const copyComputedStyles = (source: Element, target: Element) => {
        const computed = window.getComputedStyle(source);
        const targetStyle = (target as HTMLElement).style;

        for (let i = 0; i < computed.length; i += 1) {
          const property = computed.item(i);
          targetStyle.setProperty(
            property,
            computed.getPropertyValue(property),
            computed.getPropertyPriority(property),
          );
        }

        Array.from(source.children).forEach((child, childIndex) => {
          const targetChild = target.children[childIndex];
          if (targetChild) {
            copyComputedStyles(child, targetChild);
          }
        });
      };

      // Measure every original card before hiding any of them.
      const cardRects = cards.map((card) => card.getBoundingClientRect());

      cards.forEach((card, index) => {
        const row = Math.floor(index / columnCount);
        const rowStart = row * columnCount;
        const rowRects = cardRects.slice(
          rowStart,
          rowStart + columnCount,
        );
        const rect = cardRects[index];
        const direction = row % 2 === 0 ? 1 : -1;

        const rowCenterY =
          rowRects.reduce(
            (sum, rowRect) => sum + rowRect.top + rowRect.height / 2,
            0,
          ) / rowRects.length;

        const stackCenterX =
          direction > 0
            ? deckRect.right - rect.width / 2
            : deckRect.left + rect.width / 2;

        // Start and destination use the same viewport coordinate system.
        const startLeft = stackCenterX - rect.width / 2;
        const startTop = rowCenterY - rect.height / 2;

        const middleLeft = startLeft + (rect.left - startLeft) * 0.32;
        const middleTop = startTop + (rect.top - startTop) * 0.32;

        const clone = card.cloneNode(true) as HTMLElement;

        copyComputedStyles(card, clone);

        clone.removeAttribute('data-future-card');
        clone.setAttribute('aria-hidden', 'true');

        // Override layout properties after copying the original appearance.
        Object.assign(clone.style, {
          position: 'absolute',
          left: `${startLeft}px`,
          top: `${startTop}px`,
          width: `${rect.width}px`,
          height: `${rect.height}px`,
          minWidth: '0',
          boxSizing: 'border-box',
          margin: '0',
          transform: 'none',
          transformOrigin: '50% 50%',
          transformStyle: 'preserve-3d',
          backfaceVisibility: 'visible',
          pointerEvents: 'none',
          zIndex: String(cards.length - index),
          willChange: 'left, top, transform, filter',
        });

        layer.appendChild(clone);

        originalVisibility.set(card, card.style.visibility);
        card.style.visibility = 'hidden';

        const animation = clone.animate(
          [
            {
              offset: 0,
              left: `${startLeft}px`,
              top: `${startTop}px`,
              transform: `rotateY(${direction * 85}deg) scale(0.96)`,
              opacity: 1,
              filter: 'blur(2px) drop-shadow(0 22px 30px rgba(5,0,25,0.28))',
            },
            {
              offset: 0.62,
              left: `${middleLeft}px`,
              top: `${middleTop}px`,
              transform: `rotateY(${direction * 83}deg) scale(0.9)`,
              opacity: 1,
              filter: 'blur(1px) drop-shadow(0 18px 26px rgba(5,0,25,0.24))',
            },
            {
              offset: 0.84,
              left: `${rect.left}px`,
              top: `${rect.top}px`,
              transform: `rotateY(${direction * 5}deg) scale(1.018)`,
              opacity: 1,
              filter: 'blur(0) drop-shadow(0 18px 26px rgba(5,0,25,0.24))',
            },
            {
              offset: 1,
              left: `${rect.left}px`,
              top: `${rect.top}px`,
              transform: 'rotateY(0deg) scale(1)',
              opacity: 1,
              filter: 'blur(0) drop-shadow(0 0 0 rgba(0,0,0,0))',
            },
          ],
          {
            duration: 1180,
            delay: 160 + row * 260,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'both',
          },
        );

        cardAnimations.push(animation);
        activeAnimations.push(animation);
      });

      // Reveal the original grid only after every temporary card has arrived.
      Promise.all(
        cardAnimations.map((animation) =>
          animation.finished.catch(() => undefined),
        ),
      ).then(() => {
        if (animationLayer !== layer) return;

        cleanupAnimationLayer();
        activeAnimations = activeAnimations.filter(
          (animation) => animation !== lightSweep,
        );
      });
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !isVisible) {
          isVisible = true;
          playDealAnimation();
        } else if (!entry.isIntersecting && isVisible) {
          isVisible = false;
          resetCards();
        }
      },
      { threshold: 0.15 },
    );

    observer.observe(deck!);

    return () => {
      observer.disconnect();
      isVisible = false;
      resetCards();
    };
  }, []);

  return (
    <>
      <section ref={sectionRef} id="features" className="relative overflow-visible bg-gradient-to-b from-white via-slate-50 to-white py-24 sm:py-28">
        <div className="pointer-events-none absolute -left-40 top-40 h-96 w-96 rounded-full bg-purple-100/50 blur-3xl" />
        <div className="pointer-events-none absolute -right-40 bottom-20 h-96 w-96 rounded-full bg-fuchsia-100/40 blur-3xl" />

        {/* Viewport-pinned decorations: visible only while Features is in view */}
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-20 transition-opacity duration-500 ${sectionVisible ? 'opacity-100' : 'opacity-0'}`}
        >
        <div aria-hidden="true" className="pointer-events-none absolute left-[-4.75rem] top-[32vh] z-20 h-36 w-36 tk-edge-orbit-left sm:left-[-5.5rem] sm:h-44 sm:w-44 lg:left-[-6rem] lg:h-48 lg:w-48">
          <div className="absolute inset-0 rounded-full border border-fuchsia-300/55 bg-fuchsia-100/10 shadow-[0_0_34px_rgba(232,121,249,0.18)]" />
          <div className="absolute inset-[12px] rounded-full border border-dashed border-purple-300/55 motion-safe:animate-[spin_24s_linear_infinite] motion-reduce:animate-none" />
          <div className="absolute inset-[30px] rounded-full border border-indigo-200/40" />
          <span className="absolute left-1/2 top-2 h-3 w-3 -translate-x-1/2 rounded-full bg-fuchsia-300 shadow-[0_0_15px_rgba(232,121,249,0.9)]" />
          <span className="absolute bottom-5 right-5 h-2 w-2 rounded-full bg-violet-300 shadow-[0_0_10px_rgba(196,181,253,0.8)]" />
        </div>

        <div aria-hidden="true" className="pointer-events-none absolute right-[-4.75rem] top-[54vh] z-20 h-32 w-32 tk-edge-orbit-right sm:right-[-5.5rem] sm:h-40 sm:w-40 lg:right-[-6rem] lg:h-44 lg:w-44">
          <div className="absolute inset-0 rounded-full border border-indigo-300/55 bg-indigo-100/10 shadow-[0_0_34px_rgba(129,140,248,0.18)]" />
          <div className="absolute inset-[11px] rounded-full border border-dashed border-violet-300/55 motion-safe:animate-[spin_28s_linear_infinite_reverse] motion-reduce:animate-none" />
          <div className="absolute inset-[28px] rounded-full border border-fuchsia-200/40" />
          <span className="absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-indigo-300 shadow-[0_0_15px_rgba(129,140,248,0.9)]" />
          <span className="absolute bottom-4 left-5 h-2 w-2 rounded-full bg-fuchsia-300 shadow-[0_0_10px_rgba(232,121,249,0.8)]" />
        </div>

        {/* Small stars near the viewport edges */}
        <span aria-hidden="true" className="pointer-events-none absolute left-[3%] top-[23vh] z-20 text-base text-fuchsia-300/75 drop-shadow-[0_0_8px_rgba(232,121,249,0.65)] motion-safe:animate-[pulse_3.8s_ease-in-out_infinite] motion-reduce:animate-none">✦</span>
        <span aria-hidden="true" className="pointer-events-none absolute left-[7%] top-[67vh] z-20 text-xs text-violet-300/70 motion-safe:animate-[pulse_4.5s_ease-in-out_infinite_500ms] motion-reduce:animate-none">✦</span>
        <span aria-hidden="true" className="pointer-events-none absolute right-[3%] top-[39vh] z-20 text-sm text-indigo-300/75 drop-shadow-[0_0_8px_rgba(165,180,252,0.6)] motion-safe:animate-[pulse_4.2s_ease-in-out_infinite_700ms] motion-reduce:animate-none">✦</span>
        <span aria-hidden="true" className="pointer-events-none absolute right-[7%] top-[76vh] z-20 text-xs text-fuchsia-300/70 motion-safe:animate-[pulse_3.6s_ease-in-out_infinite_300ms] motion-reduce:animate-none">✦</span>

        </div>

        <div className="container relative z-10 mx-auto px-4">
          <header ref={headerRef} className="relative isolate mx-auto mb-20 max-w-5xl overflow-hidden py-12 text-center sm:py-16">
            {/* Ambient light */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
              <div className="absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-300/25 blur-[90px] sm:h-96 sm:w-96" />
              <div className="absolute left-[12%] top-[15%] h-36 w-36 rounded-full bg-fuchsia-300/25 blur-[70px] motion-safe:animate-pulse motion-reduce:animate-none" />
              <div className="absolute right-[10%] bottom-[10%] h-40 w-40 rounded-full bg-indigo-300/25 blur-[75px] motion-safe:animate-pulse motion-reduce:animate-none" />


              {/* Orbit rings */}
<div className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full border-[4px] border-purple-300/35 sm:h-80 sm:w-80" />
<div className="absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-dashed border-fuchsia-300/40 motion-safe:animate-[spin_45s_linear_infinite] motion-reduce:animate-none sm:h-[27rem] sm:w-[27rem]" />
<div className="absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-indigo-300/35 motion-safe:animate-[spin_65s_linear_infinite_reverse] motion-reduce:animate-none sm:h-[34rem] sm:w-[34rem]" />
              {/* Three evenly distributed twinkling stars around the orbit rings */}
              <span aria-hidden="true" className="absolute left-[calc(50%-150px)] top-[calc(50%-105px)] text-[11px] text-fuchsia-300/65 drop-shadow-[0_0_6px_rgba(232,121,249,0.5)] motion-safe:animate-[pulse_3.8s_ease-in-out_infinite] motion-reduce:animate-none">✦</span>
              <span aria-hidden="true" className="absolute left-[calc(50%+150px)] top-[calc(50%-5px)] text-xs text-violet-300/75 drop-shadow-[0_0_7px_rgba(196,181,253,0.6)] motion-safe:animate-[pulse_4.6s_ease-in-out_infinite_800ms] motion-reduce:animate-none">✦</span>
              <span aria-hidden="true" className="absolute left-[calc(50%-15px)] top-[calc(50%+150px)] text-[10px] text-indigo-300/60 drop-shadow-[0_0_5px_rgba(165,180,252,0.45)] motion-safe:animate-[pulse_3.4s_ease-in-out_infinite_400ms] motion-reduce:animate-none">✦</span>

              {/* Floating sparks */}
              <span className="absolute left-[18%] top-[28%] h-2 w-2 rounded-full bg-fuchsia-400 shadow-[0_0_18px_5px_rgba(232,121,249,0.35)] motion-safe:animate-bounce motion-reduce:animate-none" />
              <span className="absolute right-[20%] top-[22%] h-3 w-3 rounded-full bg-violet-400 shadow-[0_0_20px_5px_rgba(167,139,250,0.4)] motion-safe:animate-pulse motion-reduce:animate-none" />
              <span className="absolute bottom-[24%] left-[28%] h-1.5 w-1.5 rounded-full bg-indigo-400 shadow-[0_0_16px_4px_rgba(129,140,248,0.4)] motion-safe:animate-ping motion-reduce:animate-none" />
              <span className="absolute bottom-[20%] right-[27%] text-xl text-fuchsia-300 motion-safe:animate-pulse motion-reduce:animate-none">✦</span>
            </div>

            <div
              className={`relative mx-auto max-w-4xl transition-[opacity,filter,transform] duration-1000 ease-out motion-reduce:transition-none motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:blur-0 ${
                headerVisible
                  ? 'translate-y-0 opacity-100 blur-0 saturate-100'
                  : 'translate-y-3 opacity-30 blur-[3px] saturate-50'
              }`}
            >
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-purple-200/80 bg-white/75 px-5 py-2.5 text-xs font-extrabold text-purple-700 shadow-[0_8px_30px_rgba(109,40,217,0.09)] backdrop-blur-md transition duration-500 hover:-translate-y-1 hover:shadow-[0_12px_35px_rgba(109,40,217,0.16)]">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-fuchsia-400 opacity-75 motion-safe:animate-ping motion-reduce:animate-none" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-purple-600" />
                </span>
                از شناخت استعداد تا ساختن فرصت
                <span className="text-fuchsia-500">✦</span>
              </div>

              <h2 className="text-4xl font-black leading-[1.65] tracking-tight text-slate-900 sm:text-5xl md:text-6xl">
                توکپا؛
                <span className="relative mx-2 inline-block bg-gradient-to-l from-fuchsia-600 via-purple-700 to-indigo-600 bg-clip-text text-transparent">
                  فراتر از یک ابزار ارزیابی
                </span>
              </h2>

              <p className="mx-auto mt-9 max-w-3xl text-base leading-9 text-slate-600 sm:text-lg sm:leading-10">
                توکپا چشم‌اندازی فراتر از یک آزمون دارد؛ بستری هوشمند برای
                <span className="font-bold text-purple-700"> شناخت استعدادها، توسعه توانمندی‌ها </span>
                و تصمیم‌گیری آگاهانه. جایی که شناخت فردی به برنامه‌ریزی،
                رشد و در نهایت ارتباط با افراد، متخصصان، مراکز آموزشی و کسب‌وکارها پیوند می‌خورد.
              </p>

              <div className="mx-auto mt-10 flex max-w-2xl flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                {[
                  { title: 'شناخت', icon: <CompassIcon className="h-4 w-4" />, color: 'border-violet-200 bg-violet-50 text-violet-700' },
                  { title: 'انتخاب مسیر', icon: <MapIcon className="h-4 w-4" />, color: 'border-fuchsia-200 bg-fuchsia-50 text-fuchsia-700' },
                  { title: 'اقدام و رشد', icon: <TrendIcon className="h-4 w-4" />, color: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
                  { title: 'ساختن فرصت', icon: <TargetIcon className="h-4 w-4" />, color: 'border-purple-200 bg-purple-50 text-purple-700' },
                ].map((step, index) => (
                  <div key={step.title} className="flex items-center gap-2.5">
                    <span className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-extrabold shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-md sm:text-sm ${step.color}`}>
                      <span aria-hidden="true">{step.icon}</span>
                      {step.title}
                    </span>
                    {index < 3 && (
                      <span aria-hidden="true" className="text-sm font-bold text-purple-300">←</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </header>

          <AudienceShowcase />

          <section id="growth-journey" aria-labelledby="growth-journey-title" className="mt-28 border-t border-purple-100 pt-20 scroll-mt-24">
            <header className="mx-auto mb-12 max-w-3xl text-center">
              <span className="inline-flex rounded-full border border-fuchsia-200 bg-fuchsia-50 px-4 py-2 text-xs font-bold text-fuchsia-700">
                مسیر رشد و پیشرفت فردی
              </span>
              <h2 id="growth-journey-title" className="mt-5 text-3xl font-black leading-relaxed text-gray-900 sm:text-4xl">
                از خودشناسی تا ساختن نسخه بهتر خودت
              </h2>
              <p className="mt-5 text-base leading-9 text-gray-600 sm:text-lg">
                رشد واقعی با شناخت خود آغاز می‌شود و با هدف‌گذاری، تمرین و استمرار ادامه پیدا می‌کند.
                چشم‌انداز توکپا ایجاد مسیری یکپارچه است تا افراد بتوانند توانمندی‌های خود را بشناسند،
                برای زندگی و آینده‌شان برنامه‌ریزی کنند، پیشرفتشان را بسنجند و در کنار دیگران انگیزه بگیرند.
              </p>
            </header>
            <FeatureCardDeck className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {growthAreas.map((feature, index) => (
                <FeatureCard key={`growth-${index}`} feature={feature} />
              ))}
            </FeatureCardDeck>
          </section>
        </div>
      </section>

      <section
        id="future"
        className="relative isolate overflow-hidden bg-[#110b24] py-24 text-white sm:py-28"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_15%_20%,rgba(124,58,237,0.30),transparent_45%),radial-gradient(ellipse_at_85%_75%,rgba(192,38,211,0.25),transparent_45%),linear-gradient(120deg,#15102c_0%,#35105b_52%,#17102d_100%)]" />
        <div className="pointer-events-none absolute -left-32 top-20 h-96 w-96 rounded-full bg-violet-600/20 blur-[110px]" />
        <div className="pointer-events-none absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-fuchsia-500/20 blur-[110px]" />

        <div className="container relative mx-auto px-4">
          <header className="mx-auto mb-14 max-w-3xl text-center sm:mb-16">
            <span className="inline-flex items-center gap-2 rounded-full border border-purple-200/20 bg-white/[0.08] px-5 py-2 text-xs font-bold text-purple-100 shadow-[0_0_28px_rgba(168,85,247,0.12)] backdrop-blur-xl">
              <span aria-hidden="true" className="text-fuchsia-300">✦</span>
              چشم‌انداز بلندمدت توکپا
            </span>

            <h2 className="mt-7 text-3xl font-black leading-relaxed sm:text-4xl lg:text-5xl">
              از شناخت فردی تا توسعه
              <span className="block bg-gradient-to-l from-fuchsia-300 via-purple-200 to-indigo-300 bg-clip-text text-transparent">
                یک اکوسیستم هوشمند
              </span>
            </h2>

            <p className="mt-6 text-sm leading-8 text-purple-100/80 sm:text-base sm:leading-9">
              توکپا با شناخت استعدادها و نیازهای افراد آغاز می‌کند، اما چشم‌انداز آن
              فراتر از ارزیابی و انتخاب مسیر است. در این مسیر، هر فرد می‌تواند برای
              خودش هدف تعیین کند، تمرین‌های روزانه انجام دهد، میزان پیشرفتش را بسنجد
              و با عملکرد گذشته خود و افراد هم‌مسیر رقابت سالم داشته باشد. در ادامه،
              توکپا به بستری اجتماعی برای ارتباط افراد هم‌سن‌وسال و هم‌سطح، پیدا کردن
              دوستان هم‌مسیر، انتشار تجربه‌ها و دستاوردها و تعامل با محتوای دیگران
              تبدیل خواهد شد؛ شبکه‌ای که در کنار رشد فردی، فرصت یادگیری و همکاری را
              نیز فراهم می‌کند.
            </p>

            <p className="mt-4 text-xs leading-7 text-purple-200/65 sm:text-sm">
              این قابلیت‌ها چشم‌انداز توسعه توکپا را نشان می‌دهند و به معنای
              فعال بودن همه آن‌ها در نسخه فعلی نیست. قابلیت‌های قابل استفاده
              امروز در بخش‌های مربوط به نسخه فعلی مشخص شده‌اند.
            </p>
          </header>

          <div className="tk-future-deck mx-auto grid w-full max-w-6xl grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
            {[
              ['شناخت و تشخیص', 'ارزیابی استعدادها، توانمندی‌ها و نیازهای فردی و سازمانی'],
              ['برنامه رشد شخصی', 'هدف‌گذاری و برنامه‌ریزی روزانه، هفتگی و ماهانه'],
              ['تمرین و عادت‌سازی', 'تمرین‌های مستمر و پیگیری فعالیت‌های روزانه'],
              ['امتیاز پیشرفت', 'سنجش تلاش و مقایسه عملکرد با گذشته بر اساس برنامه شخصی'],
              ['چالش‌های هم‌سطح', 'رقابت سالم و انگیزه‌بخش با افراد دارای شرایط نزدیک'],
              ['جامعه اجتماعی سن‌محور', 'یافتن دوستان هم‌سن‌وسال و هم‌مسیر با رعایت ایمنی'],
              ['انتشار و تعامل', 'اشتراک تجربه‌ها، محتوا، دستاوردها و تعامل با دیگران'],
              ['شبکه مشاوران', 'ارتباط مدارس، مشاوران، متخصصان و مراکز آموزشی'],
              ['همکاری تجاری', 'شبکه‌سازی و ایجاد فرصت همکاری میان کسب‌وکارها'],
              ['بازار توکپا', 'معرفی و در آینده عرضه محصولات و خدمات در شبکه تجاری'],
            ].map(([title, description], index) => (
              <div
                key={title}
                data-future-card
                style={{ '--future-index': index } as React.CSSProperties}
                className="tk-future-card group relative overflow-hidden rounded-xl border p-3 backdrop-blur-2xl sm:rounded-2xl sm:p-4"
              >
                <div className="relative z-10 flex h-full flex-col items-center text-center">
                  <div className="flex w-full flex-col items-center gap-2">
                    <span className="tk-future-card__icon flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-lg sm:h-10 sm:w-10 sm:text-xl" aria-hidden="true">
                      {['✦', '◎', '↗', '◈', '◇', '◉', '⇧', '✧', '⇄', '▣'][index]}
                    </span>
                    <span className="font-mono text-xs font-bold tracking-widest text-purple-200/60">
                      ۰{index + 1}
                    </span>
                  </div>

                  <h3 className="mt-3 w-full text-center text-sm font-black leading-6 text-white sm:text-base">
                    {title}
                  </h3>

                  <p className="mt-1 min-h-[3rem] w-full text-center text-xs leading-6 text-purple-100/75 sm:text-[13px]">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="report-preview" className="bg-white py-20 sm:py-24">
        <div className="container mx-auto px-4">
          <div className="overflow-hidden rounded-[2rem] border border-purple-100 bg-gradient-to-l from-purple-50 via-white to-fuchsia-50 p-8 shadow-sm sm:p-12">
            <div className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
              <div>
                <span className="text-xs font-bold text-purple-700">قبل از تصمیم‌گیری، با خروجی آشنا شو</span>
                <h2 className="mt-3 text-2xl font-black leading-relaxed text-gray-900 sm:text-3xl">
                  نمونه گزارش توکپا را ببین
                </h2>
                <p className="mt-4 max-w-2xl text-sm leading-8 text-gray-600 sm:text-base">
                  پیش از تهیه گزارش کامل، با ساختار و نوع تحلیل آن آشنا شو؛
                  از جمع‌بندی ارزیابی و پیشنهادهای شغلی تا تحلیل زمینه‌های قابل
                  توسعه و برنامه اقدام.
                </p>
              </div>
              <Link href="/sample-report" className="inline-flex items-center justify-center gap-2 rounded-full bg-purple-700 px-7 py-4 text-sm font-bold text-white transition hover:bg-purple-800">
                <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
                  <path d="M14 2v6h6M8 13h8M8 17h8" />
                </svg>
                <span>مشاهده نمونه گزارش</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
