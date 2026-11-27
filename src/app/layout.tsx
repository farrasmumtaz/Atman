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
  title: { default: 'ATMAN — Wangi yang tidak berisik', template: '%s · ATMAN' },
  description: 'Parfum lokal diracik sendiri dengan komposisi citrus-woody yang bersih, hangat, dan elegan.',
  robots: { index: true, follow: true },
  openGraph: {
    title: 'ATMAN — Wangi yang tidak berisik',
    description: 'Parfum lokal diracik sendiri dengan komposisi citrus-woody yang bersih, hangat, dan elegan.',
    locale: 'id_ID',
    type: 'website',
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id" data-scroll-behavior="smooth"><body id="top" className={montserrat.className}>{children}</body></html>;
}
