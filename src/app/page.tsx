import Link from 'next/link';
import Image from 'next/image';
import { CraftCard } from '@/components/preview/CraftCard';
import { HeroExperience } from '@/components/preview/HeroExperience';
import { NotesController } from '@/components/preview/NotesController';
import { SignatureStory } from '@/components/preview/SignatureStory';
import {
  aboutCopy,
  brandConstants,
  collectionCopy,
  footerCopy,
  heroCopy,
  notesCopy,
} from '@/content/copy';
import { products, signature } from '@/content/products';
import {
  buildWhatsAppDiscoveryUrl,
  buildWhatsAppSampleUrl,
  buildWhatsAppUrl,
  showPreviewLabel,
} from '@/lib/site-config';
import './preview.css';

function BottleFallback() {
  return (
    <Image
      src={signature.image}
      alt=""
      width={280}
      height={500}
      sizes="(max-width: 767px) 220px, 280px"
      priority
      fetchPriority="high"
      className="preview-bottle-fallback"
    />
  );
}

export default function Home() {
  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="preview-header">
      <Link href="/" className="preview-brand" aria-label="ATMAN Home">{heroCopy.brand}</Link>
      {showPreviewLabel && <span className="preview-badge">{notesCopy.label}</span>}
      <nav aria-label="Primary navigation"><a href="#koleksi">{collectionCopy.heading} <span aria-hidden="true">↗</span></a></nav>
    </header>
    <main id="main">
      <div className="preview-root">
        <HeroExperience fallback={<BottleFallback />} />
        <section className="preview-hero" aria-labelledby="preview-title">
          <div className="preview-warm-glow" aria-hidden="true" />
          <div className="preview-grain" aria-hidden="true" />
          <div className="preview-intro">
            <p>{heroCopy.left}</p>
            <p>{heroCopy.right}</p>
          </div>
          <h1 id="preview-title" className="preview-title">{heroCopy.brand}</h1>
          <div className="preview-vignette" aria-hidden="true" />
          <div className="preview-bottom">
            <div className="preview-bottom-copy">
              <p className="preview-hero-headline">{heroCopy.headline}</p>
              <p className="preview-hero-specs">{signature.size} · {signature.priceLabel}</p>
              <ul className="preview-hero-chips" aria-label="Key scent notes">
                {heroCopy.chips.map((chip) => <li key={chip}>{chip}</li>)}
              </ul>
              <p className="preview-hero-sub">
                {heroCopy.bottom}
                {showPreviewLabel ? <><br /><span>{notesCopy.label}</span></> : null}
              </p>
            </div>
            <div className="preview-bottom-actions">
              <div className="preview-scroll-cue" aria-hidden="true">
                <span className="preview-scroll-line" />
                <span>{heroCopy.scrollCue}</span>
              </div>
              <a href="#koleksi" className="preview-cta">{heroCopy.cta} <span aria-hidden="true">↗</span></a>
            </div>
          </div>
        </section>
        <SignatureStory>
          <div className="preview-story-copy">
            <p className="preview-story-label">{showPreviewLabel ? notesCopy.label : aboutCopy.label}</p>
            <h2 id="story-title" className="preview-story-heading">{aboutCopy.heading}</h2>
            {aboutCopy.lines.map((line) => <p className="preview-story-line" key={line}>{line}</p>)}
            <p className="preview-story-meta">
              <span>{brandConstants.city}</span>
              <span>{aboutCopy.metaBadge}</span>
            </p>
          </div>
          <CraftCard
            image={aboutCopy.craftVisual.image}
            alt={aboutCopy.craftVisual.alt}
            caption={aboutCopy.craftVisual.caption}
          />
        </SignatureStory>
        <section className="preview-notes" aria-labelledby="notes-title">
          <div className="preview-notes-heading">
            {showPreviewLabel && <p>{notesCopy.label}</p>}
            <h2 id="notes-title">{notesCopy.title}</h2>
          </div>
          <NotesController label={showPreviewLabel ? notesCopy.label : ''} markers={notesCopy.panels.map((note) => note.marker)}>
            {notesCopy.panels.map((note) => (
              <article className="preview-note" key={note.marker}>
                <div className="preview-note-copy">
                  <span className="preview-note-numeral" aria-hidden="true">{note.numeral}</span>
                  <p className="preview-note-marker">{note.marker}</p>
                  <p className="preview-note-time">{note.timeRange}</p>
                  <h3>{note.title}</h3>
                  <ul className="preview-note-ingredients" aria-label={`Notes for ${note.title}`}>
                    {note.ingredients.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                  <p>{note.description}</p>
                </div>
                <svg className="preview-note-art" viewBox="0 0 300 300" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
                  {note.paths.map((path) => <path key={path} d={path} />)}
                </svg>
              </article>
            ))}
          </NotesController>
        </section>
      </div>
      <section id="koleksi" className="preview-collection" aria-labelledby="collection-title">
        <div className="preview-collection-heading">
          {showPreviewLabel && <p>{notesCopy.label}</p>}
          <h2 id="collection-title">{collectionCopy.heading}</h2>
        </div>
        <div className="preview-collection-grid">
          {products.map((item, index) => (
            <article className="preview-collection-card" key={item.slug}>
              <div className="preview-collection-art" style={{ backgroundColor: item.surface }} aria-hidden="true">
                <Image
                  src={item.image}
                  alt=""
                  width={280}
                  height={500}
                  sizes="(max-width: 767px) 80vw, 28vw"
                  loading="lazy"
                />
              </div>
              <div className="preview-collection-meta">
                <span>{String(index + 1).padStart(2, '0')} / 03</span>
                <span>{item.badge}</span>
              </div>
              <h3>{item.name}</h3>
              <p className="preview-collection-moment">{item.moment}</p>
              <p className="preview-collection-pricing">
                <span>{item.size}</span> · <strong>{item.priceLabel}</strong>
              </p>
              <div className="preview-collection-actions">
                <a
                  href={buildWhatsAppUrl(item.name, item.size, item.priceLabel)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="preview-wa-cta"
                >
                  {collectionCopy.primaryCta} <span aria-hidden="true">↗</span>
                </a>
                <a
                  href={buildWhatsAppSampleUrl(item.name, brandConstants.sampleSize, item.samplePriceLabel)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="preview-sample-cta"
                >
                  {collectionCopy.sampleCta}
                </a>
                <Link href={`/products/${item.slug}`} className="preview-collection-link">{collectionCopy.detailCta} <span aria-hidden="true">↗</span></Link>
              </div>
            </article>
          ))}
        </div>
        <aside className="preview-discovery-set" aria-label={collectionCopy.discoverySet.title}>
          <div className="preview-discovery-copy">
            <h3>{collectionCopy.discoverySet.title}</h3>
            <p>{collectionCopy.discoverySet.description}</p>
          </div>
          <div className="preview-discovery-action">
            <span className="preview-discovery-price">{collectionCopy.discoverySet.priceLabel}</span>
            <a
              href={buildWhatsAppDiscoveryUrl(collectionCopy.discoverySet.title, collectionCopy.discoverySet.priceLabel)}
              target="_blank"
              rel="noopener noreferrer"
              className="preview-wa-cta"
            >
              {collectionCopy.discoverySet.cta} <span aria-hidden="true">↗</span>
            </a>
          </div>
        </aside>
      </section>
    </main>
    <footer className="preview-footer">
      <div className="preview-footer-left">
        <span className="preview-footer-brand">{footerCopy.brand}</span>
        <p className="preview-footer-meta">{footerCopy.craftNote} · {footerCopy.city}</p>
        {showPreviewLabel && <span className="preview-footer-flag">{notesCopy.label}</span>}
      </div>
      <nav className="preview-footer-links" aria-label="Official ATMAN channels">
        <a
          href={buildWhatsAppUrl(signature.name, signature.size, signature.priceLabel)}
          target="_blank"
          rel="noopener noreferrer"
        >
          {footerCopy.whatsappLabel} <span aria-hidden="true">↗</span>
        </a>
        <a
          href={brandConstants.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          {footerCopy.instagramLabel} <span aria-hidden="true">↗</span>
        </a>
        <a href="#koleksi">{footerCopy.backToCollectionLabel} <span aria-hidden="true">↑</span></a>
      </nav>
    </footer>
  </>;
}
