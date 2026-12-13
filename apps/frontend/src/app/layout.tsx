import type { Metadata, Viewport } from 'next';
import { vazirMatn } from 'next-persian-fonts/vazirmatn';
import './globals.css';

// P140: Liquid Glass — bg-black + font-vazir (MotionSites style)
export const metadata: Metadata = {
  title: 'tookepa — تست نگیر، مسیرت را بساز',
  description: 'پلتفرم استعدادیابی و مسیرسنجی برای کودکان، نوجوانان و جوانان',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'tookepa',
    statusBarStyle: 'black-translucent',
  },
};

export const viewport: Viewport = {
  themeColor: '#000000',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl" className={vazirMatn.variable}>
      <body className="min-h-screen bg-black font-vazir text-white">{children}</body>
    </html>
  );
}