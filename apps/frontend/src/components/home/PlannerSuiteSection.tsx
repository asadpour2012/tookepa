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

  return (
    <section id="planners" dir={direction} className="relative overflow-hidden bg-gradient-to-b from-white via-[#f8f7ff] to-white py-20 sm:py-28">
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 top-20 h-96 w-96 rounded-full bg-purple-200/30 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 bottom-10 h-96 w-96 rounded-full bg-fuchsia-100/40 blur-3xl" />

      <div className="container relative mx-auto px-4">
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
          <div
            ref={cardsGridRef}
            className={`tk-planner-cards grid grid-cols-1 gap-4 sm:grid-cols-2 ${cardsEntered ? 'is-visible' : ''}`}
          >
            {plannerTools.map((tool) => (
              <article key={tool.number} className="tk-planner-card group relative overflow-hidden rounded-3xl border border-white bg-white/90 p-6 shadow-[0_12px_35px_rgba(46,30,90,0.07)] ring-1 ring-slate-900/5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_45px_rgba(46,30,90,0.12)]">
                <div aria-hidden="true" className={`absolute -left-8 -top-8 h-28 w-28 rounded-full ${tool.background} opacity-70 blur-2xl transition duration-500 group-hover:scale-150`} />
                <div className="relative text-center">
                  <div className="flex items-center justify-between">
                    <span className={`absolute left-1/2 inline-flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-2xl ${tool.background} ${tool.text}`}>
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