'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';

const steps = [
  {
    number: '۰۱',
    title: 'آینده ایده‌آلت را تعریف کن',
    description: 'پروفایل کاربری بساز و مشخص کن از زندگی چه می‌خواهی، چه آینده‌ای برای خودت یا کسب‌وکارت تصور می‌کنی و دوست داری به کجا برسی.',
  },
  {
    number: '۰۲',
    title: 'خودت و نقطه شروع را بشناس',
    description: 'علایق، استعدادها، توانمندی‌ها، ارزش‌ها و شرایط فعلی‌ات را بررسی کن تا شناخت روشنی از نقطه شروع و ظرفیت‌های رشد خودت یا کسب‌وکارت داشته باشی.',
  },
  {
    number: '۰۳',
    title: 'استراتژی رشدت را طراحی کن',
    description: 'هر هدفی که داری، می‌توانی استراتژی رشد خودت را بسازی؛ از پیشرفت فردی و تحصیلی تا توسعه مسیر شغلی یا رشد کسب‌وکار. مسیر و اولویت‌ها را متناسب با شرایط خودت مشخص کن.',
  },
  {
    number: '۰۴',
    title: 'هر روز پیشرفتت را رصد کن',
    description: 'برای حرکتت روتین و برنامه روزانه داشته باش؛ عملکردت را با هدف‌هایت مقایسه کن، انحراف‌ها را به‌موقع بشناس و برای بازگشت به مسیر تصمیم بگیر.',
  },
  {
    number: '۰۵',
    title: 'اقدام کن و استراتژی‌ات را بهبود بده',
    description: 'برنامه را اجرا کن، نتایج را بسنج و از تجربه‌هایت یاد بگیر؛ با اصلاح تصمیم‌ها و به‌روزرسانی استراتژی، قدم‌به‌قدم به آینده دلخواهت نزدیک‌تر شو.',
  },
];

export function HowItWorksSection() {
  const cardsRef = useRef<HTMLDivElement>(null);


    useEffect(() => {
        const container = cardsRef.current;
        if (!container) return;

        const cards = Array.from(
            container.querySelectorAll<HTMLElement>('[data-step-card]'),
        );

        if (cards.length < 2) return;

        const reducedMotion = window.matchMedia(
            '(prefers-reduced-motion: reduce)',
        ).matches;

        if (reducedMotion || !('IntersectionObserver' in window)) {
            cards.forEach((card) => {
                card.style.opacity = '1';
                card.style.transform = 'none';
            });
            return;
        }

        let isOpen = false;

        const arrangeCards = (animate: boolean) => {
            const firstLeft = cards[0].offsetLeft;
            const firstTop = cards[0].offsetTop;

            cards.forEach((card, index) => {
                if (animate) {
                    card.style.transition =
                        'transform 900ms cubic-bezier(0.22, 1, 0.36, 1), opacity 500ms ease';
                    card.style.transitionDelay = `${index * 110}ms`;
                } else {
                    card.style.transition = 'none';
                    card.style.transitionDelay = '0ms';
                }

                if (isOpen) {
                    card.style.transform = 'translate3d(0, 0, 0) rotate(0deg) scale(1)';
                    card.style.zIndex = '10';
                } else {
                    const offset = index * 1.4;
                    const rotation = (index - (cards.length - 1) / 2) * 1.1;

                    card.style.transform =
                        `translate3d(${firstLeft - card.offsetLeft + offset}px, ${firstTop - card.offsetTop + offset}px, 0) rotate(${rotation}deg) scale(0.97)`;
                    card.style.zIndex = String(cards.length - index + 10);
                }

                card.style.opacity = '1';
            });
        };

        arrangeCards(false);

        const resizeObserver = new ResizeObserver(() => {
            arrangeCards(false);
        });

        resizeObserver.observe(container);

        const revealObserver = new IntersectionObserver(
            (entries) => {
                const entry = entries[0];
                if (!entry) return;

                const shouldOpen = entry.isIntersecting;

                if (shouldOpen === isOpen) return;

                isOpen = shouldOpen;
                arrangeCards(true);
            },
            {
                threshold: 0.18,
                rootMargin: '0px 0px -8% 0px',
            },
        );

        revealObserver.observe(container);

        return () => {
            revealObserver.disconnect();
            resizeObserver.disconnect();

            cards.forEach((card) => {
                card.style.transform = '';
                card.style.transition = '';
                card.style.transitionDelay = '';
                card.style.zIndex = '';
                card.style.opacity = '';
            });
        };
    }, []);


  return (
    <section id="how-it-works" className="relative overflow-hidden bg-slate-50 py-24 sm:py-28">
      <div className="pointer-events-none absolute left-0 top-0 h-80 w-80 rounded-full bg-purple-100/50 blur-3xl" />
      <div className="container relative mx-auto px-4">
        <header className="mx-auto mb-16 max-w-3xl text-center">
          <span className="rounded-full border border-purple-200 bg-white px-4 py-2 text-xs font-bold text-purple-700">
            تجربه‌ای مرحله‌به‌مرحله
          </span>
          <h2 className="mt-6 text-3xl font-black leading-relaxed text-gray-900 sm:text-4xl md:text-5xl">
            شروع مسیر رشد با شناخت بهتر
          </h2>
          <p className="mt-5 text-base leading-9 text-gray-600 sm:text-lg">
            توکپا به تو کمک می‌کند خواسته‌ها و توانمندی‌هایت را بهتر بشناسی،
            مسیر تحصیلی، شغلی یا کسب‌وکاری متناسب با خودت را پیدا کنی و
            برای رسیدن به آینده مطلوبت برنامه‌ای عملی داشته باشی.
          </p>
        </header>

        <div
          ref={cardsRef}
          className="relative isolate grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-5 lg:gap-5"
        >
          {/* Visible decorative composition around the cards */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-16 z-0 h-[calc(100%+8rem)] overflow-visible">
            <div className="absolute -right-10 top-16 h-64 w-64 rounded-full bg-purple-300/45 blur-[70px]" />
            <div className="absolute -left-10 bottom-10 h-64 w-64 rounded-full bg-fuchsia-300/40 blur-[70px]" />
            <div className="absolute right-[22%] top-[38%] h-32 w-32 rounded-full bg-violet-300/25 blur-[55px]" />
            <div className="absolute left-[22%] bottom-[25%] h-36 w-36 rounded-full bg-fuchsia-200/35 blur-[60px]" />

            {/* Curved route above the cards */}
            <svg className="tk-journey-motion absolute inset-0 hidden h-full w-full overflow-visible lg:block" viewBox="0 0 1000 340" fill="none" preserveAspectRatio="none">
              <path className="tk-journey-glow" d="M10 65 C85 75 92 225 185 195 C260 170 250 55 365 75 C465 95 440 285 555 250 C655 220 625 95 735 135 C830 170 825 305 910 265 C950 245 960 225 990 275" stroke="#2563eb" strokeWidth="50" strokeLinecap="round" opacity="0.3" />
              <path className="tk-journey-line" d="M10 65 C85 75 92 225 185 195 C260 170 250 55 365 75 C465 95 440 285 555 250 C655 220 625 95 735 135 C830 170 825 305 910 265 C950 245 960 225 990 275" stroke="#ffffff" strokeWidth="9" strokeDasharray="12 15" strokeLinecap="round" />              {[
                [10, 65],
                [185, 195],
                [365, 75],
                [555, 250],
                [735, 135],
                [990, 275],
              ].map(([x, y], i) => (
                <g className="tk-journey-node" style={{ animationDelay: `${i * 350}ms` }} key={x}>
                  <circle cx={x} cy={y} r="11" fill="#c084fc" opacity="0.22" />
                  <circle cx={x} cy={y} r="4.5" fill="#9333ea" />
                </g>
              ))}
            </svg>

            {/* Decorative stars and glowing particles */}
            <span className="tk-journey-star tk-journey-star-one absolute right-[3%] top-[20%] text-3xl text-purple-400">✦</span>
            <span className="tk-journey-star tk-journey-star-two absolute right-[28%] top-[7%] text-xl text-fuchsia-400">✧</span>
            <span className="tk-journey-star tk-journey-star-three absolute left-[29%] top-[18%] text-2xl text-violet-400">✦</span>
            <span className="tk-journey-star tk-journey-star-four absolute left-[4%] bottom-[18%] text-3xl text-fuchsia-400">✧</span>
            <span className="absolute right-[15%] bottom-[8%] h-3 w-3 rounded-full bg-fuchsia-400 shadow-[0_0_0_7px_rgba(232,121,249,0.12),0_0_22px_8px_rgba(232,121,249,0.35)]" />
            <span className="absolute left-[48%] top-[45%] h-2.5 w-2.5 rounded-full bg-purple-400 shadow-[0_0_0_6px_rgba(192,132,252,0.15),0_0_20px_7px_rgba(168,85,247,0.3)]" />
          </div>
          {steps.map((step, index) => (
            <article
              key={step.number}
              data-step-card
              style={{ opacity: 0 }}
              className={`group relative z-10 flex min-h-[270px] flex-col items-center overflow-hidden rounded-[1.75rem] border border-purple-200/70 bg-white/30 px-5 py-7 text-center shadow-[0_8px_30px_rgba(88,28,135,0.06)] backdrop-blur-sm transition-all duration-500 hover:-translate-y-2 hover:border-purple-200 hover:shadow-[0_20px_45px_rgba(88,28,135,0.14)] motion-reduce:transform-none ${
                index % 2 === 1 ? 'lg:translate-y-3' : ''
              }`}
            >
              <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-purple-100/50 blur-2xl transition-all duration-700 group-hover:scale-150 group-hover:bg-fuchsia-100/70" />
              <div className="pointer-events-none absolute -bottom-16 -left-12 h-32 w-32 rounded-full bg-fuchsia-100/30 blur-2xl transition-all duration-700 group-hover:scale-125" />

              <div className="relative z-10 flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-[5px] border-purple-50 bg-gradient-to-br from-purple-600 via-purple-700 to-fuchsia-600 text-lg font-black text-white shadow-[0_8px_22px_rgba(126,34,206,0.25)] transition-all duration-500 group-hover:rotate-[8deg] group-hover:scale-110 group-hover:shadow-[0_12px_28px_rgba(126,34,206,0.35)]">
                <svg
                  viewBox="0 0 24 24"
                  className="h-8 w-8"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  {index === 0 && (
                    <>
                      <circle cx="12" cy="12" r="9" />
                      <circle cx="12" cy="12" r="3" />
                      <path d="m14.5 9.5 4-4-1 5-3 2" />
                    </>
                  )}
                  {index === 1 && (
                    <>
                      <circle cx="12" cy="8" r="3.5" />
                      <path d="M5 20c.5-3.5 3-5.5 7-5.5s6.5 2 7 5.5" />
                    </>
                  )}
                  {index === 2 && (
                    <>
                      <circle cx="12" cy="12" r="9" />
                      <circle cx="12" cy="12" r="5" />
                      <circle cx="12" cy="12" r="1.5" />
                      <path d="m15.5 8.5 4-4" />
                    </>
                  )}
                  {index === 3 && (
                    <>
                      <path d="M3 3v18h18" />
                      <path d="m6 15 5-5 4 3 6-7" />
                      <path d="M16 6h5v5" />
                    </>
                  )}
                  {index === 4 && (
                    <>
                      <path d="M12 2c3.5 3 5.5 6.5 5.5 11L12 21l-5.5-8C6.5 8.5 8.5 5 12 2Z" />
                      <circle cx="12" cy="10" r="2" />
                      <path d="m8 15-3 3m11-3 3 3" />
                    </>
                  )}
                </svg>
              </div>

              <span className="relative z-10 mt-5 text-[10px] font-extrabold tracking-[0.18em] text-purple-500">
                مرحله {index + 1}
              </span>
              <h3 className="relative z-10 mt-2 text-base font-extrabold leading-8 text-gray-900 transition-colors duration-300 group-hover:text-purple-800">
                {step.title}
              </h3>
              <p className="relative z-10 mt-3 text-sm leading-8 text-gray-600">
                {step.description}
              </p>

              <div className="relative z-10 mt-auto flex items-center justify-center gap-1 pt-5 opacity-60 transition-all duration-300 group-hover:gap-2 group-hover:opacity-100">
                <span className="h-1 w-1 rounded-full bg-purple-300" />
                <span className="h-1.5 w-5 rounded-full bg-gradient-to-l from-purple-400 to-fuchsia-400" />
                <span className="h-1 w-1 rounded-full bg-fuchsia-300" />
              </div>
            </article>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
          <Link href="/login" className="inline-flex items-center justify-center gap-2 rounded-full bg-purple-700 px-8 py-4 text-sm font-bold text-white transition hover:bg-purple-800">
            <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="10" cy="7" r="4" />
              <path d="M20 8v6m-3-3h6" />
            </svg>
            <span>شروع ارزیابی با اعتبار اولیه</span>
          </Link>
          <Link href="/sample-report" className="inline-flex items-center justify-center gap-2 rounded-full border border-purple-200 bg-white px-8 py-4 text-sm font-bold text-purple-800 transition hover:bg-purple-50">
            <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
              <path d="M14 2v6h6M8 13h8M8 17h8" />
            </svg>
            <span>دیدن نمونه گزارش</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
