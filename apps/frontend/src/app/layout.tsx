import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import './globals.css';
import { ScrollExperience } from '@/components/shared/ScrollExperience';
import { AuthRedirectListener } from '@/components/shared/AuthRedirectListener';
import { LocaleProvider } from '@/i18n/LocaleProvider';

import {
  defaultLocale,
  getLocaleDirection,
  isLocale,
} from '@/i18n/config';
import { vazirmatn, lalezar } from './fonts';

export const metadata: Metadata = {
  metadataBase: new URL('https://tookepa.ir'),
  title: {
    default: 'توکپا | استعدادیابی و شناخت مسیر تحصیلی و شغلی',
    template: '%s | توکپا',
  },
  description:
    'با ارزیابی علایق، ویژگی‌های شخصیتی و توانایی‌ها، مسیرهای تحصیلی و شغلی متناسب را بررسی کن. ارزیابی اولیه و گزارش تحلیلی توکپا به شناخت استعدادها و برنامه‌ریزی مسیر رشد کمک می‌کند.',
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
  },
  twitter: {
    card: 'summary',
    title: 'توکپا | شبکه هوشمند رشد و ارتباط',
    description:
      'شناخت استعدادها و علایق، بررسی مسیرهای شغلی و برنامه‌ریزی برای قدم‌های بعدی.',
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
    icon: '/logo.png',
    apple: '/logo.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#28143f',
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const cookieStore = await cookies();
  const savedLocale = cookieStore.get('tookepa-locale')?.value;
  const locale =
    savedLocale && isLocale(savedLocale) ? savedLocale : defaultLocale;

  return (
    <html
      lang={locale}
      dir={getLocaleDirection(locale)}
      className={`${vazirmatn.variable} ${lalezar.variable}`}
    >
      <body className="min-h-screen bg-[#e0e3e8] font-sans text-gray-900">
        <LocaleProvider initialLocale={locale}>
          <AuthRedirectListener />
          <ScrollExperience>{children}</ScrollExperience>
        </LocaleProvider>
      </body>
    </html>
  );
}
