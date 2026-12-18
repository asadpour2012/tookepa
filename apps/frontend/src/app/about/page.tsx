import type { Metadata } from 'next';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { AboutPageContent } from '@/components/public/AboutPageContent';

export const metadata: Metadata = {
  title: 'درباره ما | توکپا',
  description:
    'با توکپا آشنا شوید؛ بستری هوشمند برای شناخت استعدادها، توسعه توانمندی‌ها و ساختن مسیرهای بهتر برای رشد فردی، آموزشی و حرفه‌ای.',
  alternates: {
    canonical: '/about',
  },
  openGraph: {
    title: 'درباره توکپا',
    description:
      'توکپا؛ از شناخت استعدادها تا توسعه توانمندی‌ها و ایجاد فرصت‌های تازه برای رشد و همکاری.',
    url: 'https://tookepa.ir/about',
    type: 'website',
  },
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <AboutPageContent />
      <Footer />
    </div>
  );
}
