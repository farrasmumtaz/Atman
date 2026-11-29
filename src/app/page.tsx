import Link from 'next/link';
import Image from 'next/image';
import { CraftCard } from '@/components/preview/CraftCard';
import { HeroExperience } from '@/components/preview/HeroExperience';
import { NotesController } from '@/components/preview/NotesController';
import { SignatureStory } from '@/components/preview/SignatureStory';
import {
  aboutCopy,
  collectionCopy,
  footerCopy,
  heroCopy,
  navCopy,
  notesCopy,
} from '@/content/copy';
import { signature } from '@/content/products';
import {
  contactWhatsappUrl,
  instagramUrl,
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
    <a className="skip-link" href="#main">Lewati ke konten</a>
    <header className="preview-header">
      <Link href="/" className="preview-brand" aria-label="Beranda ATMAN">{heroCopy.brand}</Link>
      {showPreviewLabel && <span className="preview-badge">{notesCopy.label}</span>}
      <nav aria-label="Navigasi utama">
        <a href={navCopy.primaryHref}>{navCopy.primaryLabel} <span aria-hidden="true">↗</span></a>
      </nav>
    </header>
    <main id="main">
      <div className="preview-root">
        <HeroExperience fallback={<BottleFallback />} />
        <section className="preview-hero" aria-labelledby="preview-title">
          <div className="preview-warm-glow" aria-hidden="true" />
          <div className="preview-grain" aria-hidden="true" />
          <div className="preview-intro">
            <p>{heroCopy.leftLines[0]}<br />{heroCopy.leftLines[1]}</p>
            <p>{heroCopy.right}</p>
          </div>
          <h1 id="preview-title" className="preview-title">{heroCopy.brand}</h1>
          <div className="preview-vignette" aria-hidden="true" />
          <div className="preview-bottom">
            <div className="preview-bottom-copy">
              <p className="preview-hero-headline">{heroCopy.headline}</p>
              <p className="preview-hero-sub">
                {heroCopy.description}
                {showPreviewLabel ? <><br /><span>{notesCopy.label}</span></> : null}
              </p>
              <ul className="preview-hero-chips" aria-label="Karakter aroma utama">
                {heroCopy.chips.map((chip) => <li key={chip}>{chip}</li>)}
              </ul>
              <p className="preview-hero-status">{heroCopy.status}</p>
            </div>
            <div className="preview-bottom-actions">
              <div className="preview-scroll-cue" aria-hidden="true">
                <span className="preview-scroll-line" />
                <span>{heroCopy.scrollCue}</span>
              </div>
              <a href={navCopy.primaryHref} className="preview-cta">{heroCopy.cta} <span aria-hidden="true">↗</span></a>
            </div>
          </div>
        </section>
        <SignatureStory>
          <div className="preview-story-copy">
            <p className="preview-story-label">{showPreviewLabel ? notesCopy.label : aboutCopy.label}</p>
            <h2 id="story-title" className="preview-story-heading">{aboutCopy.heading}</h2>
            {aboutCopy.lines.map((line, index) => (
              <p
                className={
                  index === aboutCopy.lines.length - 1
                    ? 'preview-story-line preview-story-line--emphasis'
                    : 'preview-story-line'
                }
                key={line}
              >
                {line}
              </p>
            ))}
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
            <p className="preview-notes-subtitle">{notesCopy.subtitle}</p>
          </div>
          <NotesController label={showPreviewLabel ? notesCopy.label : ''} markers={notesCopy.panels.map((note) => note.marker)}>
            {notesCopy.panels.map((note) => (
              <article className="preview-note" key={note.marker}>
                <div className="preview-note-copy">
                  <span className="preview-note-numeral" aria-hidden="true">{note.numeral}</span>
                  <p className="preview-note-marker">{note.marker}</p>
                  <h3>{note.title}</h3>
                  <p className="preview-note-tags">{note.tags}</p>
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
      <section id="aroma-pertama" className="preview-collection" aria-labelledby="collection-title">
        <div className="preview-collection-heading">
          {showPreviewLabel && <p>{notesCopy.label}</p>}
          <h2 id="collection-title">{collectionCopy.heading}</h2>
        </div>
        <article className="preview-collection-feature">
          <figure className="preview-collection-visual">
            <div className="preview-collection-art" style={{ backgroundColor: signature.surface }}>
              <Image
                src={signature.image}
                alt={`Visual konsep botol ${signature.name} ${signature.subtitle}`}
                width={280}
                height={500}
                sizes="(max-width: 767px) 84vw, 38vw"
                loading="lazy"
              />
            </div>
            <figcaption className="preview-concept-tag">{collectionCopy.conceptCaption}</figcaption>
          </figure>
          <div className="preview-collection-details">
            <p className="preview-collection-subtitle">{signature.subtitle}</p>
            <h3>{signature.name}</h3>
            <p className="preview-collection-desc">{signature.description}</p>
            <p className="preview-collection-status">{signature.developmentStatus}</p>
            {contactWhatsappUrl ? (
              <div className="preview-collection-actions">
                <a
                  href={contactWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="preview-wa-cta"
                >
                  {collectionCopy.contactCta} <span aria-hidden="true">↗</span>
                </a>
              </div>
            ) : null}
          </div>
        </article>
      </section>
    </main>
    <footer className="preview-footer">
      <div className="preview-footer-left">
        <span className="preview-footer-brand">{footerCopy.brand}</span>
        <p className="preview-footer-meta">{footerCopy.tagline}</p>
        {showPreviewLabel && <span className="preview-footer-flag">{notesCopy.label}</span>}
      </div>
      <nav className="preview-footer-links" aria-label="Navigasi footer">
        {contactWhatsappUrl ? (
          <a
            href={contactWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {footerCopy.contactLabel} <span aria-hidden="true">↗</span>
          </a>
        ) : null}
        {instagramUrl ? (
          <a
            href={instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {footerCopy.instagramLabel} <span aria-hidden="true">↗</span>
          </a>
        ) : null}
        <a href={navCopy.primaryHref}>{footerCopy.backToProductLabel} <span aria-hidden="true">↑</span></a>
      </nav>
    </footer>
  </>;
}
