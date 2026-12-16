import { Vazirmatn, Lalezar } from 'next/font/google';

export const vazirmatn = Vazirmatn({
  subsets: ['arabic', 'latin'],
  display: 'swap',
  variable: '--font-vazirmatn',
  preload: true,
});

export const lalezar = Lalezar({
  subsets: ['arabic', 'latin'],
  weight: '400',
  display: 'swap',
  variable: '--font-lalezar',
  preload: true,
});