import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ScrollExperience } from '@/components/shared/ScrollExperience';
import { vazirmatn, lalezar } from './fonts';

export const metadata: Metadata = {
  metadataBase: new URL('https://tookepa.ir'),
  title: {
    default: 'توکپا | استعدادیابی و شناخت مسیر تحصیلی و شغلی',
    template: '%s | توکپا',
  },
  description:
    'توکپا بستری برای شناخت استعدادها و علایق و بررسی مسیرهای تحصیلی و شغلی است. نوجوانان ۱۵ تا ۱۸ سال می‌توانند ارزیابی اولیه را انجام دهند و با گزارش تحلیلی، مسیر رشد خود را آگاهانه‌تر بررسی کنند.',
  applicationName: 'توکپا',
  keywords: [
    'شبکه هوشمند رشد و ارتباط',
    'تست شخصیت شناسی شغلی',
    'شناخت استعداد',
    'شناخت علایق شغلی',
    'انتخاب رشته تحصیلی',
    'انتخاب شغل',
    'تحلیل شکاف مهارتی',
    'برنامه ریزی مسیر شغلی',
    'توکپا',
  ],
  authors: [{ name: 'توکپا' }],
  creator: 'توکپا',
  publisher: 'توکپا',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'fa_IR',
    url: 'https://tookepa.ir',
    siteName: 'توکپا',
    title: 'توکپا | شبکه هوشمند رشد و ارتباط',
    description:
      'با ارزیابی علایق و توانمندی‌ها، مسیرهای تحصیلی و شغلی متناسب با خودت را آگاهانه‌تر بررسی کن.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'توکپا؛ شبکه هوشمند رشد و ارتباط',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'توکپا | شبکه هوشمند رشد و ارتباط',
    description:
      'شناخت استعدادها و علایق، بررسی مسیرهای شغلی و برنامه‌ریزی برای قدم‌های بعدی.',
    images: ['/og-image.png'],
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
    title: 'توکپا',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#28143f',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl" className={`${vazirmatn.variable} ${lalezar.variable}`}>
      <body className="min-h-screen bg-white font-sans text-gray-900">
        <ScrollExperience>{children}</ScrollExperience>
      </body>
    </html>
  );
}
