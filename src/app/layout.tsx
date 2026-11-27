import type { Metadata } from 'next';
import { Inter, Playfair_Display, Montserrat, DM_Sans } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
});

const montserrat = Montserrat({
  subsets: ['latin'],
  variable: '--font-montserrat',
  weight: ['600', '700', '800', '900'],
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  weight: ['500', '700', '800'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'CREA Studio — Générateur d’Affiches & Stories Motion fidèles à votre DA',
  description:
    'Importez la Direction Artistique de votre entreprise et générez instantanément des affiches publicitaires HD et Stories Motion Design 100% conformes à votre charte.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${inter.variable} ${playfair.variable} ${montserrat.variable} ${dmSans.variable}`}
    >
      <body className="min-h-screen bg-studio-bg font-sans text-studio-ink">
        {children}
      </body>
    </html>
  );
}
