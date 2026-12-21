import type { Metadata } from 'next';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { HeroSection } from '@/components/home/HeroSection';
import { FeaturesSection } from '@/components/home/FeaturesSection';
import { PlannerSuiteSection } from '@/components/home/PlannerSuiteSection';
import { HowItWorksSection } from '@/components/home/HowItWorksSection';
import { TestimonialsSection } from '@/components/home/TestimonialsSection';
import { CTASection } from '@/components/home/CTASection';


export const metadata: Metadata = {
  title: 'شبکه هوشمند رشد و ارتباط',
  description:
    'با ارزیابی علایق، ویژگی‌های شخصیتی و توانایی‌ها، مسیرهای تحصیلی و شغلی متناسب را بررسی کن. ارزیابی اولیه و گزارش تحلیلی توکپا به شناخت استعدادها و برنامه‌ریزی مسیر رشد کمک می‌کند.',
};

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': 'https://tookepa.ir/#organization',
      name: 'توکپا',
      alternateName: 'tookepa',
      url: 'https://tookepa.ir',
      logo: 'https://tookepa.ir/logo.png',
    },
    {
      '@type': 'WebSite',
      '@id': 'https://tookepa.ir/#website',
      name: 'توکپا',
      url: 'https://tookepa.ir',
      inLanguage: 'fa-IR',
      publisher: {
        '@id': 'https://tookepa.ir/#organization',
      },
    },
    {
      '@type': 'WebPage',
      '@id': 'https://tookepa.ir/#webpage',
      url: 'https://tookepa.ir',
      name: 'توکپا | شبکه هوشمند رشد و ارتباط',
      description:
        'با ارزیابی علایق، ویژگی‌های شخصیتی و توانایی‌ها، مسیرهای تحصیلی و شغلی متناسب را بررسی کن. ارزیابی اولیه و گزارش تحلیلی توکپا به شناخت استعدادها و برنامه‌ریزی مسیر رشد کمک می‌کند.',
      inLanguage: 'fa-IR',
      isPartOf: {
        '@id': 'https://tookepa.ir/#website',
      },
      about: {
        '@id': 'https://tookepa.ir/#organization',
      },
    },
  ],
};

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
        }}
      />
      <Header />
      <main style={{ overflowAnchor: 'none' }}>
        <HeroSection />
        <FeaturesSection />
        <PlannerSuiteSection />
        <HowItWorksSection />
        <TestimonialsSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
