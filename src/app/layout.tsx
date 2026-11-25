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
  title: { default: 'ATMAN — Eksplorasi parfum', template: '%s · ATMAN' },
  description: 'Preview konsep visual parfum ATMAN dengan studi botol 3D.',
  robots: { index: false, follow: false },
  openGraph: { title: 'ATMAN — Eksplorasi parfum', description: 'Preview konsep galeri parfum ATMAN. Konten produk masih dummy.', locale: 'id_ID', type: 'website' },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id" data-scroll-behavior="smooth"><body id="top" className={montserrat.className}>{children}</body></html>;
}
