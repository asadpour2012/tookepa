'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { StarDetailPanel } from '@/components/ui/StarDetailPanel';

const ConstellationScene = dynamic(
  () => import('@/components/three/ConstellationScene').then((m) => m.ConstellationScene),
  { ssr: false }
);

export function HeroSection() {
  return (
    <section className="relative h-screen w-full overflow-hidden">
      <div className="absolute inset-0 z-0">
        <ConstellationScene />
      </div>
      <StarDetailPanel />
      <div className="relative z-10 h-full flex flex-col items-center justify-center text-center px-4 pointer-events-none">
        <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white drop-shadow-2xl">
          مسیرت را بساز
        </h1>
        <p className="mt-6 text-lg md:text-xl text-gray-200 max-w-2xl drop-shadow-lg">
          با تحلیل علمی استعداد و علاقه، شغل رؤیایی‌ات را پیدا کن و نقشه ۹۰ روزه برای رسیدن به آن دریافت کن.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-4 pointer-events-auto">
          <Link href="/register" className="px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-full text-lg font-semibold hover:opacity-90 transition shadow-lg shadow-purple-500/30">
            شروع رایگان
          </Link>
          <Link href="#features" className="px-8 py-4 bg-white/10 backdrop-blur-md text-white rounded-full text-lg font-semibold hover:bg-white/20 transition border border-white/20">
            بیشتر بدانید
          </Link>
        </div>
      </div>
    </section>
  );
}