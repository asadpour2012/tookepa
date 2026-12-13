import Link from 'next/link';
import { GalaxyWrapper } from './GalaxyWrapper';

export function HeroSection() {
  return (
    <section className="relative h-screen w-full overflow-hidden">
      <div className="absolute inset-0 z-0">
        <GalaxyWrapper />
      </div>

      <div className="relative z-10 h-full flex flex-col items-center justify-center text-center px-4">
        <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white drop-shadow-2xl">
          مسیرت را بساز
        </h1>
        <p className="mt-6 text-lg md:text-xl text-gray-200 max-w-2xl drop-shadow-lg">
          با تحلیل علمی استعداد و علاقه، شغل رؤیایی‌ات را پیدا کن و نقشه ۹۰ روزه برای رسیدن به آن دریافت کن.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-4">
          <Link
            href="/register"
            className="px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl text-lg font-semibold hover:opacity-90 transition shadow-lg shadow-purple-500/30"
          >
            شروع رایگان
          </Link>
          <Link
            href="#features"
            className="px-8 py-4 bg-white/10 backdrop-blur-md text-white rounded-xl text-lg font-semibold hover:bg-white/20 transition border border-white/20"
          >
            بیشتر بدانید
          </Link>
        </div>

        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
          <svg className="w-6 h-6 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
        </div>
      </div>
    </section>
  );
}