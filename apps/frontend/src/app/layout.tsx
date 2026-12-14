import type { Metadata, Viewport } from 'next';
import './globals.css';
import { vazirmatn, lalezar } from './fonts';

export const metadata: Metadata = {
  metadataBase: new URL('https://tookepa.ir'),
  title: {
    default: 'tookepa — مسیرت را بساز',
    template: '%s | tookepa',
  },
  description: 'پلتفرم استعدادیابی، مسیرسنجی و رشد فردی. تحلیل شکاف، نقشه ۹۰ روزه و بانک شغلی بومی برای دانش‌آموزان، صاحبان کسب‌وکار و سازمان‌ها.',
  keywords: ['استعدادیابی', 'مسیر شغلی', 'تحلیل شکاف', 'نقشه ۹۰ روزه', 'تست استعداد', 'انتخاب رشته', 'tookepa'],
  authors: [{ name: 'tookepa' }],
  creator: 'tookepa',
  openGraph: {
    type: 'website',
    locale: 'fa_IR',
    url: 'https://tookepa.ir',
    siteName: 'tookepa',
    title: 'tookepa — مسیرت را بساز',
    description: 'با تحلیل علمی استعداد و علاقه، شغل رؤیایی‌ات را پیدا کن و نقشه ۹۰ روزه دریافت کن.',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'tookepa' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'tookepa — مسیرت را بساز',
    description: 'با تحلیل علمی استعداد و علاقه، شغل رؤیایی‌ات را پیدا کن.',
    images: ['/og-image.png'],
  },
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
    },
  },
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'tookepa',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#82215d',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl" className={`${vazirmatn.variable} ${lalezar.variable}`}>
      <body className="min-h-screen bg-white font-sans text-gray-900">{children}</body>
    </html>
  );
}