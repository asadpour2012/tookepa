import type { Metadata, Viewport } from 'next';
import { vazirMatn } from 'next-persian-fonts/vazirmatn';
import './globals.css';

export const metadata: Metadata = {
  title: 'tookepa — تست نگیر، مسیرت را بساز',
  description: 'پلتفرم استعدادیابی و مسیرسنجی برای کودکان، نوجوانان و جوانان',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'tookepa',
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  themeColor: '#0ea5e9',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl" className={vazirMatn.variable}>
      <body className="min-h-screen bg-gray-50 font-vazir">{children}</body>
    </html>
  );
}