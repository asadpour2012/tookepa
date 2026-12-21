'use client';

import { useEffect, useRef, useState } from 'react';
import type { ComponentType } from 'react';
import Link from 'next/link';
import { StarDetailPanel } from '@/components/ui/StarDetailPanel';
import { CONSTELLATION_NODES } from '@/lib/constellation-data';

import { useLocale } from '@/i18n/LocaleProvider';

const HERO_GALAXY_WIDTH = 1440;
const HERO_GALAXY_HEIGHT = 900;
const HERO_CAMERA_DISTANCE = Math.hypot(18, 40);
const HERO_CAMERA_TANGENT = Math.tan((55 * Math.PI) / 360);
const HERO_CAMERA_FOCAL = HERO_GALAXY_HEIGHT / 2 / HERO_CAMERA_TANGENT;
const HERO_CAMERA_UP_Y = 40 / HERO_CAMERA_DISTANCE;
const HERO_CAMERA_UP_Z = -18 / HERO_CAMERA_DISTANCE;

function projectHeroGalaxyPoint(x: number, y: number, z: number) {
  const depth =
    HERO_CAMERA_DISTANCE -
    (18 / HERO_CAMERA_DISTANCE) * y -
    (40 / HERO_CAMERA_DISTANCE) * z;
  const cameraY = HERO_CAMERA_UP_Y * y + HERO_CAMERA_UP_Z * z;
  const pixelsPerWorldUnit = HERO_CAMERA_FOCAL / depth;

  return {
    x:
      HERO_GALAXY_WIDTH / 2 +
      (x * pixelsPerWorldUnit) / (HERO_GALAXY_WIDTH / HERO_GALAXY_HEIGHT),
    y: HERO_GALAXY_HEIGHT / 2 - cameraY * pixelsPerWorldUnit,
    pixelsPerWorldUnit,
  };
}

function createHeroGalaxyParticles(count: number) {
  let seed = 0x6d2b79f5;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  return Array.from({ length: count }, () => {
    const radius = 15 + random() * 30;
    const theta = random() * Math.PI * 2;
    const phi = Math.acos(2 * random() - 1);

    return {
      x: radius * Math.sin(phi) * Math.cos(theta),
      y: radius * Math.sin(phi) * Math.sin(theta),
      z: radius * Math.cos(phi),
    };
  });
}

const HERO_GALAXY_PARTICLES = createHeroGalaxyParticles(800);

const HERO_GALAXY_ORBITS = [
  { radius: 5, color: '#FFD700', opacity: 0.15 },
  { radius: 12, color: '#FFA500', opacity: 0.1 },
  { radius: 20, color: '#FF6B00', opacity: 0.08 },
];

function createHeroOrbitPath(radius: number) {
  const segments = 128;
  const outer: string[] = [];
  const inner: string[] = [];

  for (let index = 0; index < segments; index += 1) {
    const angle = (index / segments) * Math.PI * 2;
    const outerPoint = projectHeroGalaxyPoint(
      Math.cos(angle) * (radius + 0.05),
      0,
      Math.sin(angle) * (radius + 0.05),
    );
    const innerPoint = projectHeroGalaxyPoint(
      Math.cos(angle) * (radius - 0.05),
      0,
      Math.sin(angle) * (radius - 0.05),
    );

    outer.push(`${index === 0 ? 'M' : 'L'}${outerPoint.x.toFixed(2)} ${outerPoint.y.toFixed(2)}`);
    inner.unshift(`L${innerPoint.x.toFixed(2)} ${innerPoint.y.toFixed(2)}`);
  }

  return `${outer.join(' ')} ${inner.join(' ')} Z`;
}

function StaticHeroGalaxyFallback() {
  const projectedSun = projectHeroGalaxyPoint(0, 0, 0);

  return (
    <svg
      className="absolute inset-0 h-full w-full"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <radialGradient
          id="hero-fallback-sprite-alpha"
          cx="50%"
          cy="50%"
          r="50%"
        >
          <stop offset="0" stopColor="white" stopOpacity="1" />
          <stop offset="0.15" stopColor="white" stopOpacity="0.9" />
          <stop offset="0.4" stopColor="white" stopOpacity="0.4" />
          <stop offset="0.7" stopColor="white" stopOpacity="0.1" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask
          id="hero-fallback-sprite-mask"
          maskUnits="objectBoundingBox"
          maskContentUnits="objectBoundingBox"
        >
          <rect
            width="1"
            height="1"
            fill="url(#hero-fallback-sprite-alpha)"
          />
        </mask>
      </defs>

      {/* The same projected RingGeometry bands used by HeroGalaxyScene. */}
      <g>
        {HERO_GALAXY_ORBITS.map((orbit) => (
          <path
            key={orbit.radius}
            d={createHeroOrbitPath(orbit.radius)}
            fill={orbit.color}
            fillOpacity={orbit.opacity}
          />
        ))}
      </g>

      {/* Two radial sprites matching the real sun's 8 / 3 world-unit scales. */}
      <g style={{ mixBlendMode: 'screen' }}>
        <circle
          cx={projectedSun.x}
          cy={projectedSun.y}
          r={projectedSun.pixelsPerWorldUnit * 8 / 2}
          fill="#FFD700"
          opacity="0.6"
          mask="url(#hero-fallback-sprite-mask)"
        />
        <circle
          cx={projectedSun.x}
          cy={projectedSun.y}
          r={projectedSun.pixelsPerWorldUnit * 3 / 2}
          fill="#FFD700"
          mask="url(#hero-fallback-sprite-mask)"
        />
      </g>

      {/* Job stars use the exact source nodes, colors, sizes and initial positions. */}
      <g style={{ mixBlendMode: 'screen' }}>
        {CONSTELLATION_NODES.map((node, index) => {
          const angle = node.orbitAngle;
          const projected = projectHeroGalaxyPoint(
            Math.cos(angle) * node.orbitRadius,
            0,
            Math.sin(angle) * node.orbitRadius,
          );
          const initialPulse = 1 + Math.sin(index * 0.3) * 0.2;

          return (
            <circle
              key={node.id}
              cx={projected.x}
              cy={projected.y}
              r={
                (node.size *
                  3 *
                  initialPulse *
                  projected.pixelsPerWorldUnit) /
                2
              }
              fill={node.color}
              mask="url(#hero-fallback-sprite-mask)"
            />
          );
        })}
      </g>

      {/* The same deterministic particle positions are used by HeroGalaxyScene. */}
      <g>
        {HERO_GALAXY_PARTICLES.map((particle, index) => {
          const projected = projectHeroGalaxyPoint(
            particle.x,
            particle.y,
            particle.z,
          );

          return (
            <circle
              key={index}
              cx={projected.x}
              cy={projected.y}
              r={Math.max(
                0.35,
                (0.15 * projected.pixelsPerWorldUnit) / 2,
              )}
              fill="#FFFFFF"
              opacity="0.75"
              mask="url(#hero-fallback-sprite-mask)"
            />
          );
        })}
      </g>
    </svg>
  );
}


function HeroTypewriter({
  phrases,
  enabled,
  reducedMotion,
  direction,
}: {
  phrases: string[];
  enabled: boolean;
  reducedMotion: boolean;
  direction: 'rtl' | 'ltr';
}) {
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!enabled) return;

    const phrase = phrases[phraseIndex];

    if (reducedMotion) {
      setCharIndex(phrase.length);
      setIsDeleting(false);
      return;
    }

    let delay = 85;

    if (!isDeleting && charIndex === phrase.length) {
      delay = 1700;
    } else if (isDeleting) {
      delay = charIndex === 0 ? 350 : 38;
    }

    const timer = window.setTimeout(() => {
      if (!isDeleting && charIndex < phrase.length) {
        setCharIndex((current) => current + 1);
      } else if (!isDeleting && charIndex === phrase.length) {
        setIsDeleting(true);
      } else if (isDeleting && charIndex > 0) {
        setCharIndex((current) => current - 1);
      } else {
        setPhraseIndex((current) => (current + 1) % phrases.length);
        setIsDeleting(false);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [phraseIndex, charIndex, isDeleting, reducedMotion, enabled, phrases]);

  return (
    <span
      className="block min-h-[1.5em] bg-gradient-to-l from-[#b9a9df] via-[#f2efff] to-[#9b8bc8] bg-clip-text text-transparent [filter:drop-shadow(0_0_2px_rgba(226,218,255,0.42))_drop-shadow(0_0_9px_rgba(91,72,151,0.58))_drop-shadow(0_0_20px_rgba(57,41,106,0.38))]"
      dir={direction}
    >
      <span>
        {enabled ? phrases[phraseIndex].slice(0, charIndex) : phrases[0]}
      </span>
      <span
        className="ms-1 inline-block h-[0.9em] translate-y-1 border-s-2 border-[#e8e1ff] shadow-[0_0_4px_1px_rgba(226,218,255,0.55),0_0_12px_3px_rgba(91,72,151,0.65)] align-baseline"
        aria-hidden="true"
      />
    </span>
  );
}

export function HeroSection() {
  const { t, direction } = useLocale();
  const heroPhrases = Array.from({ length: 10 }, (_, index) =>
    t('hero', `phrase${index + 1}`),
  );

  const heroRef = useRef<HTMLElement | null>(null);
  const [shouldLoadHeroVisual, setShouldLoadHeroVisual] = useState(false);
  const [shouldAnimateTypewriter, setShouldAnimateTypewriter] = useState(false);
  const [shouldLoadScene, setShouldLoadScene] = useState(false);
  const [SceneComponent, setSceneComponent] = useState<
    ComponentType<{ onReady?: () => void }> | null
  >(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let observer: IntersectionObserver | null = null;

    const loadHeroVisuals = () => {
      setShouldLoadHeroVisual(true);

      observer?.disconnect();
      observer = null;
    };

    const updateMotionPreference = () => {
      setReducedMotion(mediaQuery.matches);
    };

    updateMotionPreference();

    if (!shouldLoadHeroVisual) {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) loadHeroVisuals();
        },
        { rootMargin: '120px 0px', threshold: 0.01 },
      );

      observer.observe(hero);
    }

    mediaQuery.addEventListener('change', updateMotionPreference);

    return () => {
      observer?.disconnect();
      mediaQuery.removeEventListener('change', updateMotionPreference);
    };
  }, [shouldLoadHeroVisual]);


  const handleScrollToNextSection = () => {
    const nextSection = heroRef.current?.nextElementSibling;

    if (!(nextSection instanceof HTMLElement)) return;

    const targetTop =
      nextSection.getBoundingClientRect().top + window.scrollY;

    window.scrollTo({
      top: targetTop,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };



  useEffect(() => {
    if (!shouldLoadHeroVisual || reducedMotion) return;

    const timer = window.setTimeout(() => {
      setShouldAnimateTypewriter(true);
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [shouldLoadHeroVisual, reducedMotion]);

  useEffect(() => {
    if (!shouldLoadHeroVisual || reducedMotion) return;

    const timer = window.setTimeout(() => {
      setShouldLoadScene(true);
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [shouldLoadHeroVisual, reducedMotion]);

  useEffect(() => {
    if (!shouldLoadScene || SceneComponent) return;

    let cancelled = false;

    import('@/components/three/HeroGalaxyScene')
      .then((module) => {
        if (!cancelled) {
          setSceneComponent(() => module.HeroGalaxyScene);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setShouldLoadScene(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [shouldLoadScene, SceneComponent]);

  return (
    <section
      ref={heroRef}
      dir={direction}
      className="relative isolate flex min-h-[100svh] w-full items-center overflow-hidden bg-[radial-gradient(circle_farthest-corner_at_100%_100%,#82215d_0%,#5c2460_60%,#392969_100%)] pt-20 text-white"
    >


      <div
        className={`pointer-events-none absolute inset-0 z-0 overflow-hidden transition-opacity duration-1000 ease-out ${
          sceneReady ? 'opacity-0' : 'opacity-100'
        }`}
        aria-hidden="true"
      >
        <svg
          className="h-full w-full"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <radialGradient id="hero-fallback-background" gradientUnits="userSpaceOnUse" cx="1440" cy="900" r="1800">
              <stop offset="0" stopColor="#82215d" />
              <stop offset="0.6" stopColor="#5c2460" />
              <stop offset="1" stopColor="#392969" />
            </radialGradient>
            {/* Same radial alpha profile as createRadialTexture() in HeroGalaxyScene. */}
            <radialGradient id="hero-fallback-sprite">
              <stop offset="0" stopColor="#FFD700" stopOpacity="1" />
              <stop offset="0.15" stopColor="#FFD700" stopOpacity="0.9" />
              <stop offset="0.4" stopColor="#FFD700" stopOpacity="0.4" />
              <stop offset="0.7" stopColor="#FFD700" stopOpacity="0.1" />
              <stop offset="1" stopColor="#FFD700" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="1440" height="900" fill="url(#hero-fallback-background)" />
          {/* Perspective projection of the real XZ-plane RingGeometry orbits. */}
          <g
            fill="none"
            strokeWidth="1.5"
            strokeLinecap="round"
          >
            <path
              d="M1114.2 450 L1128.9 466.5 L1140.7 484.3 L1149 503.4 L1153.1 523.6 L1152.4 544.8 L1146.2 566.9 L1133.8 589.4 L1114.8 612 L1088.5 634.3 L1054.7 655.6 L1013.4 675.2 L964.9 692.6 L910 707.1 L849.8 717.9 L785.9 724.6 L720 726.9 L654.1 724.6 L590.2 717.9 L530 707.1 L475.1 692.6 L426.6 675.2 L385.3 655.6 L351.5 634.3 L325.2 612 L306.2 589.4 L293.8 566.9 L287.6 544.8 L286.9 523.6 L291 503.4 L299.3 484.3 L311.1 466.5 L325.8 450 L343.1 434.8 L362.4 420.8 L383.4 408.1 L405.8 396.6 L429.4 386.2 L453.8 377 L478.9 368.8 L504.6 361.6 L530.8 355.4 L557.3 350.1 L584.1 345.6 L611 342 L638.2 339.3 L665.4 337.3 L692.7 336.1 L720 335.8 L747.3 336.1 L774.6 337.3 L801.8 339.3 L829 342 L855.9 345.6 L882.7 350.1 L909.2 355.4 L935.4 361.6 L961.1 368.8 L986.2 377 L1010.6 386.2 L1034.2 396.6 L1056.6 408.1 L1077.6 420.8 L1096.9 434.8 Z"
              stroke="#FF6B00"
              strokeOpacity="0.08"
            />
            <path
              d="M956.5 450 L961.3 459.8 L963.8 469.9 L964 480.4 L961.6 491.1 L956.4 501.8 L948.3 512.6 L937.2 523.1 L923 533.3 L905.9 542.9 L885.8 551.8 L862.9 559.7 L837.6 566.5 L810.2 572 L781.1 576 L750.8 578.5 L720 579.3 L689.2 578.5 L658.9 576 L629.8 572 L602.4 566.5 L577.1 559.7 L554.2 551.8 L534.1 542.9 L517 533.3 L502.8 523.1 L491.7 512.6 L483.6 501.8 L478.4 491.1 L476 480.4 L476.2 469.9 L478.7 459.8 L483.5 450 L490.3 440.7 L498.8 431.9 L509 423.7 L520.6 416.1 L533.4 409.1 L547.3 402.6 L562.2 396.8 L577.9 391.7 L594.2 387.1 L611.2 383.2 L628.6 379.8 L646.5 377.1 L664.6 375 L682.9 373.5 L701.4 372.6 L720 372.3 L738.6 372.6 L757.1 373.5 L775.4 375 L793.5 377.1 L811.4 379.8 L828.8 383.2 L845.8 387.1 L862.1 391.7 L877.8 396.8 L892.7 402.6 L906.6 409.1 L919.4 416.1 L931 423.7 L941.2 431.9 L949.7 440.7 Z"
              stroke="#FFA500"
              strokeOpacity="0.10"
            />
            <path
              d="M818.5 450 L819.1 454 L818.6 458.1 L817.2 462.1 L814.8 466.1 L811.4 470 L807 473.8 L801.5 477.5 L795.2 480.9 L788 484 L779.9 486.8 L771.1 489.3 L761.7 491.3 L751.8 493 L741.4 494.2 L730.8 494.9 L720 495.1 L709.2 494.9 L698.6 494.2 L688.2 493 L678.3 491.3 L668.9 489.3 L660.1 486.8 L652 484 L644.8 480.9 L638.5 477.5 L633 473.8 L628.6 470 L625.2 466.1 L622.8 462.1 L621.4 458.1 L620.9 454 L621.5 450 L622.9 446.1 L625.3 442.3 L628.5 438.6 L632.4 435.1 L637.2 431.8 L642.5 428.8 L648.5 425.9 L655.1 423.4 L662.1 421.1 L669.6 419.1 L677.5 417.3 L685.6 415.9 L694 414.8 L702.6 414 L711.2 413.5 L720 413.4 L728.8 413.5 L737.4 414 L746 414.8 L754.4 415.9 L762.5 417.3 L770.4 419.1 L777.9 421.1 L784.9 423.4 L791.5 425.9 L797.5 428.8 L802.8 431.8 L807.6 435.1 L811.5 438.6 L814.7 442.3 L817.1 446.1 Z"
              stroke="#FFD700"
              strokeOpacity="0.15"
            />
          </g>

          {/* The real scene uses two additive gold sprites: size 8 / opacity 0.6 and size 3 / opacity 1. */}
          <g style={{ mixBlendMode: 'screen' }}>
            <circle
              cx="720"
              cy="450"
              r="79"
              fill="url(#hero-fallback-sprite)"
              opacity="0.6"
            />
            <circle
              cx="720"
              cy="450"
              r="29.5"
              fill="url(#hero-fallback-sprite)"
              opacity="1"
            />
          </g>

          <g fill="#FFFFFF">
            <circle cx="180" cy="120" r="1.5" opacity="0.55" />
            <circle cx="320" cy="730" r="1.4" opacity="0.5" />
            <circle cx="470" cy="190" r="1.8" opacity="0.7" />
            <circle cx="560" cy="780" r="1.3" opacity="0.6" />
            <circle cx="900" cy="120" r="1.5" opacity="0.6" />
            <circle cx="1080" cy="760" r="1.7" opacity="0.6" />
            <circle cx="1260" cy="170" r="1.4" opacity="0.65" />
            <circle cx="1370" cy="680" r="1.5" opacity="0.5" />
            <circle cx="250" cy="450" r="1.3" opacity="0.55" />
            <circle cx="1190" cy="440" r="1.4" opacity="0.6" />
            <circle cx="820" cy="820" r="1.3" opacity="0.55" />
            <circle cx="650" cy="80" r="1.2" opacity="0.5" />
            <circle cx="1030" cy="250" r="1.2" opacity="0.55" />
            <circle cx="390" cy="340" r="1.3" opacity="0.5" />
          </g>

          <g fill="#FFFFFF" opacity="0.7">
            <circle cx="430" cy="450" r="2.2" />
            <circle cx="490" cy="390" r="1.8" />
            <circle cx="530" cy="510" r="1.6" />
            <circle cx="570" cy="350" r="2" />
            <circle cx="610" cy="550" r="1.7" />
            <circle cx="650" cy="300" r="1.5" />
            <circle cx="790" cy="310" r="1.7" />
            <circle cx="840" cy="530" r="1.9" />
            <circle cx="900" cy="380" r="1.6" />
            <circle cx="960" cy="490" r="1.8" />
            <circle cx="1010" cy="350" r="1.5" />
            <circle cx="1070" cy="550" r="1.7" />
            <circle cx="1120" cy="400" r="1.6" />
            <circle cx="1160" cy="500" r="1.4" />
          </g>

          <g display="none">
            <circle cx="650" cy="450" r="3.2" fill="#FF5C5C" />
            <circle cx="675" cy="380" r="2.8" fill="#55C7FF" />
            <circle cx="690" cy="520" r="2.5" fill="#C58BFF" />
            <circle cx="720" cy="368" r="3.1" fill="#FFB84D" />
            <circle cx="750" cy="530" r="2.7" fill="#70E1B5" />
            <circle cx="785" cy="430" r="3.2" fill="#FF7BC8" />
            <circle cx="790" cy="465" r="2.4" fill="#70A5FF" />
            <circle cx="590" cy="420" r="2.5" fill="#B69CFF" />
            <circle cx="610" cy="500" r="2.8" fill="#FFB84D" />
            <circle cx="630" cy="350" r="2.4" fill="#65D6D0" />
            <circle cx="810" cy="350" r="2.6" fill="#FF7BC8" />
            <circle cx="830" cy="500" r="2.8" fill="#A8E66B" />
            <circle cx="550" cy="450" r="2.4" fill="#70A5FF" />
            <circle cx="570" cy="560" r="2.6" fill="#FF8A65" />
            <circle cx="880" cy="420" r="2.5" fill="#B69CFF" />
            <circle cx="900" cy="550" r="2.8" fill="#65D6D0" />
            <circle cx="490" cy="510" r="2.4" fill="#FF7BC8" />
            <circle cx="520" cy="320" r="2.5" fill="#A8E66B" />
            <circle cx="950" cy="330" r="2.6" fill="#FFB84D" />
            <circle cx="970" cy="590" r="2.4" fill="#70A5FF" />
            <circle cx="430" cy="390" r="2.5" fill="#65D6D0" />
            <circle cx="1010" cy="470" r="2.8" fill="#FF8A65" />
            <circle cx="680" cy="600" r="2.5" fill="#B69CFF" />
            <circle cx="760" cy="290" r="2.6" fill="#FF7BC8" />
            <circle cx="850" cy="610" r="2.4" fill="#A8E66B" />
            <circle cx="1080" cy="450" r="2.5" fill="#65D6D0" />
            <circle cx="1120" cy="340" r="2.6" fill="#FFB84D" />
            <circle cx="1150" cy="560" r="2.5" fill="#70A5FF" />
            <circle cx="360" cy="450" r="2.4" fill="#FF7BC8" />
            <circle cx="390" cy="600" r="2.6" fill="#B69CFF" />
            <circle cx="1040" cy="260" r="2.4" fill="#A8E66B" />
            <circle cx="1000" cy="650" r="2.5" fill="#FF8A65" />
            <circle cx="740" cy="170" r="2.4" fill="#65D6D0" />
            <circle cx="830" cy="200" r="2.5" fill="#FFB84D" />
            <circle cx="600" cy="680" r="2.4" fill="#70A5FF" />
            <circle cx="930" cy="700" r="2.5" fill="#FF7BC8" />
          </g>

          {/* P510: Static projection of the real HeroGalaxyScene nodes. */}
          <g>
            {[
              [973.4,452.4,5.95,0],
              [968.7,457.0,6.02,137],
              [1067.2,478.5,6.35,274],
              [965.9,481.9,4.00,51],
              [1048.8,500.0,6.67,188],
              [880.6,485.7,6.45,325],
              [854.1,485.3,6.45,102],
              [907.4,508.8,6.81,239],
              [1156.0,613.9,5.25,16],
              [1134.7,635.8,5.46,153],
              [1208.5,704.5,6.11,290],
              [843.0,522.1,2.63,67],
              [783.6,503.1,2.52,204],
              [828.3,553.1,4.67,341],
              [787.9,541.0,2.74,118],
              [834.5,668.3,3.46,255],
              [841.7,728.2,6.34,32],
              [724.2,660.6,9.11,169],
              [714.6,665.9,5.75,306],
              [536.5,918.7,4.89,83],
              [626.3,608.2,8.32,220],
              [468.1,802.6,11.27,357],
              [595.1,555.3,7.51,134],
              [582.2,548.6,4.63,271],
              [268.2,705.0,9.79,48],
              [593.0,519.9,6.97,185],
              [494.1,539.1,4.54,322],
              [410.6,554.6,4.69,99],
              [140.1,624.9,5.36,236],
              [352.6,538.9,4.54,13],
              [393.8,515.1,4.31,150],
              [529.0,477.3,3.95,287],
              [317.4,488.7,6.50,64],
              [307.2,481.4,3.99,201],
              [176.3,468.4,3.87,338],
              [484.0,446.4,5.86,115],
              [418.1,434.4,5.67,252],
              [458.1,427.9,5.58,29],
              [552.9,433.9,3.54,166],
              [383.7,402.8,3.25,303],
              [519.4,409.2,1.98,80],
              [564.3,416.0,3.37,217],
              [460.5,367.0,2.91,354],
              [569.7,395.3,3.18,131],
              [573.3,390.3,3.13,268],
              [555.3,361.9,1.71,45],
              [522.7,323.1,1.49,182],
              [563.0,342.3,2.67,319],
              [653.6,380.5,3.03,96],
              [632.8,330.8,2.56,233],
              [657.4,308.5,3.76,10],
              [700.1,364.0,4.60,147],
              [721.7,306.9,2.34,284],
              [721.0,348.0,4.36,61],
              [765.4,320.5,2.47,198],
              [782.9,334.6,2.60,335],
              [804.5,328.7,2.54,112],
              [842.9,323.4,2.49,249],
              [847.9,346.8,2.71,26],
              [871.9,354.9,2.79,163],
              [942.2,337.0,2.62,300],
              [945.4,353.6,1.67,77],
              [1002.0,355.0,2.79,214],
              [942.3,388.9,3.11,351],
              [871.9,415.5,3.37,128],
              [1042.5,390.7,1.88,265],
              [1066.2,395.5,1.91,42],
              [949.2,426.2,2.08,179],
              [888.2,439.3,5.75,316],
              [920.0,444.0,5.82,93],
              [822.7,449.7,5.91,230],
              [877.4,457.6,6.03,7],
              [862.4,459.4,6.05,144],
              [953.5,472.7,6.26,281],
              [977.6,490.9,6.53,58],
              [857.5,476.9,6.32,195],
              [1181.7,444.0,5.82,230],
              [1090.5,459.8,6.06,7],
              [1206.2,485.0,6.44,144],
              [1149.7,503.5,6.73,281],
              [1257.8,530.8,4.46,58],
              [1313.6,553.8,4.68,195],
              [1211.6,577.5,4.91,332],
              [1164.4,580.1,4.93,109],
              [1091.4,582.8,7.93,246],
              [1197.3,643.4,5.53,23],
              [929.7,561.0,4.75,160],
              [842.6,523.7,4.40,297],
              [1050.1,733.8,6.39,74],
              [978.6,720.0,10.02,211],
              [840.6,620.3,3.19,348],
              [829.9,628.7,5.39,125],
              [738.5,495.4,4.13,262],
              [722.6,706.1,6.13,39],
              [662.5,729.5,6.35,176],
              [688.7,543.6,4.58,313],
              [627.2,619.7,8.49,90],
              [398.8,808.3,4.26,227],
              [391.2,783.1,4.12,4],
              [284.3,784.6,6.87,141],
              [313.0,687.1,5.95,278],
              [183.7,718.5,3.75,55],
              [408.8,577.2,4.90,192],
              [357.3,585.0,2.99,329],
              [264.7,579.6,4.93,106],
              [200.6,575.4,7.82,243],
              [252.2,532.6,7.17,20],
              [343.1,504.3,4.21,157],
              [345.5,488.2,4.06,294],
              [354.5,475.8,3.94,71],
              [320.0,468.6,3.87,208],
              [244.7,445.7,2.19,345],
              [347.5,442.9,2.18,122],
              [325.9,422.4,3.43,259],
              [275.3,391.4,1.88,36],
              [558.8,427.0,5.56,173],
              [379.5,384.7,3.07,310],
              [437.4,374.0,2.97,87],
              [397.0,358.2,1.69,224],
              [444.8,348.5,1.64,1],
              [475.4,348.0,2.73,138],
              [507.0,347.0,2.72,275],
              [527.3,338.0,2.63,52],
              [541.4,327.1,4.04,189],
              [572.3,322.7,2.49,326],
              [601.1,315.4,2.42,103],
              [645.1,314.5,2.41,240],
              [676.0,321.0,2.47,17],
              [709.0,323.7,2.50,154],
              [724.4,387.2,3.10,291],
              [744.9,348.0,2.73,68],
              [809.9,314.0,1.44,205],
              [808.0,340.7,1.59,342],
              [818.8,356.3,2.80,119],
              [905.8,320.4,2.46,256],
              [871.8,346.3,4.34,33],
              [935.4,348.9,4.38,170],
              [894.9,368.0,4.67,307],
              [918.6,373.7,2.97,84],
              [958.9,377.4,4.81,221],
              [1043.0,370.0,2.94,358],
              [1027.1,393.1,3.15,135],
              [1069.2,402.4,3.24,272],
              [1128.3,398.8,3.21,49],
              [1062.7,426.2,3.47,186],
              [1220.6,434.7,5.68,323],
              [1227.4,445.0,3.65,100],
              [1222.2,471.2,6.23,237],
              [1205.9,484.7,4.03,14],
              [1105.5,488.5,4.06,151],
              [960.6,488.9,4.06,288],
              [1202.7,452.9,5.96,100],
              [1082.3,456.1,6.00,237],
              [1126.1,476.7,6.32,14],
              [1229.4,511.9,4.28,151],
              [1224.2,523.2,7.02,288],
              [1156.3,544.2,7.34,65],
              [987.8,521.0,4.37,202],
              [1135.3,574.2,7.80,339],
              [1153.0,605.5,5.17,116],
              [1165.8,639.8,5.50,253],
              [1286.4,741.9,6.47,30],
              [1078.5,653.2,5.63,167],
              [1220.0,880.2,12.45,304],
              [856.4,586.9,7.99,81],
              [809.7,554.6,4.69,218],
              [875.5,701.5,9.74,355],
              [885.8,957.1,8.51,132],
              [772.1,738.3,6.43,269],
              [662.8,882.2,7.80,46],
              [592.6,776.2,6.79,183],
              [663.5,569.8,2.90,320],
              [604.6,580.7,4.94,97],
              [616.9,537.1,2.71,234],
              [614.1,538.2,2.72,11],
              [441.1,636.5,5.47,148],
              [287.1,686.2,5.94,285],
              [73.0,718.9,3.75,62],
              [462.7,544.6,2.76,199],
              [319.3,560.1,7.59,336],
              [229.3,565.8,4.80,113],
              [475.8,493.1,4.10,250],
              [202.2,521.9,4.38,27],
              [250.6,509.4,4.26,164],
              [284.3,485.9,4.04,301],
              [225.6,478.3,3.96,78],
              [624.7,449.3,5.90,215],
              [448.1,439.2,3.59,352],
              [253.5,416.8,3.38,129],
              [267.0,399.0,3.21,266],
              [336.5,397.0,3.19,43],
              [599.2,426.6,3.47,180],
              [379.4,360.2,2.84,317],
              [481.4,374.6,2.98,94],
              [471.4,369.1,2.93,231],
              [578.6,385.7,3.08,8],
              [483.3,337.1,2.62,145],
              [540.3,339.2,2.64,282],
              [585.7,334.6,2.60,59],
              [622.2,344.8,2.70,196],
              [639.8,339.0,2.64,333],
              [630.5,313.1,3.83,110],
              [660.2,311.5,3.81,247],
              [697.8,329.6,2.55,24],
              [719.6,363.1,4.59,161],
              [750.3,377.0,3.00,298],
              [807.8,314.1,2.40,75],
              [778.4,369.0,2.93,212],
              [852.7,327.1,2.53,349],
              [859.5,338.5,1.58,126],
              [878.3,350.7,1.65,263],
              [896.8,359.6,2.84,40],
              [863.2,391.8,3.14,177],
              [960.0,368.3,2.92,314],
              [1008.1,355.4,2.80,91],
              [1047.8,365.9,2.90,228]
            ].map(([cx, cy, radius, hue], index) => (
              <circle
                key={index}
                cx={cx}
                cy={cy}
                r={radius}
                fill={`hsl(${hue}, 80%, 65%)`}
              />
            ))}
          </g>
        </svg>
      </div>

      {shouldLoadScene && SceneComponent && (
        <div
          className={`absolute inset-0 z-0 touch-pan-y transition-opacity duration-1000 ease-out ${
            sceneReady ? 'opacity-100' : 'opacity-0'
          }`}
          aria-hidden="true"
        >
          <SceneComponent onReady={() => setSceneReady(true)} />
        </div>
      )}


      <div className="pointer-events-none container relative z-20 mx-auto grid min-h-[calc(100svh-5rem)] w-full grid-cols-1 items-center gap-8 px-5 py-6 lg:grid-cols-2 lg:gap-10 lg:py-8">
        <div className="relative isolate max-w-2xl text-start">
          <div className="pointer-events-none absolute -inset-x-16 -inset-y-12 z-0 bg-[radial-gradient(ellipse_at_55%_38%,rgba(57,41,106,0.48)_0%,rgba(131,32,94,0.22)_38%,transparent_74%)] blur-3xl" aria-hidden="true" />
          <div className="relative z-10">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#83205e]/55 bg-[#39296a]/35 px-4 py-2 text-xs font-bold text-white shadow-[0_0_10px_rgba(131,32,94,0.35),0_0_28px_rgba(57,41,106,0.55)] backdrop-blur-sm sm:text-sm">
            <span className="relative flex h-2.5 w-2.5 shrink-0 items-center justify-center" aria-hidden="true">
              <span className="absolute h-full w-full rounded-full bg-[#83205e] opacity-80 shadow-[0_0_12px_4px_rgba(131,32,94,0.75)] animate-ping motion-reduce:animate-none" />
              <span className="relative h-2 w-2 rounded-full bg-[#f3dfff] shadow-[0_0_4px_2px_rgba(255,255,255,0.95),0_0_10px_4px_rgba(131,32,94,0.95),0_0_22px_7px_rgba(57,41,106,0.8)] animate-pulse motion-reduce:animate-none" />
            </span>
            {t('hero', 'badge')}
          </span>

              <h1 className="text-2xl font-black leading-[1.3] tracking-tight sm:text-3xl md:text-4xl">
                  <span className="block text-white [text-shadow:0_0_2px_rgba(255,255,255,0.9),0_0_9px_rgba(255,255,255,0.42),0_0_22px_rgba(57,41,106,0.95),0_0_42px_rgba(131,32,94,0.42)]">{t('hero', 'title')}</span>
                  <HeroTypewriter
                    phrases={heroPhrases}
                    enabled={shouldAnimateTypewriter || reducedMotion}
                    reducedMotion={reducedMotion}
                    direction={direction}
                  />
              </h1>

          {/*<p className="mt-5 max-w-xl text-base leading-8 text-purple-50 [text-shadow:0_0_2px_rgba(255,255,255,0.45),0_0_12px_rgba(57,41,106,0.85),0_0_24px_rgba(57,41,106,0.38)] sm:text-lg">*/}
          {/*  طھظˆع©ظ¾ط§ ظ†ظ‚ط·ظ‡ ط´ط±ظˆط¹غŒ ط¨ط±ط§غŒ ط´ظ†ط§ط®طھ ط§ط³طھط¹ط¯ط§ط¯ظ‡ط§طŒ ط¹ظ„ط§غŒظ‚ ظˆ طھظˆط§ظ†ظ…ظ†ط¯غŒâ€Œظ‡ط§ط³طھط›*/}
          {/*  طھط§ ط§ظ†طھط®ط§ط¨â€Œظ‡ط§غŒ طھط­طµغŒظ„غŒ ظˆ ط´ط؛ظ„غŒ ط±ط§ ط¨ط§ ط´ظ†ط§ط®طھ ط¨ظ‡طھط± ط§ط² ط®ظˆط¯طھ ط§ظ†ط¬ط§ظ… ط¨ط¯ظ‡غŒ*/}
          {/*  ظˆ ط¨ط±ط§غŒ ظ‚ط¯ظ…â€Œظ‡ط§غŒ ط¨ط¹ط¯غŒ ظ…ط³غŒط± ط±ظˆط´ظ†â€Œطھط±غŒ ط¯ط§ط´طھظ‡ ط¨ط§ط´غŒ.*/}
          {/*</p>*/}

          {/*<p className="mt-3 max-w-xl text-sm leading-7 text-purple-200 [text-shadow:0_0_8px_rgba(57,41,106,0.8),0_0_16px_rgba(131,32,94,0.25)]">*/}
          {/*    ط´ط§غŒط¯ ظ‡ظ†ظˆط² ط®غŒظ„غŒ ط§ط² طھظˆط§ظ†ط§غŒغŒâ€Œظ‡ط§ ظˆ ظپط±طµطھâ€Œظ‡ط§غŒغŒ ع©ظ‡ ظ…غŒâ€Œطھظˆط§ظ†ظ†ط¯ ظ…ط³غŒط± ط²ظ†ط¯ع¯غŒâ€Œط§طھ ط±ط§ طھط؛غŒغŒط± ط¯ظ‡ظ†ط¯طŒ ع©ط´ظپ ظ†ع©ط±ط¯ظ‡ ط¨ط§ط´غŒط› طھظˆع©ظ¾ط§ ط§غŒظ†ط¬ط§ط³طھ طھط§ ط¯ط±غŒع†ظ‡â€Œظ‡ط§غŒ طھط§ط²ظ‡â€Œط§غŒ ظ¾غŒط´ ط±ظˆغŒطھ ط¨ط§ط² ع©ظ†ط¯...*/}
          {/*</p>*/}

          {/*<div className="pointer-events-auto mt-6 flex flex-wrap items-center gap-4">*/}
          {/*  <Link*/}
          {/*    href="/register"*/}
          {/*    className="rounded-full bg-gradient-to-l from-[#83205e] to-[#39296a] px-8 py-4 text-sm font-bold text-white shadow-xl shadow-[#39296a]/50 transition hover:-translate-y-1 hover:shadow-[0_0_30px_rgba(131,32,94,0.4)] sm:text-base"*/}
          {/*  >*/}
          {/*    ط´ط±ظˆط¹ ط§ط±ط²غŒط§ط¨غŒ ط±ط§غŒع¯ط§ظ†*/}
          {/*  </Link>*/}
          {/*  <Link*/}
          {/*    href="/sample-report"*/}
          {/*    className="rounded-full border border-[#83205e]/40 bg-[#39296a]/35 px-7 py-4 text-sm font-semibold text-white shadow-[0_0_24px_rgba(57,41,106,0.28)] backdrop-blur-md transition hover:border-[#83205e]/70 hover:bg-[#39296a]/60 sm:text-base"*/}
          {/*  >*/}
          {/*    ظ…ط´ط§ظ‡ط¯ظ‡ ظ†ظ…ظˆظ†ظ‡ ع¯ط²ط§ط±ط´*/}
          {/*  </Link>*/}
          {/*</div>*/}

          {/*<div className="mt-6 flex flex-wrap gap-x-7 gap-y-3 text-xs text-purple-100 [text-shadow:0_0_9px_rgba(57,41,106,0.85),0_0_18px_rgba(131,32,94,0.28)] sm:text-sm">*/}
          {/*  <span>ط§ط±ط²غŒط§ط¨غŒ ط­ط¯ظˆط¯ غ±غµ ط¯ظ‚غŒظ‚ظ‡</span>*/}
          {/*  <span>ع¯ط²ط§ط±ط´ ظ‚ط§ط¨ظ„ ظپظ‡ظ…</span>*/}
          {/*  <span>ظ…ظ†ط§ط³ط¨ ظ†ظˆط¬ظˆط§ظ† ظˆ ظˆط§ظ„ط¯غŒظ†</span>*/}
          {/*</div>*/}
          </div>
        </div>

        <div className="hidden min-h-[400px] lg:block" aria-hidden="true" />
      </div>



      {true && (
        <button
          type="button"
          onClick={handleScrollToNextSection}
          aria-label={t('common', 'continue')}
          className="pointer-events-auto absolute bottom-6 left-1/2 z-30 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full border border-white/35 bg-[#39296a]/65 text-white shadow-[0_0_18px_rgba(131,32,94,0.45)] backdrop-blur-md transition hover:-translate-y-1 hover:border-white/70 hover:bg-[#39296a]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#39296a] motion-safe:animate-bounce motion-reduce:animate-none"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="23"
            height="23"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 5v14" />
            <path d="m19 12-7 7-7-7" />
          </svg>
        </button>
      )}

      <div className="absolute bottom-0 left-0 right-0 z-10 h-px bg-gradient-to-l from-transparent via-[#83205e]/50 to-transparent" />
      <StarDetailPanel />
    </section>
  );
}
