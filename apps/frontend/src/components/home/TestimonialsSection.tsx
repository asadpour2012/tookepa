'use client';

import { useEffect, useRef, useState } from 'react';

type Testimonial = {
  author: string;
  quote: string;
  role: string;
};

const testimonials: Testimonial[] = [
  {
    author: 'مخاطب نوجوان',
    role: 'شناخت استعدادها و علایق',
    quote: 'گاهی نمی‌دانستم واقعاً به چه چیزی علاقه دارم و در چه زمینه‌ای توانایی بیشتری دارم. چنین ارزیابی‌ای می‌تواند کمک کند شناخت دقیق‌تری از خودم پیدا کنم و انتخاب‌هایم را آگاهانه‌تر انجام دهم.',
  },
  {
    author: 'دانش‌آموز',
    role: 'انتخاب رشته و آینده تحصیلی',
    quote: 'برای انتخاب رشته و فکر کردن به آینده، توصیه‌های مختلفی می‌شنیدم و نمی‌دانستم کدام مسیر با روحیه و توانایی‌هایم سازگارتر است. داشتن شناخت بهتر از خودم می‌تواند تصمیم‌گیری را آسان‌تر کند.',
  },
  {
    author: 'مخاطب جوان',
    role: 'برنامه‌ریزی مسیر شغلی',
    quote: 'بین چند مسیر شغلی مردد بودم و نمی‌دانستم روی چه مهارت‌هایی سرمایه‌گذاری کنم. شناخت نقاط قوت و زمینه‌های قابل بهبود می‌تواند کمک کند برای آینده شغلی هدفمندتر برنامه‌ریزی کنم.',
  },
  {
    author: 'جوان جویای رشد',
    role: 'توسعه فردی و هدف‌گذاری',
    quote: 'گاهی هدف‌های زیادی داشتم اما نمی‌توانستم آن‌ها را به برنامه‌های عملی تبدیل کنم. تبدیل شناخت خودم به قدم‌های کوچک و قابل پیگیری، چیزی است که می‌تواند مسیر رشد را روشن‌تر کند.',
  },
  {
    author: 'والد',
    role: 'شناخت بهتر فرزند',
    quote: 'به‌عنوان والد، همیشه دغدغه‌ام این بوده که استعدادها و علایق فرزندم را بهتر بشناسم؛ نه اینکه خواسته‌های خودم را به او تحمیل کنم. چنین ابزاری می‌تواند نقطه شروع گفت‌وگوی بهتر میان ما باشد.',
  },
  {
    author: 'والد نوجوان',
    role: 'حمایت از انتخاب آینده فرزند',
    quote: 'در تصمیم‌های مربوط به تحصیل و آینده فرزندم، نمی‌خواهم فقط بر اساس حدس و تجربه شخصی عمل کنم. شناخت دقیق‌تر ویژگی‌ها و علاقه‌مندی‌های او کمک می‌کند حمایت مناسب‌تری داشته باشم.',
  },
  {
    author: 'صاحب کسب‌وکار',
    role: 'شناخت و توسعه نیروی انسانی',
    quote: 'برای رشد کسب‌وکار، شناخت توانایی‌ها و ظرفیت‌های افراد تیم اهمیت زیادی دارد. شناخت بهتر قابلیت‌ها و زمینه‌های رشد همکاران می‌تواند به تصمیم‌گیری بهتر برای توسعه تیم کمک کند.',
  },
  {
    author: 'مدیر کسب‌وکار',
    role: 'تناسب افراد با مسئولیت‌ها',
    quote: 'گاهی افراد توانمند در جایگاه مناسبی قرار نمی‌گیرند و همین موضوع روی انگیزه و عملکردشان اثر می‌گذارد. شناخت بهتر ویژگی‌های افراد می‌تواند به انتخاب و تقسیم مسئولیت مناسب‌تر کمک کند.',
  },
  {
    author: 'مشاور',
    role: 'شناخت و راهنمایی مراجعان',
    quote: 'در فرایند مشاوره، داشتن اطلاعات ساختارمند درباره علایق، توانمندی‌ها و اولویت‌های فرد می‌تواند گفت‌وگو را هدفمندتر کند. البته ابزار ارزیابی باید مکمل تخصص مشاور باشد، نه جایگزین قضاوت حرفه‌ای او.',
  },
  {
    author: 'نماینده سازمان',
    role: 'توسعه سرمایه انسانی',
    quote: 'سازمان‌ها برای توسعه منابع انسانی به شناخت بهتر ظرفیت‌های کارکنان نیاز دارند. یک چارچوب منسجم برای ارزیابی و تحلیل می‌تواند به برنامه‌ریزی آموزشی، توسعه شغلی و تصمیم‌گیری آگاهانه‌تر کمک کند.',
  },
];

const avatarPalettes = [
  { background: '#EDE9FE', skin: '#D9A17D', hair: '#382B48', shirt: '#7652B5' },
  { background: '#FCE7F3', skin: '#E8B995', hair: '#49352E', shirt: '#C45A91' },
  { background: '#DBEAFE', skin: '#B97955', hair: '#292D3B', shirt: '#4778B8' },
  { background: '#FEF3C7', skin: '#F0C7A1', hair: '#6B4936', shirt: '#C58A36' },
  { background: '#D1FAE5', skin: '#9B6548', hair: '#30251F', shirt: '#398C71' },
  { background: '#F3E8FF', skin: '#E3B18D', hair: '#49302A', shirt: '#9361B9' },
  { background: '#FFE4D6', skin: '#C98B67', hair: '#302B2A', shirt: '#C66D50' },
  { background: '#E0F2FE', skin: '#E8B995', hair: '#514039', shirt: '#3F87A8' },
  { background: '#FCE7F3', skin: '#A96E4F', hair: '#28212B', shirt: '#A64E80' },
  { background: '#EDE9FE', skin: '#DDAA83', hair: '#49382D', shirt: '#6651A5' },
] as const;

// Locally hosted illustrative stock portraits photographed in Iran.
// These people are not Tookepa users or the authors of the displayed testimonials.
const profilePhotos = [
  '/images/testimonials/iran-woman-tabriz-01.jpg',
  '/images/testimonials/iran-woman-tabriz-02.jpg',
  '/images/testimonials/iran-man-tehran-01.jpg',
  '/images/testimonials/iran-woman-tehran-01.jpg',
  '/images/testimonials/iran-woman-tehran-02.jpg',
  '/images/testimonials/iran-man-tehran-02.jpg',
  '/images/testimonials/iran-man-tehran-03.jpg',
  '/images/testimonials/iran-woman-tehran-03.jpg',
  '/images/testimonials/iran-man-tehran-04.jpg',
  '/images/testimonials/iran-man-tehran-05.jpg',
];

function ProfileAvatar({ index }: { index: number }) {
  const palette = avatarPalettes[index % avatarPalettes.length];

  return (
    <img
      src={profilePhotos[index % profilePhotos.length]}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      className="h-full w-full object-cover object-center"
      style={{ backgroundColor: palette.background }}
    />
  );
}

export function TestimonialsSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const goTo = (index: number) => {
    setActiveIndex((index + testimonials.length) % testimonials.length);
  };

  const goNext = () => goTo(activeIndex + 1);
  const goPrevious = () => goTo(activeIndex - 1);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setActiveIndex((current) => (current + 1) % testimonials.length);
    }, 6000);

    return () => window.clearTimeout(timer);
  }, [activeIndex]);

  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-title"
      className="relative overflow-hidden bg-white py-24 sm:py-28"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 top-10 h-80 w-80 rounded-full bg-purple-100/70 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 bottom-0 h-80 w-80 rounded-full bg-fuchsia-100/60 blur-3xl"
      />

      <div className="container relative mx-auto px-4">
        <header className="mx-auto mb-12 max-w-3xl text-center">
          <span className="inline-flex items-center rounded-full border border-purple-200 bg-purple-50 px-4 py-2 text-xs font-bold text-purple-700">
            صدای همراهان توکپا
          </span>

          <h2
            id="testimonials-title"
            className="mt-6 text-3xl font-black leading-relaxed text-gray-900 sm:text-4xl md:text-5xl"
          >
            دغدغه‌ها و نگاه مخاطبان
          </h2>

          <p className="mt-5 text-base leading-9 text-gray-600 sm:text-lg">
            نمونه‌هایی از نیازها و انتظارات گروه‌های مختلفی که توکپا برای
            شناخت، برنامه‌ریزی و رشد آن‌ها طراحی شده است.
          </p>
        </header>

        <div className="mx-auto max-w-4xl">
          <div className="relative">
            <button
              type="button"
              onClick={goPrevious}
              aria-label="نظر قبلی"
              className="absolute -right-11 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-purple-200 bg-white text-purple-700 shadow-md transition hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 sm:-right-14 sm:h-11 sm:w-11"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>

            <button
              type="button"
              onClick={goNext}
              aria-label="نظر بعدی"
              className="absolute -left-11 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-purple-200 bg-white text-purple-700 shadow-md transition hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 sm:-left-14 sm:h-11 sm:w-11"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m15 18-6 6 6-6" />
              </svg>
            </button>

            <div
              className="relative h-[390px] overflow-hidden sm:h-[370px]"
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
            {[0, 1, 2].map((depth) => {
              const testimonialIndex =
                (activeIndex + depth) % testimonials.length;
              const testimonial = testimonials[testimonialIndex];

              return (
                <article
                  key={`${testimonial.author}-${activeIndex}`}
                  aria-hidden="false"
                  aria-live={depth === 0 ? 'polite' : undefined}
                  className={`absolute top-0 h-full w-[40%] overflow-hidden rounded-2xl border p-3 transition-all duration-500 ease-out sm:rounded-3xl sm:p-5 ${
                    depth === 0
                      ? 'border-purple-200 bg-gradient-to-br from-white to-purple-50 shadow-[0_16px_45px_rgba(88,28,135,0.14)]'
                      : depth === 1
                        ? 'border-purple-100 bg-white shadow-[0_10px_30px_rgba(88,28,135,0.10)]'
                        : 'border-fuchsia-100 bg-fuchsia-50 shadow-[0_8px_24px_rgba(88,28,135,0.08)]'
                  }`}
                  style={{
                    right: `${depth * 40}%`,
                    zIndex: 3 - depth,
                    opacity: depth === 2 ? 0.9 : 1,
                  }}
                >
                  <div className="flex justify-center">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border-2 border-white shadow-md sm:h-16 sm:w-16">
                      <ProfileAvatar index={testimonialIndex} />
                    </div>
                  </div>

                  <div className="mt-3 border-t border-purple-100 pt-3 sm:mt-5 sm:pt-4">
                    <span
                      aria-hidden="true"
                      className="block text-3xl font-black leading-none text-purple-200 sm:text-4xl"
                    >
                      «
                    </span>
                    <p
                      key={`${activeIndex}-${depth}`}
                      className="mt-2 text-[10px] leading-6 text-gray-700 sm:text-sm sm:leading-7"
                    >
                      {testimonial.quote}
                    </p>
                  </div>
                </article>
              );
            })}
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-5">
            <div
              className="flex items-center justify-center gap-2"
              aria-label="انتخاب اسلاید"
            >
              {testimonials.map((item, index) => (
                <button
                  key={item.author}
                  type="button"
                  onClick={() => goTo(index)}
                  aria-label={`نمایش نظر ${index + 1}`}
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

          <p className="mt-7 text-center text-xs leading-7 text-gray-400">
            متن‌ها و تصاویر این بخش صرفاً نمونه‌های نمایشی هستند و به کاربران
            واقعی یا مشتریان تأییدشده توکپا تعلق ندارند.
          </p>
        </div>
      </div>
    </section>
  );
}