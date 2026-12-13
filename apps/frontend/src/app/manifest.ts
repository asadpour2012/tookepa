import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'tookepa — تست نگیر، مسیرت را بساز',
    short_name: 'tookepa',
    description: 'پلتفرم استعدادیابی و مسیرسنجی',
    start_url: '/',
    display: 'standalone',
    background_color: '#f9fafb',
    theme_color: '#0ea5e9',
    dir: 'rtl',
    lang: 'fa',
    orientation: 'portrait',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}