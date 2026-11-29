import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { products, findProduct } from '@/lib/products';
import { contactWhatsappUrl, showPreviewLabel } from '@/lib/site-config';
import { Header, Footer } from '@/components/site-chrome';
import { ProductVisual } from '@/components/product-visual';
import { NotesExplorer } from '@/components/notes-explorer';

export function generateStaticParams() { return products.map(({ slug }) => ({ slug })); }
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const product = findProduct((await params).slug);
  return {
    title: product ? `${product.name} · ${product.subtitle}` : 'Halaman tidak ditemukan',
    description: product ? `${product.name} ${product.subtitle}. ${product.description}` : undefined,
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const product = findProduct((await params).slug);
  if (!product) notFound();
  return <><Header /><main id="main" className="detail-main">
    <Link href="/#aroma-pertama" className="text-link back-link">← Kembali ke aroma pertama</Link>
    <section className="detail-hero">
      <div>
        <p className="detail-subtitle">{product.subtitle}</p>
        <h1>{product.name}</h1>
        <p className="detail-mood">{product.mood}</p>
        <p className="large-copy">{product.description}</p>
        <p className="detail-price">{product.developmentStatus}</p>
        <div className="detail-actions">
          {contactWhatsappUrl ? (
            <a href={contactWhatsappUrl} target="_blank" rel="noopener noreferrer" className="button">Hubungi ATMAN <span aria-hidden="true">↗</span></a>
          ) : null}
          <a href="#detail-notes" className="text-link">Kenali karakternya <span aria-hidden="true">↓</span></a>
        </div>
        {showPreviewLabel && <p className="small-copy">Visual konsep. Spesifikasi dan komposisi final masih dalam tahap pengembangan.</p>}
      </div>
      <ProductVisual image={product.detailImage} name={product.name} color={product.color} />
    </section>
    <section className="detail-story section-space">
      <h2>Tentang {product.name}.</h2>
      <div>{product.storyLines.map((line) => <p key={line}>{line}</p>)}</div>
    </section>
    <section className="notes-section section-space" id="detail-notes">
      <div className="section-heading">
        <h2>Kenali karakternya.</h2>
        <p>Tiga karakter yang menjadi arah pengembangan aroma pertama ATMAN.</p>
      </div>
      <NotesExplorer notes={product.notes} />
    </section>
  </main><Footer /></>;
}
