import type { Metadata } from 'next';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { PricingPageContent } from '@/components/public/PricingPageContent';
import { getPublicPageMetadata } from '@/i18n/pageMetadata';

export async function generateMetadata(): Promise<Metadata> {
  return getPublicPageMetadata('pricing', '/pricing');
}

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <PricingPageContent />
      <Footer />
    </div>
  );
}
