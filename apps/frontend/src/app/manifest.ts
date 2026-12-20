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
      { src: '/icons/icon-192.svg', sizes: '192x192', type: 'image/svg+xml' },
      { src: '/icons/icon-512.svg', sizes: '512x512', type: 'image/svg+xml' },
      { src: '/icons/icon-512.svg', sizes: '512x512', type: 'image/svg+xml', purpose: 'maskable' },
    ],
  };
}