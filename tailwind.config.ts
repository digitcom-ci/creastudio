import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/remotion/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        studio: {
          bg: '#F4F6F9',
          surface: '#FFFFFF',
          border: '#E2E8F0',
          ink: '#0F172A',
          muted: '#64748B',
          primary: '#2563EB',
          primaryHover: '#1D4ED8',
          success: '#059669',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-playfair)', 'Georgia', 'serif'],
        display: ['var(--font-montserrat)', 'system-ui', 'sans-serif'],
        modern: ['var(--font-dm-sans)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(15, 23, 42, 0.05), 0 1px 2px -1px rgba(15, 23, 42, 0.04)',
        poster: '0 20px 45px -15px rgba(15, 23, 42, 0.16)',
      },
    },
  },
  plugins: [],
};

export default config;
