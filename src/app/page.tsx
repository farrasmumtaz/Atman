import Link from 'next/link';
import Image from 'next/image';
import { HeroExperience } from '@/components/preview/HeroExperience';
import { NotesController } from '@/components/preview/NotesController';
import { SignatureStory } from '@/components/preview/SignatureStory';
import { notesContent } from '@/lib/notes-data';
import { signatureStory } from '@/lib/story-data';
import { collection } from '@/lib/collection';
import './preview.css';

function BottleFallback() {
  return <svg viewBox="0 0 360 560" aria-hidden="true" className="preview-bottle-fallback">
    <path d="M148 113h64v46c0 15 14 27 41 42 18 11 27 27 27 51v213c0 31-15 48-46 48H126c-31 0-46-17-46-48V252c0-24 9-40 27-51 27-15 41-27 41-42z" fill="#d8c49f" stroke="#665843" strokeWidth="3" />
    <path d="M94 298h172v167c0 23-10 34-34 34H128c-24 0-34-11-34-34z" fill="#aa743e" opacity=".55" />
    <path d="M139 94h82v59h-82z" fill="#a8926a" /><rect x="116" y="41" width="128" height="85" rx="9" fill="#25231f" />
    <rect x="133" y="323" width="94" height="104" fill="#f2e9de" />
  </svg>;
}

export default function Home() {
  return <>
    <a className="skip-link" href="#main">Lewati ke konten</a>
    <header className="preview-header">
      <Link href="/" className="preview-brand" aria-label="ATMAN — halaman utama">ATMAN</Link>
      <span className="preview-badge">Preview • Concept</span>
      <nav aria-label="Navigasi utama"><a href="#koleksi">Koleksi <span aria-hidden="true">↗</span></a></nav>
    </header>
    <main id="main">
      <div className="preview-root">
      <HeroExperience fallback={<BottleFallback />} />
      <section className="preview-hero" aria-labelledby="preview-title">
        <div className="preview-intro"><p>Parfum buatan sendiri.<br />Sebuah studi tentang diri.</p><p>ATMAN<br />Signature concept</p></div>
        <h1 id="preview-title" className="preview-title">ATMAN</h1>
        <div className="preview-vignette" aria-hidden="true" />
        <div className="preview-bottom">
          <p>Parfum lokal.<br /><span>Preview • Concept</span></p>
          <a href="#koleksi" className="preview-cta">Jelajahi Koleksi <span aria-hidden="true">↗</span></a>
        </div>
      </section>
      <SignatureStory>
        <div className="preview-story-copy">
          <p className="preview-story-label">Preview • Concept</p>
          <h2 id="story-title" className="preview-story-heading">Cerita signature</h2>
          {signatureStory.map(line => <p className="preview-story-line" key={line}>{line}</p>)}
        </div>
      </SignatureStory>
      <section className="preview-notes" aria-labelledby="notes-title">
        <div className="preview-notes-heading">
          <p>{notesContent.label}</p>
          <h2 id="notes-title">{notesContent.title}</h2>
        </div>
        <NotesController label={notesContent.label} markers={notesContent.panels.map(note => note.marker)} models={notesContent.panels.map(note => note.model)}>
        {notesContent.panels.map(note => <article className="preview-note" key={note.marker}>
          <div className="preview-note-copy">
            <p className="preview-note-marker">{note.marker}</p>
            <h3>{note.title}</h3>
            <p>{note.description}</p>
          </div>
          <svg className="preview-note-art" viewBox="0 0 300 300" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
            {note.paths.map(path => <path key={path} d={path} />)}
          </svg>
        </article>)}
        </NotesController>
      </section>
      </div>
      <section id="koleksi" className="preview-collection" aria-labelledby="collection-title">
        <div className="preview-collection-heading">
          <p>Preview • Concept</p>
          <h2 id="collection-title">Koleksi</h2>
        </div>
        <div className="preview-collection-grid">
          {collection.map((item, index) => <article className="preview-collection-card" key={item.name}>
            <div className="preview-collection-art" aria-hidden="true">
              {index === 0 ? <Image src="/images/renders/atman-preview-bottle.webp" alt="" width={280} height={500} /> :
                <svg viewBox="0 0 200 270" fill="none">
                  <defs><linearGradient id={`bottle-${index}`} x1="0" y1="0" x2="0" y2="1"><stop stopColor={item.color} stopOpacity=".45" /><stop offset="1" stopColor={item.color} stopOpacity=".85" /></linearGradient></defs>
                  <path d="M78 67h44v22c0 7 5 10 19 15 12 4 17 10 17 24v95c0 16-6 23-22 23H64c-16 0-22-7-22-23v-95c0-14 5-20 17-24 14-5 19-8 19-15z" fill={`url(#bottle-${index})`} stroke="#756c60" strokeOpacity=".42" strokeWidth="1.5" />
                  <path d="M77 65h46v20H77z" fill="#b9a47e" /><path d="M70 21h60v46H70z" fill="#34312b" />
                  <path d="M66 157h68v43H66z" fill="#f2e9de" fillOpacity=".82" />
                </svg>}
            </div>
            <div className="preview-collection-meta"><span>{String(index + 1).padStart(2, '0')} / 03</span><span>{item.status}</span></div>
            <h3>{item.name}</h3>
            <p>{item.description}</p>
            {item.href && <Link href={item.href} className="preview-collection-link">Jelajahi detail &amp; notes 3D <span aria-hidden="true">↗</span></Link>}
          </article>)}
        </div>
      </section>
    </main>
    <footer className="preview-footer">
      <span className="preview-footer-brand">ATMAN</span>
      <span>Preview • Concept</span>
      <a href="#koleksi">Koleksi <span aria-hidden="true">↑</span></a>
    </footer>
  </>;
}
