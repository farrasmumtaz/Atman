import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';

const montserrat = localFont({
  src: [
    { path: '../../node_modules/@fontsource/montserrat/files/montserrat-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../../node_modules/@fontsource/montserrat/files/montserrat-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: '../../node_modules/@fontsource/montserrat/files/montserrat-latin-600-normal.woff2', weight: '600', style: 'normal' },
  ],
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: 'ATMAN · A quiet presence', template: '%s · ATMAN' },
  description: 'Independent local perfumery from Bandung, crafting clean, warm, and quiet citrus woody fragrances in house.',
  robots: { index: true, follow: true },
  openGraph: {
    title: 'ATMAN · A quiet presence',
    description: 'Independent local perfumery from Bandung, crafting clean, warm, and quiet citrus woody fragrances in house.',
    locale: 'en_US',
    type: 'website',
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" data-scroll-behavior="smooth"><body id="top" className={montserrat.className}>{children}</body></html>;
}
