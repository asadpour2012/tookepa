'use client';

import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import type { Group } from 'three';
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

type AudienceVariant = 'education' | 'business' | 'career' | 'organization';

const scenePalettes: Record<AudienceVariant, {
  primary: string;
  secondary: string;
  background: string;
}> = {
  education: {
    primary: '#a855f7',
    secondary: '#38bdf8',
    background: 'rgba(168, 85, 247, 0.13)',
  },
  business: {
    primary: '#eab308',
    secondary: '#38bdf8',
    background: 'rgba(234, 179, 8, 0.12)',
  },
  career: {
    primary: '#14b8a6',
    secondary: '#60a5fa',
    background: 'rgba(20, 184, 166, 0.13)',
  },
  organization: {
    primary: '#8b5cf6',
    secondary: '#2dd4bf',
    background: 'rgba(139, 92, 246, 0.13)',
  },
};

function AudienceScene({
  variant,
  animate,
}: {
  variant: AudienceVariant;
  animate: boolean;
}) {
  const groupRef = useRef<Group>(null!);
  const orbitRef = useRef<Group>(null!);
  const palette = scenePalettes[variant];

  useFrame((state, delta) => {
    if (!animate || !groupRef.current || !orbitRef.current) return;

    groupRef.current.rotation.y += delta * 0.12;
    groupRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.2) * 0.08;
    orbitRef.current.rotation.z += delta * 0.16;
  });

  return (
    <group ref={groupRef}>
      <mesh>
        {variant === 'education' ? (
          <octahedronGeometry args={[1.05, 1]} />
        ) : variant === 'business' ? (
          <dodecahedronGeometry args={[1.05, 1]} />
        ) : variant === 'career' ? (
          <icosahedronGeometry args={[1.05, 1]} />
        ) : (
          <boxGeometry args={[1.45, 1.45, 1.45]} />
        )}
        <meshStandardMaterial
          color={palette.primary}
          metalness={0.55}
          roughness={0.25}
          wireframe
          transparent
          opacity={0.8}
        />
      </mesh>

      <mesh rotation={[Math.PI / 2.5, 0.2, 0]}>
        <torusGeometry args={[1.65, 0.012, 8, 100]} />
        <meshBasicMaterial color={palette.secondary} transparent opacity={0.7} />
      </mesh>

      <group ref={orbitRef}>
        <mesh position={[2.0, 0, 0]}>
          <sphereGeometry args={[0.13, 16, 16]} />
          <meshStandardMaterial
            color={palette.secondary}
            emissive={palette.secondary}
            emissiveIntensity={0.7}
          />
        </mesh>
        <mesh position={[-1.4, 1.0, 0.4]}>
          <sphereGeometry args={[0.09, 12, 12]} />
          <meshBasicMaterial color={palette.primary} />
        </mesh>
        <mesh position={[0.5, -1.7, -0.3]}>
          <sphereGeometry args={[0.11, 12, 12]} />
          <meshBasicMaterial color={palette.secondary} />
        </mesh>
      </group>

      {variant === 'education' && (
        <>
          <mesh position={[-2.0, 0.8, -0.5]} rotation={[0.4, 0.5, 0]}>
            <octahedronGeometry args={[0.28]} />
            <meshBasicMaterial color={palette.secondary} wireframe />
          </mesh>
          <mesh position={[1.3, -1.1, 0.4]}>
            <icosahedronGeometry args={[0.22, 0]} />
            <meshBasicMaterial color={palette.primary} wireframe />
          </mesh>
        </>
      )}

      {variant === 'business' && (
        <>
          <mesh position={[-1.8, 0.8, -0.4]}>
            <boxGeometry args={[0.42, 0.42, 0.42]} />
            <meshBasicMaterial color={palette.secondary} wireframe />
          </mesh>
          <mesh position={[1.5, -1.0, 0.3]}>
            <boxGeometry args={[0.3, 0.3, 0.3]} />
            <meshBasicMaterial color={palette.primary} wireframe />
          </mesh>
        </>
      )}

      {variant === 'career' && (
        <>
          <mesh position={[-1.8, 0.7, -0.4]} rotation={[0, 0, -0.4]}>
            <coneGeometry args={[0.25, 0.65, 5]} />
            <meshBasicMaterial color={palette.secondary} wireframe />
          </mesh>
          <mesh position={[1.5, -1.0, 0.3]}>
            <torusGeometry args={[0.28, 0.04, 8, 24]} />
            <meshBasicMaterial color={palette.primary} />
          </mesh>
        </>
      )}

      {variant === 'organization' && (
        <>
          <mesh position={[-1.8, 0.8, -0.4]}>
            <boxGeometry args={[0.38, 0.38, 0.38]} />
            <meshBasicMaterial color={palette.secondary} wireframe />
          </mesh>
          <mesh position={[1.5, -1.0, 0.3]}>
            <dodecahedronGeometry args={[0.25]} />
            <meshBasicMaterial color={palette.primary} wireframe />
          </mesh>
        </>
      )}
    </group>
  );
}

function FeatureBackdrop3D({ variant }: { variant: AudienceVariant }) {
  const [active, setActive] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const motionPreference = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    );

    setReducedMotion(motionPreference.matches);

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setActive(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px 0px', threshold: 0 }
    );

    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  const palette = scenePalettes[variant];

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none"
      style={{
        background: `radial-gradient(ellipse at 50% 45%, ${palette.background}, transparent 72%)`,
      }}
    >
      {active && (
        <Canvas
          camera={{ position: [0, 0, 7], fov: 45 }}
          dpr={1}
          gl={{
            alpha: true,
            antialias: false,
            powerPreference: 'low-power',
          }}
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
          }}
        >
          <ambientLight intensity={0.8} />
          <pointLight position={[3, 3, 4]} intensity={1.5} color={palette.primary} />
          <pointLight position={[-3, -2, 3]} intensity={1} color={palette.secondary} />
          <AudienceScene
            variant={variant}
            animate={!reducedMotion}
          />
        </Canvas>
      )}
    </div>
  );
}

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
          {audiences.map((audience, idx) => {
            const variant: AudienceVariant[] = [
              'education',
              'business',
              'career',
              'organization',
            ];

            return (
              <div
                key={idx}
                data-feature-row
                className="relative isolate"
              >
                <FeatureBackdrop3D variant={variant[idx]} />

                <div className="relative z-10">
                  <div className="flex items-center justify-center gap-3 mb-8">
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
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}