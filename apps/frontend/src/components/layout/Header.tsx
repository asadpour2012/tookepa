'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // تعیین شفافیت هدر بر اساس میزان اسکرول
      if (currentScrollY > 50) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }

      // تعیین نمایش/مخفی شدن هدر بر اساس جهت اسکرول
      if (currentScrollY > lastScrollY && currentScrollY > 100) {
        // اسکرول به پایین — مخفی شود
        setIsVisible(false);
      } else {
        // اسکرول به بالا — نمایش داده شود
        setIsVisible(true);
      }

      setLastScrollY(currentScrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY]);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isVisible ? 'translate-y-0' : '-translate-y-full'
      } ${
        isScrolled
          ? 'bg-black/80 backdrop-blur-xl border-b border-white/10 shadow-lg'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
            tookepa
          </span>
          <span className="text-xs text-gray-400 hidden sm:inline">مسیرت را بساز</span>
        </Link>

        <nav className="hidden md:flex items-center gap-8">
          <Link href="#features" className="text-gray-300 hover:text-white transition">ویژگی‌ها</Link>
          <Link href="#how-it-works" className="text-gray-300 hover:text-white transition">نحوه کار</Link>
          <Link href="/sample-report" className="text-gray-300 hover:text-white transition">نمونه گزارش</Link>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link href="/login" className="px-4 py-2 text-sm text-gray-300 hover:text-white transition">ورود</Link>
          <Link href="/register" className="px-5 py-2.5 text-sm bg-gradient-to-r from-purple-600 to-pink-600 rounded-full hover:opacity-90 transition shadow-lg shadow-purple-500/30">
            شروع رایگان
          </Link>
        </div>

        <button className="md:hidden text-white" onClick={() => setIsMenuOpen(!isMenuOpen)} aria-label="منو">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {isMenuOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {isMenuOpen && (
        <div className="md:hidden bg-black/95 border-t border-white/10 p-4">
          <nav className="flex flex-col gap-4">
            <Link href="#features" className="text-gray-300 hover:text-white" onClick={() => setIsMenuOpen(false)}>ویژگی‌ها</Link>
            <Link href="#how-it-works" className="text-gray-300 hover:text-white" onClick={() => setIsMenuOpen(false)}>نحوه کار</Link>
            <Link href="/sample-report" className="text-gray-300 hover:text-white" onClick={() => setIsMenuOpen(false)}>نمونه گزارش</Link>
            <Link href="/login" className="text-gray-300 hover:text-white" onClick={() => setIsMenuOpen(false)}>ورود</Link>
            <Link href="/register" className="px-4 py-2 text-center bg-gradient-to-r from-purple-600 to-pink-600 rounded-full" onClick={() => setIsMenuOpen(false)}>
              شروع رایگان
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}