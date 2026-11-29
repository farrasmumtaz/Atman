import Link from 'next/link';

export default function NotFound() {
  return <main className="not-found" id="main"><p>ATMAN</p><h1>Halaman tidak ditemukan.</h1><p>Kembali untuk mengenal konsep aroma pertama ATMAN.</p><Link className="button" href="/">Kembali ke ATMAN <span aria-hidden="true">↗</span></Link></main>;
}
