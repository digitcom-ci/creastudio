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
          bg: '#FAF8F6',
          surface: '#FFFFFF',
          border: '#EAE3DC',
          ink: '#1E1916',
          muted: '#6B625B',
          primary: '#EB7D3C',
          primaryHover: '#D66928',
          primarySoft: '#FFF4EC',
          accent: '#A61F1F',
          accentHover: '#8A1919',
          accentSoft: '#FDF2F2',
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
        card: '0 1px 3px 0 rgba(30, 25, 22, 0.05), 0 1px 2px -1px rgba(30, 25, 22, 0.04)',
        poster: '0 20px 45px -15px rgba(30, 25, 22, 0.18)',
      },
    },
  },
  plugins: [],
};

export default config;
