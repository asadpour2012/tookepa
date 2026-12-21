'use client';

import { useEffect, useRef, useState } from 'react';
import type { ComponentType } from 'react';
import Link from 'next/link';
import { StarDetailPanel } from '@/components/ui/StarDetailPanel';

import { useLocale } from '@/i18n/LocaleProvider';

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
            <radialGradient id="hero-fallback-core">
              <stop offset="0" stopColor="#FFFFFF" />
              <stop offset="0.12" stopColor="#FFF4B0" />
              <stop offset="0.3" stopColor="#FFD700" stopOpacity="0.95" />
              <stop offset="0.55" stopColor="#FFA500" stopOpacity="0.45" />
              <stop offset="1" stopColor="#FF6B00" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="hero-fallback-halo">
              <stop offset="0" stopColor="#FFD700" stopOpacity="0.18" />
              <stop offset="0.4" stopColor="#FFA500" stopOpacity="0.09" />
              <stop offset="1" stopColor="#FF6B00" stopOpacity="0" />
            </radialGradient>
            <filter id="hero-fallback-glow" x="-200%" y="-200%" width="400%" height="400%">
              <feGaussianBlur stdDeviation="12" />
            </filter>
          </defs>

          <rect width="1440" height="900" fill="url(#hero-fallback-background)" />
          <ellipse
            cx="720"
            cy="450"
            rx="470"
            ry="290"
            fill="url(#hero-fallback-halo)"
          />

          <g fill="none" strokeWidth="1.5">
            <ellipse cx="720" cy="450" rx="82" ry="34" stroke="#FFD700" strokeOpacity="0.32" />
            <ellipse cx="720" cy="450" rx="196" ry="81" stroke="#FFA500" strokeOpacity="0.24" />
            <ellipse cx="720" cy="450" rx="326" ry="134" stroke="#FF6B00" strokeOpacity="0.2" />
          </g>

          <circle
            cx="720"
            cy="450"
            r="100"
            fill="url(#hero-fallback-core)"
            filter="url(#hero-fallback-glow)"
          />
          <circle cx="720" cy="450" r="25" fill="#FFD700" fillOpacity="0.22" />
          <circle cx="720" cy="450" r="12" fill="#FFD700" fillOpacity="0.55" />
          <circle cx="720" cy="450" r="5" fill="#FFF8D6" />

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

          <g>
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
