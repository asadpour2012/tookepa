import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'tookepa — شبکه هوشمند رشد و ارتباط',
    short_name: 'tookepa',
    description: 'پلتفرم استعدادیابی، مسیرسنجی و رشد فردی',
    start_url: '/',
    display: 'standalone',
    background_color: '#82215d',
    theme_color: '#82215d',
    orientation: 'portrait',
    icons: [
      { src: '/icon-192x192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512x512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}