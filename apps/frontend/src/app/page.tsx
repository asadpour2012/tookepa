import type { Metadata } from 'next';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { HeroSection } from '@/components/home/HeroSection';
import { FeaturesSection } from '@/components/home/FeaturesSection';
import { PlannerSuiteSection } from '@/components/home/PlannerSuiteSection';
import { HowItWorksSection } from '@/components/home/HowItWorksSection';
import { TestimonialsSection } from '@/components/home/TestimonialsSection';
import { CTASection } from '@/components/home/CTASection';
import { ScrollExperience } from '@/components/shared/ScrollExperience';

export const metadata: Metadata = {
  title: 'شبکه هوشمند رشد و ارتباط',
  description:
    'با ارزیابی علایق، ویژگی‌های شخصیتی و توانایی‌ها، مسیرهای شغلی متناسب را بررسی کن. ارزیابی اولیه و آشنایی با گزارش تحلیلی توکپا.',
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
      <ScrollExperience>
        <main style={{ overflowAnchor: 'none' }}>
          <HeroSection />
          <FeaturesSection />
          <PlannerSuiteSection />
          <HowItWorksSection />
          <TestimonialsSection />
          <CTASection />
        </main>
      </ScrollExperience>
      <Footer />
    </div>
  );
}
