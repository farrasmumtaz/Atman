import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { products, findProduct } from '@/lib/products';
import { buildWhatsAppUrl, showPreviewLabel } from '@/lib/site-config';
import { Header, Footer } from '@/components/site-chrome';
import { ProductVisual } from '@/components/product-visual';
import { NotesExplorer } from '@/components/notes-explorer';

export function generateStaticParams() { return products.map(({ slug }) => ({ slug })); }
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const product = findProduct((await params).slug);
  return { title: product ? `${product.name} · ATMAN Perfume` : 'Product not found', description: product ? `${product.name}. ${product.description}` : undefined };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const product = findProduct((await params).slug);
  if (!product) notFound();
  const waHref = buildWhatsAppUrl(product.name, product.size, product.priceLabel);
  return <><Header /><main id="main" className="detail-main">
    <Link href="/#koleksi" className="text-link back-link">← Back to collection</Link>
    <section className="detail-hero">
      <div>
        <h1>{product.name}</h1>
        <p className="detail-mood">{product.mood}</p>
        <p className="large-copy">{product.description}</p>
        <p className="detail-price">{product.size} · {product.priceLabel}</p>
        <div className="detail-actions">
          <a href={waHref} target="_blank" rel="noopener noreferrer" className="button">Order via WhatsApp <span aria-hidden="true">↗</span></a>
          <a href="#detail-notes" className="text-link">Explore notes <span aria-hidden="true">↓</span></a>
        </div>
        {showPreviewLabel && <p className="small-copy">Concept preview. Final pricing, sizing, and retail channels are subject to confirmation.</p>}
      </div>
      <ProductVisual image={product.detailImage} name={product.name} color={product.color} />
    </section>
    <section className="detail-story section-space"><h2>Behind {product.name}.</h2><p>{product.story}</p></section>
    <section className="notes-section section-space" id="detail-notes"><div className="section-heading"><h2>Scent journey.</h2><p>Illustrative composition,<br />not a final production formula.</p></div><NotesExplorer notes={product.notes} /></section>
  </main><Footer /></>;
}
