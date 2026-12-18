import type { Metadata } from 'next';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { ContactPageContent } from '@/components/public/ContactPageContent';

export const metadata: Metadata = {
  title: 'تماس با ما | توکپا',
  description:
    'برای پرسش، پیشنهاد، پشتیبانی و همکاری با تیم توکپا از راه‌های ارتباطی رسمی با ما در ارتباط باشید.',
  alternates: {
    canonical: '/contact',
  },
  openGraph: {
    title: 'تماس با ما | توکپا',
    description: 'راه‌های ارتباط با تیم توکپا',
    url: 'https://tookepa.ir/contact',
    type: 'website',
  },
};

export default function ContactPage() {
  return (
    <>
      <Header />
      <ContactPageContent />
      <Footer />
    </>
  );
}
