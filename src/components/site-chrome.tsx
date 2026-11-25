import Link from 'next/link';

export function Header() {
  return <>
    <a href="#main" className="skip-link">Lewati ke konten</a>
    <div className="preview-notice">Preview • Concept · Nama, aroma, dan visual produk adalah dummy.</div>
    <header className="site-header">
      <Link href="/" className="brand-link" aria-label="ATMAN — halaman utama">ATMAN</Link>
      <nav aria-label="Navigasi utama"><Link href="/#koleksi">Koleksi <span aria-hidden="true">↗</span></Link></nav>
    </header>
  </>;
}

export function Footer() {
  return <footer className="site-footer" id="brand">
    <div className="footer-top"><h2>Ruang untuk<br />menjadi diri.</h2><div><p>ATMAN adalah brand parfum buatan sendiri untuk pembeli lokal.</p><p className="footer-note">Preview eksplorasi visual.<br />Belum tersedia untuk pembelian.</p><a href="#top" className="text-link">Kembali ke atas <span aria-hidden="true">↑</span></a></div></div>
    <div className="footer-wordmark" aria-hidden="true">ATMAN</div>
    <div className="footer-bottom"><span>ATMAN · Concept fragrance</span><span>Dirancang untuk dikenali.</span></div>
  </footer>;
}
