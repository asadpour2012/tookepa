'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useLocale } from '@/i18n/LocaleProvider';
import { formatNumber } from '@/i18n/format';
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

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    );

    let isVisible = false;
    let animationLayer: HTMLDivElement | null = null;
    let activeAnimations: Animation[] = [];
    const originalVisibility = new Map<HTMLElement, string>();

    const restoreCards = () => {
      activeAnimations.forEach((animation) => animation.cancel());
      activeAnimations = [];

      animationLayer?.remove();
      animationLayer = null;

      originalVisibility.forEach((visibility, card) => {
        card.style.visibility = visibility;
      });
      originalVisibility.clear();
    };

    const copyComputedStyles = (
      source: HTMLElement,
      target: HTMLElement,
    ) => {
      const computed = window.getComputedStyle(source);

      Array.from(computed).forEach((property) => {
        target.style.setProperty(
          property,
          computed.getPropertyValue(property),
          computed.getPropertyPriority(property),
        );
      });

      const sourceChildren = Array.from(source.children);
      const targetChildren = Array.from(target.children);

      sourceChildren.forEach((child, index) => {
        const targetChild = targetChildren[index];

        if (
          child instanceof HTMLElement &&
          targetChild instanceof HTMLElement
        ) {
          copyComputedStyles(child, targetChild);
        }
      });
    };

    const playDealAnimation = () => {
      restoreCards();

      if (reducedMotion.matches) return;

      const deckRect = deck.getBoundingClientRect();
      const centerX = deckRect.left + deckRect.width / 2;
      const centerY = deckRect.top + deckRect.height / 2;

      const animations: Animation[] = [];

      cards.forEach((card, index) => {
        const rect = card.getBoundingClientRect();

        if (rect.width === 0 || rect.height === 0) return;

        const offsetX = centerX - (rect.left + rect.width / 2);
        const offsetY = centerY - (rect.top + rect.height / 2);
        const fanAngle = (index - (cards.length - 1) / 2) * 5;
        const computedTransform = window.getComputedStyle(card).transform;
        const finalTransform =
          computedTransform === 'none' ? '' : computedTransform;

        card.style.zIndex = String(cards.length - index);
        card.style.willChange = 'transform';

        const animation = card.animate(
          [
            {
              transform: `translate3d(${offsetX}px, ${offsetY}px, 0) rotateZ(${fanAngle}deg) scale(0.92) ${finalTransform}`,
              opacity: 1,
              filter: 'blur(1px) drop-shadow(0 12px 20px rgba(5,0,25,0.22))',
            },
            {
              offset: 0.18,
              transform: `translate3d(${offsetX}px, ${offsetY}px, 0) rotateZ(${fanAngle}deg) scale(0.96) ${finalTransform}`,
              opacity: 1,
              filter: 'blur(0.5px) drop-shadow(0 16px 24px rgba(5,0,25,0.24))',
            },
            {
              offset: 0.62,
              transform: `translate3d(${offsetX * 0.52}px, ${offsetY * 0.52}px, 0) rotateZ(${fanAngle * 0.55}deg) scale(0.9) ${finalTransform}`,
              opacity: 1,
              filter: 'blur(1px) drop-shadow(0 18px 26px rgba(5,0,25,0.24))',
            },
            {
              offset: 0.84,
              transform: `translate3d(0, 0, 0) rotateZ(${fanAngle * 0.08}deg) scale(1.018) ${finalTransform}`,
              opacity: 1,
              filter: 'blur(0) drop-shadow(0 18px 26px rgba(5,0,25,0.24))',
            },
            {
              offset: 1,
              transform: finalTransform || 'none',
              opacity: 1,
              filter: 'blur(0) drop-shadow(0 0 0 rgba(0,0,0,0))',
            },
          ],
          {
            duration: 1180,
            delay: 160 + index * 180,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'both',
          },
        );

        animations.push(animation);
      });

      activeAnimations = animations;

      Promise.all(
        animations.map((animation) =>
          animation.finished.catch(() => undefined),
        ),
      ).then(() => {
        if (activeAnimations !== animations) return;

        animations.forEach((animation) => animation.cancel());
        activeAnimations = [];

        cards.forEach((card) => {
          card.style.removeProperty('z-index');
          card.style.removeProperty('will-change');
        });
      });
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;

        observer.disconnect();
        playDealAnimation();
      },
      { threshold: 0.15 },
    );

    observer.observe(deck);

    return () => {
      observer.disconnect();
      isVisible = false;
      restoreCards();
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

  return (
    <article
      ref={cardRef}
      style={{ '--tk-drop-delay': `${(index % 4) * 110}ms` } as React.CSSProperties}
      className="tk-drop-card flex flex-col items-center rounded-xl border border-slate-200/80 bg-white/95 px-3 py-2.5 text-center sm:p-3 tk-drop-card-visible"
    >
      <div className="mb-1.5 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-100 to-fuchsia-100 text-purple-700">
        {feature.icon}
      </div>
      <h4 className="mb-1 text-sm font-bold text-slate-900">{feature.title}</h4>
      <p className="text-xs leading-5 text-slate-600">{feature.description}</p>
    </article>
  );
}

function AudienceShowcase() {
  const { t, direction, locale } = useLocale();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const orderedAudiences = [
    audiences[0],
    audiences[2],
    audiences[1],
    audiences[3],
  ];

  useEffect(() => {
    if (isHovered) return;

    const interval = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % orderedAudiences.length);
    }, 5000);

    return () => window.clearInterval(interval);
    }, [isHovered]);
  const audience = orderedAudiences[activeIndex];

  const audienceSuffix =
    audience.variant === 'students' ? 'Teenagers' :
    audience.variant === 'organization' ? 'Parents' :
    audience.variant === 'career' ? 'Students' : 'Business';

  const featurePrefix =
    audience.variant === 'students' ? 'teenagers' :
    audience.variant === 'organization' ? 'parents' :
    audience.variant === 'career' ? 'students' : 'business';

  const audienceTitle = t('features', `audience${audienceSuffix}Title`);
  const audienceSubtitle = t('features', `audience${audienceSuffix}Subtitle`);
  const audienceDescription = t('features', `audience${audienceSuffix}Description`);

  const audienceFeatures = audience.features.map((feature, index) => ({
    ...feature,
    title: t('features', `${featurePrefix}Feature${index + 1}Title`),
    description: t('features', `${featurePrefix}Feature${index + 1}Description`),
  }));

  const audienceStatus = audience.variant === 'organization'
    ? t('features', 'mvpStatus')
    : audience.status === 'available'
      ? t('features', 'availableStatus')
      : t('features', 'plannedStatus');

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

  const tabLabels = [
    t('features', 'tabTeenagers'),
    t('features', 'tabStudents'),
    t('features', 'tabParents'),
    t('features', 'tabBusinesses'),
  ];

  return (
    <div
      id="audiences"
      dir={direction}
      className="mx-auto max-w-6xl"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        role="tablist"
        aria-label={t('features', 'tablistLabel')}
        className="mx-auto mb-3 grid w-fit max-w-full grid-cols-2 items-center justify-center gap-1.5 rounded-xl border border-purple-100 bg-white/80 p-1.5 shadow-sm backdrop-blur-sm sm:flex sm:flex-nowrap sm:gap-2 sm:p-2"
      >
        {orderedAudiences.map((item, index) => (
          <button
            key={item.variant}
            id={`audience-tab-${index}`}
            type="button"
            role="tab"
            aria-selected={activeIndex === index}
            aria-controls="audience-panel"
            onClick={() => setActiveIndex(index)}
            className={`relative flex min-h-11 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-extrabold sm:min-h-12 sm:w-auto sm:gap-2 sm:rounded-xl sm:px-4 sm:text-sm ${
              activeIndex === index
                ? 'bg-gradient-to-l from-purple-700 to-fuchsia-600 text-white shadow-lg shadow-purple-200'
                : 'bg-transparent text-slate-600'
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
        className="relative overflow-hidden rounded-2xl border border-purple-100 bg-white p-3 shadow-[0_12px_35px_rgba(46,30,90,0.08)] sm:p-4 lg:p-5"
      >


        <div
          key={audience.variant}
          className="tk-audience-slide-in relative grid grid-cols-1 items-center gap-4 lg:grid-cols-5 lg:gap-6"
        >
          <div className="relative lg:col-span-2">
            <div
              className={`group relative flex aspect-[16/10] flex-col items-center justify-center overflow-hidden rounded-2xl border border-white/80 bg-gradient-to-br ${visualBackgrounds[activeIndex]} shadow-[0_12px_35px_rgba(30,27,75,0.10)] sm:aspect-[16/10] lg:aspect-[4/3]`}
            >


              <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/80 bg-white/75 text-purple-700 sm:h-20 sm:w-20">
                <span className="[&>svg]:h-12 [&>svg]:w-12 sm:[&>svg]:h-16 sm:[&>svg]:w-16">
                  {audience.icon}
                </span>
              </div>

              <div className="relative z-10 mt-3 max-w-[88%] text-center">
                <p className="text-lg font-black leading-7 text-slate-800 sm:text-xl">
                  {tabLabels[activeIndex]}
                </p>
                <span className="mt-2 inline-flex rounded-full border border-white/80 bg-white/70 px-3 py-1.5 text-[11px] font-semibold text-slate-600 backdrop-blur-sm">
                  {audienceSubtitle}
                </span>
              </div>

              <span className="absolute bottom-4 left-4 rounded-full border border-white/70 bg-white/65 px-3 py-2 text-xs font-bold text-slate-600 backdrop-blur-sm">
                ۰{activeIndex + 1} / ۰۴
              </span>


            </div>
          </div>

          <div className="lg:col-span-3">
            <div className="mb-3 flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-100 to-fuchsia-100 text-purple-700 shadow-sm ring-1 ring-purple-200/70 sm:h-11 sm:w-11">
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
                  {audienceStatus}
                </span>

                <h3 className="mt-1 text-lg font-black leading-7 text-gray-900 sm:text-xl">
                  {audienceTitle}
                </h3>
                <p className="mt-1 text-xs leading-6 text-gray-600 sm:text-sm sm:leading-6">
                  {audienceDescription}
                </p>
              </div>
            </div>

            <FeatureCardDeck
              key={audience.variant}
              className="grid grid-cols-1 gap-2 sm:grid-cols-2"
            >
              {audienceFeatures.map((feature, index) => (
                <FeatureCard
                  key={`${audience.variant}-${index}`}
                  feature={feature}
                />
              ))}
            </FeatureCardDeck>
          </div>
        </div>

        <div className="relative mt-4 flex items-center justify-between border-t border-purple-100 pt-3">
          <div
            className="flex items-center gap-2"
            aria-label={t('features', 'slideLabel').replace(
              '{current}',
              formatNumber(activeIndex + 1, locale),
            )}
          >
            {orderedAudiences.map((item, index) => (
              <button
                key={item.variant}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={t('features', 'showSectionLabel').replace('{name}', tabLabels[index])}
                aria-current={activeIndex === index ? 'true' : undefined}
                className={`grid h-6 shrink-0 place-items-center rounded-full ${
                  activeIndex === index ? 'w-8' : 'w-6'
                }`}
              >
                <span
                  className={`block h-2 rounded-full ${
                    activeIndex === index
                      ? 'w-8 bg-purple-700'
                      : 'w-2 bg-purple-200'
                  }`}
                />
              </button>
            ))}
          </div>


        </div>
      </article>
    </div>
  );
}

export function FeaturesSection() {
  const { t, direction, locale } = useLocale();


  useEffect(() => {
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
      const centerX = deckRect.left + deckRect.width / 2;
      const centerY = deckRect.top + deckRect.height / 2;

      const cardAnimations: Animation[] = [];

      cards.forEach((card, index) => {
        const rect = card.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;

        const offsetX = centerX - (rect.left + rect.width / 2);
        const offsetY = centerY - (rect.top + rect.height / 2);
        const fanAngle = (index - (cards.length - 1) / 2) * 5;
        const baseTransform = window.getComputedStyle(card).transform;
        const finalTransform =
          baseTransform === 'none' ? 'none' : baseTransform;

        card.style.zIndex = String(cards.length - index);
        card.style.willChange = 'transform';

        const animation = card.animate(
          [
            {
              transform: `translate3d(${offsetX}px, ${offsetY}px, 0) rotateZ(${fanAngle}deg) scale(0.92) ${finalTransform === 'none' ? '' : finalTransform}`,
              opacity: 1,
              filter: 'blur(1px) drop-shadow(0 12px 20px rgba(5,0,25,0.22))',
            },
            {
              offset: 0.18,
              transform: `translate3d(${offsetX}px, ${offsetY}px, 0) rotateZ(${fanAngle}deg) scale(0.96) ${finalTransform === 'none' ? '' : finalTransform}`,
              opacity: 1,
              filter: 'blur(0.5px) drop-shadow(0 16px 24px rgba(5,0,25,0.24))',
            },
            {
              offset: 0.62,
              transform: `translate3d(${offsetX * 0.52}px, ${offsetY * 0.52}px, 0) rotateZ(${fanAngle * 0.55}deg) scale(0.9) ${finalTransform === 'none' ? '' : finalTransform}`,
              opacity: 1,
              filter: 'blur(1px) drop-shadow(0 18px 26px rgba(5,0,25,0.24))',
            },
            {
              offset: 0.84,
              transform: `translate3d(0, 0, 0) rotateZ(${fanAngle * 0.08}deg) scale(1.018) ${finalTransform === 'none' ? '' : finalTransform}`,
              opacity: 1,
              filter: 'blur(0) drop-shadow(0 18px 26px rgba(5,0,25,0.24))',
            },
            {
              offset: 1,
              transform: finalTransform,
              opacity: 1,
              filter: 'blur(0) drop-shadow(0 0 0 rgba(0,0,0,0))',
            },
          ],
          {
            duration: 1180,
            delay: 160 + index * 180,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'both',
          },
        );

        cardAnimations.push(animation);
        activeAnimations.push(animation);
      });

      Promise.all(
        cardAnimations.map((animation) =>
          animation.finished.catch(() => undefined),
        ),
      ).then(() => {
        if (!cardAnimations.every((animation) => activeAnimations.includes(animation))) {
          return;
        }

        cardAnimations.forEach((animation) => animation.cancel());
        activeAnimations = activeAnimations.filter(
          (animation) => animation !== lightSweep,
        );

        cards.forEach((card) => {
          card.style.removeProperty('z-index');
          card.style.removeProperty('will-change');
        });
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

  useEffect(() => {
    const journey = document.querySelector<HTMLElement>('.tk-features-journey');
    if (!journey) return;

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    );

    if (reducedMotion.matches) {
      journey.classList.add('is-visible');
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          journey.classList.add('is-visible');
        } else {
          journey.classList.remove('is-visible');
        }
      },
      { threshold: 0.25 },
    );

    observer.observe(journey);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const section = document.querySelector<HTMLElement>('#features');
    if (!section) return;

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    );

    if (reducedMotion.matches) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        section.classList.toggle('is-active', entry.isIntersecting);
      },
      { threshold: 0.05 },
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <section id="features" dir={direction} className="tk-features-section relative isolate overflow-visible bg-gradient-to-b from-white via-slate-50 to-white pt-16 pb-24 sm:pt-16 sm:pb-28">



        <div className="tk-features-orbit" aria-hidden="true">
          <div className="tk-features-orbit__halo" />
          <div className="tk-features-orbit__ring tk-features-orbit__ring--one" />
          <div className="tk-features-orbit__ring tk-features-orbit__ring--two" />
          <div className="tk-features-orbit__ring tk-features-orbit__ring--three" />
          <span className="tk-features-orbit__planet tk-features-orbit__planet--one" />
          <span className="tk-features-orbit__planet tk-features-orbit__planet--two" />
          <span className="tk-features-orbit__planet tk-features-orbit__planet--three" />
          <span className="tk-features-orbit__planet tk-features-orbit__planet--four" />
          <span className="tk-features-orbit__planet tk-features-orbit__planet--five" />
          <span className="tk-features-orbit__planet tk-features-orbit__planet--six" />
          <span className="tk-features-orbit__planet tk-features-orbit__planet--seven" />
          <span className="tk-features-orbit__star tk-features-orbit__star--one">✦</span>
          <span className="tk-features-orbit__star tk-features-orbit__star--two">✧</span>
          <span className="tk-features-orbit__star tk-features-orbit__star--three">✦</span>
          <span className="tk-features-orbit__star tk-features-orbit__star--four">✧</span>
          <span className="tk-features-orbit__star tk-features-orbit__star--five">✧</span>
          <span className="tk-features-orbit__star tk-features-orbit__star--six">✦</span>
          <span className="tk-features-orbit__star tk-features-orbit__star--seven">✧</span>
          <span className="tk-features-orbit__star tk-features-orbit__star--eight">✦</span>
          <span className="tk-features-orbit__star tk-features-orbit__star--nine">✧</span>
          <span className="tk-features-orbit__star tk-features-orbit__star--ten">✦</span>
        </div>

        <div className="container relative z-10 mx-auto px-4">
          <header className="relative mx-auto mb-20 max-w-5xl pb-12 text-center sm:pb-16">

            <div className="relative mx-auto max-w-4xl">
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-purple-200/80 bg-white/75 px-5 py-2.5 text-xs font-extrabold text-purple-700">
                <span className="inline-flex h-2 w-2 rounded-full bg-purple-600" />
                {t('features', 'badge')}
              </div>

              <h2 className="text-4xl font-black leading-[1.65] tracking-tight text-slate-900 sm:text-5xl md:text-6xl">
                {t('features', 'titleLead')}
                <span className="relative mx-2 inline-block bg-gradient-to-l from-fuchsia-600 via-purple-700 to-indigo-600 bg-clip-text text-transparent">
                  {t('features', 'titleHighlight')}
                </span>
              </h2>

              <p className="mx-auto mt-9 max-w-3xl text-base leading-9 text-slate-600 sm:text-lg sm:leading-10">
                {t('features', 'descriptionLead')}
                <span className="font-bold text-purple-700"> {t('features', 'descriptionHighlight')} </span>
                {t('features', 'descriptionTail')}
              </p>

              <div className="tk-features-journey mx-auto mt-10">
                <svg
                  aria-hidden="true"
                  className="tk-features-journey__svg absolute inset-0 h-full w-full"
                  viewBox="0 0 1000 180"
                  fill="none"
                  preserveAspectRatio="none"
                  style={{ transform: direction === 'rtl' ? 'scaleX(-1)' : undefined }}
                >
                  <defs>
                    <linearGradient id="tk-features-journey-gradient" x1="125" y1="90" x2="875" y2="90" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#7dd3fc" />
                      <stop offset="1" stopColor="#38bdf8" />
                    </linearGradient>
                  </defs>
                  <path
                    className="tk-features-journey__path"
                    d="M125 90 C190 18 310 18 375 90 C440 162 560 162 625 90 C690 18 810 18 875 90"
                    stroke="url(#tk-features-journey-gradient)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <path
                    className="tk-features-journey__runner"
                    d="M125 90 C190 18 310 18 375 90 C440 162 560 162 625 90 C690 18 810 18 875 90"
                    stroke="#83205e"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  {[
                    [125, 90],
                    [375, 90],
                    [625, 90],
                    [875, 90],
                  ].map(([x, y], index) => (
                    <g
                      key={x}
                      className="tk-features-journey__node"
                      style={{ transitionDelay: `${index * 220}ms` }}
                    >
                      <circle cx={x} cy={y} r="12" fill="#83205e" opacity="0.12" />
                      <circle cx={x} cy={y} r="5" fill="#39296a" opacity="0.2" />
                      <circle cx={x} cy={y} r="2.8" fill="#83205e" />
                    </g>
                  ))}
                </svg>

                {[
                  { title: t('features', 'step1'), icon: <CompassIcon className="h-4 w-4" />, color: 'border-violet-200 bg-violet-50 text-violet-700' },
                  { title: t('features', 'step2'), icon: <MapIcon className="h-4 w-4" />, color: 'border-fuchsia-200 bg-fuchsia-50 text-fuchsia-700' },
                  { title: t('features', 'step3'), icon: <TrendIcon className="h-4 w-4" />, color: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
                  { title: t('features', 'step4'), icon: <TargetIcon className="h-4 w-4" />, color: 'border-purple-200 bg-purple-50 text-purple-700' },
                ].map((step) => (
                  <div key={step.title} className="tk-features-journey__step">
                    <span className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-extrabold shadow-sm sm:text-sm ${step.color}`}>
                      <span aria-hidden="true">{step.icon}</span>
                      {step.title}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </header>

          <AudienceShowcase />


        </div>
      </section>

      <section
        id="future"
        className="tk-future-section relative isolate overflow-hidden bg-[#110b24] py-24 text-white sm:py-28"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_18%_22%,rgba(109,40,217,0.34),transparent_42%),radial-gradient(ellipse_at_82%_72%,rgba(192,38,211,0.28),transparent_44%),radial-gradient(ellipse_at_52%_48%,rgba(49,46,129,0.5),transparent_65%),linear-gradient(120deg,#090817_0%,#17102f_48%,#0b1024_100%)]" />
          <div className="absolute inset-0 opacity-40 bg-[radial-gradient(white_0.7px,transparent_0.7px)] [background-size:38px_38px]" />

          <style>{`
            @keyframes tk-galaxy-drift {
              0%, 100% {
                transform: translate3d(0, 0, 0) scale(0.8);
                opacity: 0.25;
              }
              25% {
                transform: translate3d(13px, -19px, 0) scale(1.15);
                opacity: 0.9;
              }
              55% {
                transform: translate3d(-11px, -34px, 0) scale(0.9);
                opacity: 0.55;
              }
              80% {
                transform: translate3d(18px, -12px, 0) scale(1.2);
                opacity: 1;
              }
            }
            .tk-galaxy-particle {
              position: absolute;
              display: block;
              border-radius: 9999px;
              animation: tk-galaxy-drift var(--particle-duration, 9s) ease-in-out var(--particle-delay, 0s) infinite;
              will-change: transform, opacity;
            }
            @media (prefers-reduced-motion: reduce) {
              .tk-galaxy-particle {
                animation: none;
                opacity: 0.65;
              }
            }
          `}</style>

          <span className="tk-galaxy-particle h-1 w-1 bg-fuchsia-300 shadow-[0_0_10px_3px_rgba(232,121,249,0.8)]" style={{ left: '8%', top: '22%', '--particle-duration': '8s', '--particle-delay': '-2s' } as React.CSSProperties} />
          <span className="tk-galaxy-particle h-1.5 w-1.5 bg-cyan-200 shadow-[0_0_12px_4px_rgba(103,232,249,0.8)]" style={{ left: '17%', top: '68%', '--particle-duration': '11s', '--particle-delay': '-6s' } as React.CSSProperties} />
          <span className="tk-galaxy-particle h-1 w-1 bg-violet-200 shadow-[0_0_11px_3px_rgba(196,181,253,0.9)]" style={{ left: '25%', top: '38%', '--particle-duration': '9s', '--particle-delay': '-4s' } as React.CSSProperties} />
          <span className="tk-galaxy-particle h-1 w-1 bg-amber-200 shadow-[0_0_10px_3px_rgba(253,230,138,0.8)]" style={{ left: '34%', top: '15%', '--particle-duration': '13s', '--particle-delay': '-8s' } as React.CSSProperties} />
          <span className="tk-galaxy-particle h-1.5 w-1.5 bg-pink-300 shadow-[0_0_13px_4px_rgba(249,168,212,0.8)]" style={{ left: '43%', top: '78%', '--particle-duration': '10s', '--particle-delay': '-3s' } as React.CSSProperties} />
          <span className="tk-galaxy-particle h-1 w-1 bg-sky-200 shadow-[0_0_10px_3px_rgba(125,211,252,0.9)]" style={{ left: '52%', top: '28%', '--particle-duration': '12s', '--particle-delay': '-7s' } as React.CSSProperties} />
          <span className="tk-galaxy-particle h-1 w-1 bg-fuchsia-200 shadow-[0_0_12px_4px_rgba(240,171,252,0.9)]" style={{ left: '61%', top: '59%', '--particle-duration': '9s', '--particle-delay': '-5s' } as React.CSSProperties} />
          <span className="tk-galaxy-particle h-1.5 w-1.5 bg-indigo-200 shadow-[0_0_13px_4px_rgba(165,180,252,0.9)]" style={{ left: '70%', top: '18%', '--particle-duration': '14s', '--particle-delay': '-9s' } as React.CSSProperties} />
          <span className="tk-galaxy-particle h-1 w-1 bg-cyan-200 shadow-[0_0_10px_3px_rgba(103,232,249,0.8)]" style={{ left: '79%', top: '81%', '--particle-duration': '10s', '--particle-delay': '-4s' } as React.CSSProperties} />
          <span className="tk-galaxy-particle h-1 w-1 bg-rose-200 shadow-[0_0_11px_3px_rgba(253,164,175,0.8)]" style={{ left: '91%', top: '36%', '--particle-duration': '12s', '--particle-delay': '-7s' } as React.CSSProperties} />
          <span className="tk-galaxy-particle h-1.5 w-1.5 bg-purple-200 shadow-[0_0_14px_4px_rgba(216,180,254,0.9)]" style={{ left: '13%', top: '89%', '--particle-duration': '15s', '--particle-delay': '-10s' } as React.CSSProperties} />
          <span className="tk-galaxy-particle h-1 w-1 bg-emerald-200 shadow-[0_0_10px_3px_rgba(110,231,183,0.8)]" style={{ left: '31%', top: '54%', '--particle-duration': '11s', '--particle-delay': '-5s' } as React.CSSProperties} />
          <span className="tk-galaxy-particle h-1 w-1 bg-yellow-100 shadow-[0_0_10px_3px_rgba(254,240,138,0.8)]" style={{ left: '48%', top: '9%', '--particle-duration': '13s', '--particle-delay': '-2s' } as React.CSSProperties} />
          <span className="tk-galaxy-particle h-1.5 w-1.5 bg-fuchsia-200 shadow-[0_0_14px_4px_rgba(232,121,249,0.9)]" style={{ left: '66%', top: '91%', '--particle-duration': '9s', '--particle-delay': '-6s' } as React.CSSProperties} />
          <span className="tk-galaxy-particle h-1 w-1 bg-blue-200 shadow-[0_0_11px_3px_rgba(147,197,253,0.9)]" style={{ left: '85%', top: '57%', '--particle-duration': '12s', '--particle-delay': '-8s' } as React.CSSProperties} />
          <span className="tk-galaxy-particle h-1 w-1 bg-orange-200 shadow-[0_0_10px_3px_rgba(253,186,116,0.8)]" style={{ left: '96%', top: '12%', '--particle-duration': '10s', '--particle-delay': '-3s' } as React.CSSProperties} />
        </div>

        <div className="container relative mx-auto px-4">
          <header className="mx-auto mb-14 max-w-3xl text-center sm:mb-16">
            <span className="inline-flex items-center gap-2 rounded-full border border-purple-200/20 bg-white/[0.08] px-5 py-2 text-xs font-bold text-purple-100 shadow-[0_0_28px_rgba(168,85,247,0.12)] backdrop-blur-xl">
              <span aria-hidden="true" className="text-fuchsia-300">✦</span>
              {t('features', 'futureBadge')}
            </span>

            <h2 className="mt-7 text-3xl font-black leading-relaxed sm:text-4xl lg:text-5xl">
              {t('features', 'futureTitleLead')}
              <span className="block bg-gradient-to-l from-fuchsia-300 via-purple-200 to-indigo-300 bg-clip-text text-transparent">
                {t('features', 'futureTitleHighlight')}
              </span>
            </h2>

            <p className="mt-6 text-sm leading-8 text-purple-100/80 sm:text-base sm:leading-9">
              {t('features', 'futureDescription')}
            </p>

            <p className="mt-4 text-xs leading-7 text-purple-200/65 sm:text-sm">
              {t('features', 'futureNotice')}
            </p>
          </header>

          <div className="tk-future-deck mx-auto grid w-full max-w-6xl grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
            {Array.from({ length: 10 }, (_, index) => index + 1).map((cardNumber, index) => {
              const title = t('features', `futureCard${cardNumber}Title`);
              const description = t('features', `futureCard${cardNumber}Description`);

              return (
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
                      {formatNumber(index + 1, locale)}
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
              );
            })}
          </div>
        </div>
      </section>

      <section id="report-preview" className="bg-white py-20 sm:py-24">
        <div className="container mx-auto px-4">
          <div className="overflow-hidden rounded-[2rem] border border-purple-100 bg-gradient-to-l from-purple-50 via-white to-fuchsia-50 p-8 shadow-sm sm:p-12">
            <div className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
              <div>
                <span className="text-xs font-bold text-purple-700">{t('features', 'reportBadge')}</span>
                <h2 className="mt-3 text-2xl font-black leading-relaxed text-gray-900 sm:text-3xl">
                  {t('features', 'reportTitle')}
                </h2>
                <p className="mt-4 max-w-2xl text-sm leading-8 text-gray-600 sm:text-base">
                  {t('features', 'reportDescription')}
                </p>
              </div>
              <Link href="/sample-report" className="inline-flex items-center justify-center gap-2 rounded-full bg-purple-700 px-7 py-4 text-sm font-bold text-white">
                <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
                  <path d="M14 2v6h6M8 13h8M8 17h8" />
                </svg>
                <span>{t('features', 'reportButton')}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
