import type { Metadata } from 'next';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { ContactPageContent } from '@/components/public/ContactPageContent';
import { getPublicPageMetadata } from '@/i18n/pageMetadata';

export async function generateMetadata(): Promise<Metadata> {
  return getPublicPageMetadata('contact', '/contact');
}

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <ContactPageContent />
      <Footer />
    </div>
  );
}
