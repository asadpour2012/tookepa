'use client';

import { useEffect, useRef, useState } from 'react';
import { useLocale } from '@/i18n/LocaleProvider';

const testimonials = Array.from({ length: 10 }, (_, index) => index + 1);

// Illustrative Pexels portraits; these people are not Tookepa users or quote authors.
const profilePhotos = [
  'https://images.pexels.com/photos/16739529/pexels-photo-16739529/free-photo-of-portrait-of-a-young-woman-wearing-a-brown-headscarf.jpeg?auto=compress&cs=tinysrgb&w=320',
  'https://images.pexels.com/photos/16739530/pexels-photo-16739530/free-photo-of-portrait-of-woman-in-hijab.jpeg?auto=compress&cs=tinysrgb&w=320',
  'https://images.pexels.com/photos/13108275/pexels-photo-13108275.jpeg?auto=compress&cs=tinysrgb&w=320',
  'https://images.pexels.com/photos/31977002/pexels-photo-31977002/free-photo-of-fashionable-woman-with-scarf-in-tehran-portrait.jpeg?auto=compress&cs=tinysrgb&w=320',
  'https://images.pexels.com/photos/34737728/pexels-photo-34737728/free-photo-of-elegant-portrait-of-a-woman-in-tehran.jpeg?auto=compress&cs=tinysrgb&w=320',
  'https://images.pexels.com/photos/31977069/pexels-photo-31977069/free-photo-of-stylish-portrait-of-a-man-in-tehran.jpeg?auto=compress&cs=tinysrgb&w=320',
  'https://images.pexels.com/photos/32069026/pexels-photo-32069026/free-photo-of-smiling-man-in-glasses-portrait-in-tehran-studio.jpeg?auto=compress&cs=tinysrgb&w=320',
  'https://images.pexels.com/photos/8155035/pexels-photo-8155035.jpeg?auto=compress&cs=tinysrgb&w=320',
  'https://images.pexels.com/photos/5887427/pexels-photo-5887427.jpeg?auto=compress&cs=tinysrgb&w=320',
  'https://images.pexels.com/photos/8155035/pexels-photo-8155035.jpeg?auto=compress&cs=tinysrgb&w=320',
] as const;

function ProfileAvatar({ index }: { index: number }) {
  return (
    <img
      src={profilePhotos[index % profilePhotos.length]}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      className="h-full w-full object-cover object-center"
    />
  );
}

export function TestimonialsSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const { t, direction, locale } = useLocale();

  const goTo = (index: number) => {
    setActiveIndex((index + testimonials.length) % testimonials.length);
  };

  const goNext = () => goTo(activeIndex + 1);
  const goPrevious = () => goTo(activeIndex - 1);

  useEffect(() => {
    if (isHovered) return;

    const timer = window.setTimeout(() => {
      setActiveIndex((current) => (current + 1) % testimonials.length);
    }, 5000);

    return () => window.clearTimeout(timer);
    }, [activeIndex, isHovered]);
  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-title"
      dir={direction}
      className="relative overflow-hidden bg-white py-24 sm:py-28"
      style={{ overflowAnchor: 'none' }}
    >

      <span
        aria-hidden="true"
        className="tk-testimonial-quote-mark pointer-events-none absolute start-[1%] top-1/2 z-0 hidden -translate-y-1/2 select-none font-serif text-[clamp(8rem,16vw,15rem)] font-black leading-none text-purple-100/80 lg:block"
      >
        “
      </span>
      <span
        aria-hidden="true"
        className="tk-testimonial-quote-mark pointer-events-none absolute end-[1%] top-1/2 z-0 hidden -translate-y-1/2 select-none font-serif text-[clamp(8rem,16vw,15rem)] font-black leading-none text-purple-100/80 lg:block"
      >
        ”
      </span>

      <div className="container relative z-10 mx-auto px-4">
        <header className="mx-auto mb-12 max-w-3xl text-center">
          <span className="inline-flex items-center rounded-full border border-purple-200 bg-purple-50 px-4 py-2 text-xs font-bold text-purple-700">
            {t('testimonials', 'badge')}
          </span>

          <h2
            id="testimonials-title"
            className="mt-6 text-3xl font-black leading-relaxed text-gray-900 sm:text-4xl md:text-5xl"
          >
            {t('testimonials', 'title')}
          </h2>

          <p className="mt-5 text-base leading-9 text-gray-600 sm:text-lg">
            {t('testimonials', 'description')}
          </p>
          <p className="mt-3 text-xs leading-6 text-gray-500 sm:text-sm">
            {t('testimonials', 'sampleDisclosure')}
          </p>
        </header>

        <div
          className="relative mx-auto max-w-4xl p-4 sm:p-6"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-3 start-[10%] z-10 text-purple-300 animate-bounce [animation-duration:3.2s]"
          >
            <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 8.4 8.4 0 0 1-4-.99L3 21l1.99-5.5A8.4 8.4 0 0 1 4 11.5 8.5 8.5 0 0 1 12.5 3h.5a8.5 8.5 0 0 1 8 8v.5Z" />
              <path d="M9 10h6M9 14h3" />
            </svg>
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[22%] end-0 z-10 text-fuchsia-300 animate-pulse [animation-duration:1.8s]"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 10h8M8 14h5" />
              <path d="M21 11.5a7.5 7.5 0 0 1-7.5 7.5H7l-4 2 1.5-4A7.5 7.5 0 0 1 12 4h1.5a7.5 7.5 0 0 1 7.5 7.5Z" />
            </svg>
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-8 start-0 z-10 text-purple-400 animate-spin [animation-duration:12s]"
          >
            <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 8h10M7 12h6" />
              <path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-4l-5 3v-3H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
            </svg>
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-3 end-[16%] z-10 text-fuchsia-400 animate-ping [animation-duration:3.5s]"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="m12 20-1.4-1.3C5.4 13.9 2 10.8 2 7a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 3.8-3.4 6.9-8.6 11.7L12 20Z" />
            </svg>
          </span>
          <div className="relative">
            <button
              type="button"
              onClick={goPrevious}
              aria-label={t('testimonials', 'previous')}
              className="absolute -right-11 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-purple-200 bg-white text-purple-700 shadow-md transition hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 sm:-right-14 sm:h-11 sm:w-11"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>

            <button
              type="button"
              onClick={goNext}
              aria-label={t('testimonials', 'next')}
              className="absolute -left-11 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-purple-200 bg-white text-purple-700 shadow-md transition hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 sm:-left-14 sm:h-11 sm:w-11"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>

            <div
              className="relative grid overflow-hidden"
              onTouchStart={(event) => {
              touchStartX.current = event.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(event) => {
              if (touchStartX.current === null) return;

              const distance =
                (event.changedTouches[0]?.clientX ?? touchStartX.current) -
                touchStartX.current;

              if (Math.abs(distance) > 45) {
                if (distance > 0) goPrevious();
                else goNext();
              }

              touchStartX.current = null;
            }}
          >
            {[0, 1].map((depth) => {
              const testimonialIndex =
                (activeIndex + depth) % testimonials.length;
              const testimonial = testimonials[testimonialIndex];
              const testimonialAuthor = t('testimonials', `item${testimonial}Author`);

              const testimonialQuote = t('testimonials', `item${testimonial}Quote`);

              return (
                <article
                  key={`${testimonial}-${activeIndex}`}
                  aria-hidden="false"
                  aria-live={depth === 0 ? 'polite' : undefined}
                  className={`${depth === 0
                    ? `relative col-start-1 row-start-1 ${direction === 'rtl' ? 'tk-testimonial-slide-in-rtl' : 'tk-testimonial-slide-in'}`
                    : 'absolute top-0'
                  } w-[64%] overflow-hidden rounded-3xl border border-purple-100/80 bg-white shadow-none p-5 shadow-none transition-all duration-500 ease-out sm:p-6`}
                  style={{
                    [direction === 'rtl' ? 'right' : 'left']: `${depth * 66.6667}%`,
                    zIndex: 2 - depth,
                  }}
                >
                  <div className="flex items-start gap-4">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl ring-2 ring-purple-100 sm:h-14 sm:w-14">
                      <ProfileAvatar index={testimonialIndex} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-extrabold leading-6 text-slate-900 sm:text-base">
                        {testimonialAuthor}
                      </p>

                      <span aria-hidden="true" className="mt-4 block text-3xl font-black leading-none text-purple-300">“</span>
                      <p
                        key={`${activeIndex}-${depth}`}
                        className="mt-1 text-xs leading-7 text-slate-600 sm:text-[13px] sm:leading-7"
                      >
                        {testimonialQuote}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-5">
            <div
              className="flex items-center justify-center gap-2"
              aria-label={t('testimonials', 'slidePicker')}
            >
              {testimonials.map((item, index) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => goTo(index)}
                  aria-label={t('testimonials', 'showSlide').replace('{number}', new Intl.NumberFormat(locale).format(index + 1))}
                  aria-current={activeIndex === index ? 'true' : undefined}
                  className={`h-2.5 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
                    activeIndex === index
                      ? 'w-7 bg-purple-700'
                      : 'w-2.5 bg-purple-200 hover:bg-purple-400'
                  }`}
                />
              ))}
            </div>

            <span
              className="min-w-16 text-left text-sm font-bold tabular-nums text-gray-500"
              dir="ltr"
            >
              {activeIndex + 1} / {testimonials.length}
            </span>
          </div>


        </div>
      </div>
    </section>
  );
}