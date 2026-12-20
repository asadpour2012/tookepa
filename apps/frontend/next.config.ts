import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  // PWA-ready: manifest در src/app/manifest.ts تعریف شده
  // HTTPS برای نصب PWA لازم است (یا localhost)
};

export default nextConfig;