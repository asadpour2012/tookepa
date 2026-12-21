import type { Metadata } from 'next';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { AboutPageContent } from '@/components/public/AboutPageContent';
import { getPublicPageMetadata } from '@/i18n/pageMetadata';

export async function generateMetadata(): Promise<Metadata> {
  return getPublicPageMetadata('about', '/about');
}

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <AboutPageContent />
      <Footer />
    </div>
  );
}
