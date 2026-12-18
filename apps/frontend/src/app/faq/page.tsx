import type { Metadata } from 'next';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { FAQPageContent } from '@/components/public/FAQPageContent';
import { getPublicPageMetadata } from '@/i18n/pageMetadata';

export async function generateMetadata(): Promise<Metadata> {
  return getPublicPageMetadata('faq', '/faq');
}

export default function FAQPage() {
  return (
    <>
      <Header />
      <FAQPageContent />
      <Footer />
    </>
  );
}
