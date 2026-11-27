import Link from 'next/link';
import { brandConstants, footerCopy } from '@/content/copy';
import { buildWhatsAppUrl, showPreviewLabel } from '@/lib/site-config';

export function Header() {
  return <>
    <a href="#main" className="skip-link">Lewati ke konten</a>
    {showPreviewLabel && <div className="preview-notice">Preview • Concept · Nama, aroma, dan visual produk adalah dummy.</div>}
    <header className="site-header">
      <Link href="/" className="brand-link" aria-label="ATMAN — halaman utama">ATMAN</Link>
      <nav aria-label="Navigasi utama"><Link href="/#koleksi">Koleksi <span aria-hidden="true">↗</span></Link></nav>
    </header>
  </>;
}

export function Footer() {
  return <footer className="site-footer" id="brand">
    <div className="footer-top">
      <h2>Ruang untuk<br />menjadi diri.</h2>
      <div>
        <p>{footerCopy.craftNote} di {footerCopy.city}.</p>
        {showPreviewLabel && <p className="footer-note">Preview eksplorasi visual.<br />Belum tersedia untuk pembelian.</p>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px 24px', marginTop: '14px' }}>
          <a
            href={buildWhatsAppUrl(brandConstants.brandName, brandConstants.defaultSize, brandConstants.defaultPrice)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link"
          >
            {footerCopy.whatsappLabel} <span aria-hidden="true">↗</span>
          </a>
          <a
            href={brandConstants.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link"
          >
            {footerCopy.instagramLabel} <span aria-hidden="true">↗</span>
          </a>
          <a href="#top" className="text-link">Kembali ke atas <span aria-hidden="true">↑</span></a>
        </div>
      </div>
    </div>
    <div className="footer-wordmark" aria-hidden="true">ATMAN</div>
    <div className="footer-bottom">
      <span>{showPreviewLabel ? 'ATMAN · Concept fragrance' : `ATMAN · ${footerCopy.city}`}</span>
      <span>{footerCopy.craftNote}.</span>
    </div>
  </footer>;
}
