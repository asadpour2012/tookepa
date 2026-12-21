'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { useLocale } from '@/i18n/LocaleProvider';

const plannerTools = [
  {
    number: '01',
    key: 'daily',
    icon: 'calendar',
    color: 'from-blue-500 to-indigo-500',
    background: 'bg-blue-50',
    text: 'text-blue-700',
  },
  {
    number: '02',
    key: 'habit',
    icon: 'habit',
    color: 'from-emerald-500 to-teal-500',
    background: 'bg-emerald-50',
    text: 'text-emerald-700',
  },
  {
    number: '03',
    key: 'study',
    icon: 'study',
    color: 'from-amber-500 to-orange-500',
    background: 'bg-amber-50',
    text: 'text-amber-700',
  },
  {
    number: '04',
    key: 'business',
    icon: 'business',
    color: 'from-purple-500 to-fuchsia-500',
    background: 'bg-purple-50',
    text: 'text-purple-700',
  },
] as const;

function PlannerIcon({ name }: { name: (typeof plannerTools)[number]['icon'] }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
      {name === 'calendar' && (
        <>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18M8 14h2M14 14h2M8 17h2" />
        </>
      )}
      {name === 'habit' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="m8 12 2.5 2.5L16.5 9" />
        </>
      )}
      {name === 'study' && (
        <>
          <path d="m2 9 10-5 10 5-10 5L2 9Z" />
          <path d="M6 11v5c3.5 3 8.5 3 12 0v-5M22 9v6" />
        </>
      )}
      {name === 'business' && (
        <>
          <rect x="3" y="7" width="18" height="13" rx="2" />
          <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" />
        </>
      )}
    </svg>
  );
}

export function PlannerSuiteSection() {
  const { t, direction } = useLocale();
  const cardsGridRef = useRef<HTMLDivElement | null>(null);
  const networkSvgRef = useRef<SVGSVGElement | null>(null);
  const [cardsEntered, setCardsEntered] = useState(false);

  useEffect(() => {
    const grid = cardsGridRef.current;

    if (!grid) return;

    if (!('IntersectionObserver' in window)) {
      setCardsEntered(true);
      return;
    }

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) {
            setCardsEntered(false);
            return;
          }

          const cards = grid.querySelectorAll<HTMLElement>('.tk-planner-card');
          const gridRect = grid.getBoundingClientRect();
          const originX = gridRect.left + gridRect.width / 2;
          const originY = gridRect.top + gridRect.height / 2;

          cards.forEach((card) => {
            const rect = card.getBoundingClientRect();
            const cardCenterX = rect.left + rect.width / 2;
            const cardCenterY = rect.top + rect.height / 2;

            card.style.setProperty('--planner-start-x', `${originX - cardCenterX}px`);
            card.style.setProperty('--planner-start-y', `${originY - cardCenterY}px`);
          });

          setCardsEntered(true);
        },
        { threshold: 0.15 }
      );
    observer.observe(grid);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const svg = networkSvgRef.current;
    if (!svg) return;

    // The network SVG is hidden below the md breakpoint.
    // Avoid creating dozens of SVG nodes on mobile.
    if (!window.matchMedia('(min-width: 768px)').matches) return;

    // Do not prepare decorative network nodes when motion is disabled.
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduceMotion.matches) return;

    const svgNS = 'http://www.w3.org/2000/svg';
    const nodes = new Map<string, {
      x: number;
      y: number;
      phase: number;
      speed: number;
      amplitude: number;
      currentX: number;
      currentY: number;
      circle?: SVGCircleElement;
    }>();

    const keyOf = (x: number, y: number) => `${x.toFixed(3)},${y.toFixed(3)}`;

    const getNode = (x: number, y: number) => {
      const key = keyOf(x, y);
      let node = nodes.get(key);

      if (!node) {
        const index = nodes.size;
        node = {
          x,
          y,
          phase: index * 2.399963,
          speed: 0.28 + ((index * 17) % 13) * 0.035,
          amplitude: 2.5 + ((index * 11) % 7) * 0.65,
          currentX: x,
          currentY: y,
        };
        nodes.set(key, node);
      }

      return node;
    };

    const circles = Array.from(svg.querySelectorAll<SVGCircleElement>('circle'));

    circles.forEach((circle) => {
      const node = getNode(
        Number(circle.getAttribute('cx')),
        Number(circle.getAttribute('cy'))
      );
      node.circle = circle;
    });

    const connections: Array<{
      line: SVGLineElement;
      from: NonNullable<ReturnType<typeof getNode>>;
      to: NonNullable<ReturnType<typeof getNode>>;
    }> = [];

    const paths = Array.from(svg.querySelectorAll<SVGPathElement>('path'));

    paths.forEach((path) => {
      const parent = path.parentElement;
      if (!parent) return;

      const commandPattern = /([ML])\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g;
      const segments = path.getAttribute('d') ?? '';
      let match: RegExpExecArray | null;
      let previous: { x: number; y: number } | null = null;

      while ((match = commandPattern.exec(segments)) !== null) {
        const point = {
          x: Number(match[2]),
          y: Number(match[3]),
        };

        if (match[1] === 'M') {
          previous = point;
          continue;
        }

        if (previous) {
          const from = getNode(previous.x, previous.y);
          const to = getNode(point.x, point.y);
          const line = document.createElementNS(svgNS, 'line');

          line.setAttribute('x1', String(from.x));
          line.setAttribute('y1', String(from.y));
          line.setAttribute('x2', String(to.x));
          line.setAttribute('y2', String(to.y));
          line.setAttribute('stroke', 'currentColor');
          line.setAttribute('stroke-width', '1');
          line.setAttribute('stroke-linecap', 'round');

          parent.insertBefore(line, path);
          connections.push({ line, from, to });
        }

        previous = point;
      }

      path.remove();
    });

    let frameId: number | null = null;
    let isInViewport = false;
    const startedAt = performance.now();

    const animate = (now: number) => {
      const elapsed = (now - startedAt) / 1000;

      nodes.forEach((node) => {
        const angle = elapsed * node.speed * 1.35 + node.phase;

        node.currentX = node.x + Math.sin(angle) * node.amplitude;
        node.currentY = node.y + Math.cos(angle * 0.83) * node.amplitude * 0.72;

        if (node.circle) {
          node.circle.setAttribute('cx', node.currentX.toFixed(2));
          node.circle.setAttribute('cy', node.currentY.toFixed(2));
        }
      });

      connections.forEach(({ line, from, to }) => {
        line.setAttribute('x1', from.currentX.toFixed(2));
        line.setAttribute('y1', from.currentY.toFixed(2));
        line.setAttribute('x2', to.currentX.toFixed(2));
        line.setAttribute('y2', to.currentY.toFixed(2));
      });

      frameId = window.requestAnimationFrame(animate);
    };

    const stopAnimation = () => {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
        frameId = null;
      }
    };

    const startAnimation = () => {
      if (isInViewport && !document.hidden && frameId === null) {
        frameId = window.requestAnimationFrame(animate);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopAnimation();
      } else {
        startAnimation();
      }
    };

    let visibilityObserver: IntersectionObserver | null = null;

    if ('IntersectionObserver' in window) {
      visibilityObserver = new IntersectionObserver(
        ([entry]) => {
          isInViewport = entry.isIntersecting;

          if (isInViewport) {
            startAnimation();
          } else {
            stopAnimation();
          }
        },
        { rootMargin: '120px 0px' },
      );

      visibilityObserver.observe(svg);
    } else {
      isInViewport = true;
      startAnimation();
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      visibilityObserver?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      stopAnimation();
    };
  }, []);

  return (
    <section id="planners" dir={direction} className="relative overflow-hidden bg-gradient-to-b from-white via-[#f8f7ff] to-white py-20 sm:py-28">
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 top-20 h-96 w-96 rounded-full bg-purple-200/30 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 bottom-10 h-96 w-96 rounded-full bg-fuchsia-100/40 blur-3xl" />

      <svg
        viewBox="0 0 600 900"
        preserveAspectRatio="xMidYMid slice"
        ref={networkSvgRef}
        className="pointer-events-none absolute top-1/2 z-0 hidden h-[115%] w-[48%] -translate-y-1/2 md:block"
        style={{
          left: direction === 'rtl' ? '-4rem' : undefined,
          right: direction === 'ltr' ? '-4rem' : undefined,
        }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="tk-planner-network-lines" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#39296a" stopOpacity=".12" />
            <stop offset="55%" stopColor="#83205e" stopOpacity=".08" />
            <stop offset="100%" stopColor="#39296a" stopOpacity=".10" />
          </linearGradient>
          <linearGradient id="tk-planner-network-nodes" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#83205e" />
            <stop offset="100%" stopColor="#39296a" />
          </linearGradient>
        </defs>

        {/* P579: All network layers move together to preserve node connections */}
        <g className="tk-planner-network-motion">
          {/* Fainter connected particles in the background depth layer */}
          <g className="tk-planner-network-back" fill="none" stroke="url(#tk-planner-network-lines)" strokeWidth="0.9" strokeLinecap="round">
          <path d="
            M 42 30 L 150 20 L 220 48
            M 88 150 L 155 112 L 205 145
            M 125 82 L 155 112 L 180 190
            M 205 145 L 250 180 L 292 112
            M 180 190 L 250 180 L 270 250
            M 270 250 L 315 300 L 365 330
            M 330 205 L 315 300 L 430 285
            M 105 285 L 145 345 L 205 350
            M 145 345 L 160 430 L 245 460
            M 205 350 L 300 390 L 365 330
            M 365 330 L 420 380 L 470 470
            M 365 430 L 420 380 L 520 390
            M 160 535 L 245 560 L 330 545
            M 65 405 L 110 485 L 160 535
            M 245 460 L 300 500 L 330 545
            M 330 545 L 390 575 L 430 620
            M 230 625 L 285 690 L 365 650
            M 105 710 L 150 755 L 190 790
            M 285 770 L 335 820 L 350 865
            M 365 650 L 405 735 L 475 790
            M 430 620 L 485 655 L 520 690
            M 475 790 L 515 825 L 555 850
          " />
        </g>
        <g className="tk-planner-network-back-nodes" fill="url(#tk-planner-network-nodes)">
          <circle cx="150" cy="20" r="3" />
          <circle cx="155" cy="112" r="3" />
          <circle cx="250" cy="180" r="3.2" />
          <circle cx="315" cy="300" r="3" />
          <circle cx="145" cy="345" r="3" />
          <circle cx="160" cy="430" r="3.2" />
          <circle cx="300" cy="390" r="3" />
          <circle cx="420" cy="380" r="3" />
          <circle cx="110" cy="485" r="3" />
          <circle cx="245" cy="560" r="3" />
          <circle cx="300" cy="500" r="3" />
          <circle cx="390" cy="575" r="3" />
          <circle cx="285" cy="690" r="3" />
          <circle cx="150" cy="755" r="3" />
          <circle cx="335" cy="820" r="3" />
          <circle cx="405" cy="735" r="3" />
          <circle cx="485" cy="655" r="3" />
          <circle cx="515" cy="825" r="3" />
        </g>

        <g className="tk-planner-network-lines" fill="none" stroke="url(#tk-planner-network-lines)" strokeWidth="1.05" strokeLinecap="round">
          <path d="
            M 42 30 L 125 82 L 220 48 L 292 112 L 385 72 L 478 130
            M 42 30 L 88 150 L 125 82 L 180 190 L 220 48
            M 125 82 L 205 145 L 292 112 L 330 205 L 385 72
            M 220 48 L 270 15 L 385 72 L 430 20
            M 292 112 L 205 145 L 180 190 L 270 250 L 330 205
            M 385 72 L 478 130 L 520 230 L 430 285
            M 330 205 L 430 285 L 520 230 L 575 330
            M 180 190 L 105 285 L 205 350 L 270 250
            M 270 250 L 330 205 L 365 330 L 430 285
            M 105 285 L 65 405 L 205 350 L 245 460
            M 205 350 L 270 250 L 365 330 L 245 460
            M 365 330 L 430 285 L 520 390 L 575 330
            M 430 285 L 470 470 L 520 390
            M 245 460 L 160 535 L 65 405
            M 245 460 L 330 545 L 365 430 L 470 470
            M 365 330 L 365 430 L 470 470
            M 520 390 L 470 470 L 555 555
            M 160 535 L 230 625 L 330 545 L 365 650
            M 65 405 L 30 570 L 160 535
            M 160 535 L 105 710 L 230 625
            M 230 625 L 330 545 L 430 620 L 365 650
            M 330 545 L 365 430 L 470 470 L 430 620
            M 470 470 L 555 555 L 520 690
            M 365 650 L 430 620 L 520 690 L 555 555
            M 105 710 L 190 790 L 230 625
            M 230 625 L 285 770 L 365 650
            M 365 650 L 430 620 L 475 790
            M 430 620 L 520 690 L 475 790
            M 190 790 L 285 770 L 350 865
            M 285 770 L 365 650 L 405 820
            M 365 650 L 475 790 L 405 820
            M 475 790 L 555 850 L 520 690
            M 405 820 L 475 790 L 555 850
            M 30 570 L 105 710 L 55 825
            M 105 710 L 190 790 L 55 825
          " />
        </g>

        <g className="tk-planner-network-nodes" fill="url(#tk-planner-network-nodes)">
          <circle cx="42" cy="30" r="4" />
          <circle cx="125" cy="82" r="5" />
          <circle cx="220" cy="48" r="4" />
          <circle cx="270" cy="15" r="3.5" />
          <circle cx="292" cy="112" r="5" />
          <circle cx="385" cy="72" r="4.5" />
          <circle cx="430" cy="20" r="3.5" />
          <circle cx="478" cy="130" r="5" />
          <circle cx="88" cy="150" r="4" />
          <circle cx="205" cy="145" r="4.5" />
          <circle cx="180" cy="190" r="5" />
          <circle cx="330" cy="205" r="5" />
          <circle cx="520" cy="230" r="4.5" />
          <circle cx="105" cy="285" r="4" />
          <circle cx="270" cy="250" r="4.5" />
          <circle cx="430" cy="285" r="5" />
          <circle cx="575" cy="330" r="4" />
          <circle cx="205" cy="350" r="5" />
          <circle cx="365" cy="330" r="5" />
          <circle cx="520" cy="390" r="4.5" />
          <circle cx="65" cy="405" r="4" />
          <circle cx="245" cy="460" r="5" />
          <circle cx="365" cy="430" r="4" />
          <circle cx="470" cy="470" r="5" />
          <circle cx="555" cy="555" r="4" />
          <circle cx="160" cy="535" r="4.5" />
          <circle cx="330" cy="545" r="5" />
          <circle cx="430" cy="620" r="4.5" />
          <circle cx="230" cy="625" r="5" />
          <circle cx="520" cy="690" r="5" />
          <circle cx="105" cy="710" r="4" />
          <circle cx="365" cy="650" r="5" />
          <circle cx="190" cy="790" r="4.5" />
          <circle cx="285" cy="770" r="5" />
          <circle cx="475" cy="790" r="4.5" />
          <circle cx="405" cy="820" r="4" />
          <circle cx="55" cy="825" r="3.5" />
          <circle cx="350" cy="865" r="4" />
          <circle cx="555" cy="850" r="4.5" />
        </g>
        </g>
      </svg>

      <div className="container relative z-10 mx-auto px-4">
        <header className="mx-auto mb-14 max-w-3xl text-center sm:mb-16">
          <span className="inline-flex items-center gap-2 rounded-full border border-purple-200 bg-white px-4 py-2 text-xs font-extrabold text-purple-700 shadow-sm">
            <span className="h-2 w-2 rounded-full bg-purple-500" />
            {t('planner', 'badge')}
          </span>
          <h2 className="mt-6 text-3xl font-black leading-[1.7] text-slate-900 sm:text-4xl md:text-5xl">
            {t('planner', 'titleLead')}
            <span className="bg-gradient-to-l from-fuchsia-600 via-purple-700 to-indigo-600 bg-clip-text text-transparent"> {t('planner', 'titleHighlight')}</span>
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-9 text-slate-600 sm:text-base">
            {t('planner', 'description')}
          </p>
        </header>

        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <div className="relative">
            <div
              ref={cardsGridRef}
              className={`tk-planner-cards relative z-10 grid grid-cols-1 gap-4 sm:grid-cols-2 ${cardsEntered ? 'is-visible' : ''}`}
            >
            {plannerTools.map((tool) => (
              <article key={tool.number} className="tk-planner-card group relative overflow-hidden rounded-3xl border border-white bg-white/90 p-6 shadow-[0_12px_35px_rgba(46,30,90,0.07)] ring-1 ring-slate-900/5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_45px_rgba(46,30,90,0.12)]">
                <div aria-hidden="true" className={`absolute -left-8 -top-8 h-28 w-28 rounded-full ${tool.background} opacity-70 blur-2xl transition duration-500 group-hover:scale-150`} />
                <div className="relative text-center">
                  <div className="flex items-center justify-between">
                    <span className={`absolute start-1/2 inline-flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-2xl ${tool.background} ${tool.text}`}>
                      <PlannerIcon name={tool.icon} />
                    </span>
                    <span className="text-xs font-black tracking-widest text-slate-300">{tool.number}</span>
                  </div>
                  <h3 className="mt-5 text-lg font-black text-slate-900">{t('planner', `${tool.key}Title`)}</h3>
                  <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">{t('planner', `${tool.key}English`)}</p>
                  <p className="mt-4 h-16 overflow-hidden text-sm leading-8 text-slate-600 line-clamp-2">{t('planner', `${tool.key}Description`)}</p>
                  <div className={`mt-5 mx-auto h-1 w-12 rounded-full bg-gradient-to-l ${tool.color} transition-all duration-300 group-hover:w-20`} />
                </div>
              </article>
            ))}
            </div>
          </div>

          <div className="relative">
            <div aria-hidden="true" className="absolute -inset-4 rounded-[2.5rem] bg-gradient-to-br from-purple-200/50 via-fuchsia-100/40 to-blue-100/50 blur-2xl" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white bg-white p-2 shadow-[0_25px_70px_rgba(46,30,90,0.14)] ring-1 ring-slate-900/5 sm:p-3">
              <Image
                src="/images/planner-suite.png"
                alt={t('planner', 'imageAlt')}
                width={1672}
                height={941}
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="h-auto w-full rounded-[1.5rem]"
              />
            </div>
            <p className="relative mt-4 text-center text-xs leading-7 text-slate-400">
              {t('planner', 'imageCaption')}
            </p>
          </div>
        </div>

        <div className="mt-12 flex justify-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-5 py-2.5 text-xs font-bold text-amber-800">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            {t('planner', 'roadmapNotice')}
          </span>
        </div>
      </div>
    </section>
  );
}