import Link from 'next/link';
import { brandConstants, footerCopy, navCopy } from '@/content/copy';
import { contactWhatsappUrl, instagramUrl, showPreviewLabel } from '@/lib/site-config';

export function Header() {
  return <>
    <a href="#main" className="skip-link">Lewati ke konten</a>
    {showPreviewLabel && <div className="preview-notice">Visual konsep · Aroma pertama ATMAN masih dalam tahap pengembangan.</div>}
    <header className="site-header">
      <Link href="/" className="brand-link" aria-label="Beranda ATMAN">{brandConstants.brandName}</Link>
      <nav aria-label="Navigasi utama"><Link href={`/${navCopy.primaryHref}`}>{navCopy.primaryLabel} <span aria-hidden="true">↗</span></Link></nav>
    </header>
  </>;
}

export function Footer() {
  return <footer className="site-footer" id="brand">
    <div className="footer-top">
      <h2>{footerCopy.brand}.<br />{footerCopy.tagline}</h2>
      <div>
        <p>Eksplorasi konsep untuk aroma pertama ATMAN.</p>
        {showPreviewLabel && <p className="footer-note">Visual konsep.<br />Aroma pertama sedang dikembangkan.</p>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px 24px', marginTop: '14px' }}>
          {contactWhatsappUrl ? (
            <a
              href={contactWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-link"
            >
              {footerCopy.contactLabel} <span aria-hidden="true">↗</span>
            </a>
          ) : null}
          {instagramUrl ? (
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-link"
            >
              {footerCopy.instagramLabel} <span aria-hidden="true">↗</span>
            </a>
          ) : null}
          <a href="#top" className="text-link">Kembali ke atas <span aria-hidden="true">↑</span></a>
        </div>
      </div>
    </div>
    <div className="footer-wordmark" aria-hidden="true">ATMAN</div>
    <div className="footer-bottom">
      <span>{footerCopy.brand}</span>
      <span>{footerCopy.tagline}</span>
    </div>
  </footer>;
}
