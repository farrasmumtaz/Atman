import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { products, findProduct } from '@/lib/products';
import { Header, Footer } from '@/components/site-chrome';
import { ProductVisual } from '@/components/product-visual';
import { NotesExplorer } from '@/components/notes-explorer';

export function generateStaticParams() { return products.map(({ slug }) => ({ slug })); }
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const product = findProduct((await params).slug);
  return { title: product ? `${product.name} — Konsep parfum` : 'Produk tidak ditemukan', description: product ? `Preview dummy ${product.name}. ${product.description}` : undefined };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const product = findProduct((await params).slug);
  if (!product) notFound();
  return <><Header /><main id="main" className="detail-main">
    <Link href="/#koleksi" className="text-link back-link">← Kembali ke koleksi</Link>
    <section className="detail-hero">
      <div><h1>{product.name}</h1><p className="detail-mood">{product.mood}</p><p className="large-copy">{product.description}</p><a href="#detail-notes" className="button">Jelajahi notes <span aria-hidden="true">↓</span></a><p className="small-copy">Konsep dummy. Harga, ukuran, dan kanal pembelian belum ditetapkan.</p></div>
      <ProductVisual slug={product.slug} name={product.name} color={product.color} />
    </section>
    <section className="detail-story section-space"><h2>Di balik {product.name}.</h2><p>{product.story}</p></section>
    <section className="notes-section section-space" id="detail-notes"><div className="section-heading"><h2>Perjalanan aroma.</h2><p>Komposisi ilustratif,<br />bukan formula produk final.</p></div><NotesExplorer notes={product.notes} /></section>
  </main><Footer /></>;
}
