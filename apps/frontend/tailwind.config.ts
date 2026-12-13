import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: {
        vazir: ['var(--font-vazir)', 'sans-serif'],
      },
      colors: {
        brand: {
          primary: '#0ea5e9',
          secondary: '#0284c7',
          accent: '#f59e0b',
        },
      },
    },
  },
  plugins: [],
};

export default config;