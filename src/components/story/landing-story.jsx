'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Component, useCallback, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { Header } from '@/components/site-chrome';
import { BottleArt } from '@/components/bottle-art';
import { BotanicalArt } from '@/components/botanical-art';
import { products, signature } from '@/lib/products';
import { storyProgressAtScroll } from '@/lib/story-motion';

const Scene = dynamic(() => import('./story-scene'), { ssr: false });
const noteIds = ['notes', 'notes-flower', 'notes-wood'];
const noteNames = ['Citrus', 'Floral', 'Woody'];

class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function LandingStory() {
  const root = useRef(null);
  const meter = useRef(null);

  const motion = useRef({ progress: 0, paused: false });
  const [preferences, setPreferences] = useState({ loaded: false, reduced: false, mobile: false });
  const [staticMode, setStaticMode] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const quiet = preferences.reduced || staticMode;
  const onReady = useCallback(() => setReady(true), []);
  const onFailure = useCallback(() => setFailed(true), []);

  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const mobile = matchMedia('(max-width: 767px), (pointer: coarse)');
    const update = () => setPreferences({ loaded: true, reduced: reduced.matches, mobile: mobile.matches });
    const queries = [reduced, mobile];
    update(); queries.forEach((query) => query.addEventListener('change', update));
    return () => queries.forEach((query) => query.removeEventListener('change', update));
  }, []);

  useEffect(() => {
    if (!preferences.loaded || quiet) return;
    gsap.registerPlugin(ScrollTrigger);
    const context = gsap.context(() => {
      let offsets = [];
      const measure = () => {
        const top = (selector) => root.current.querySelector(selector).getBoundingClientRect().top + window.scrollY;
        const detail = root.current.querySelector('#detail');
        offsets = [top('#signature'), top('#notes-citrus'), top('#notes-flower'), top('#notes-wood'), top('#detail'), top('#detail') + detail.offsetHeight / 2, top('#collection')];
      };
      const update = (self) => {
        motion.current.progress = storyProgressAtScroll(self.scroll(), offsets);
        if (meter.current) {
          meter.current.style.transform = `scaleX(${self.progress})`;
          meter.current.setAttribute('aria-valuenow', String(Math.round(self.progress * 100)));
        }
      };
      ScrollTrigger.create({
        trigger: root.current, start: 'top top', end: 'bottom bottom',
        onUpdate: update,
        onRefresh: (self) => { measure(); update(self); },
      });
      root.current.querySelectorAll('.story-detail-copy').forEach((copy) => {
        gsap.from(copy.children, { y: 25, stagger: .06, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: copy, start: 'top 92%', once: true }, clearProps: 'transform' });
      });
    }, root);
    const resize = new ResizeObserver(() => ScrollTrigger.refresh());
    resize.observe(root.current);
    ScrollTrigger.refresh();
    return () => {
      resize.disconnect();
      context.revert();
    };
  }, [preferences.loaded, preferences.mobile, quiet]);

  return <div ref={root} className={`story-page${quiet ? ' story-static' : ''}${preferences.mobile ? ' story-mobile' : ''}`}>
    <div className="story-canvas" aria-hidden="true" style={{ position: 'fixed', inset: 0, height: '100svh', pointerEvents: 'none' }}>
      {(!ready || quiet || failed) && <div className="story-fallback"><BottleArt /></div>}
      {preferences.loaded && !quiet && !failed && <SceneBoundary onFailure={onFailure}><Scene eventSource={root} motion={motion} mobile={preferences.mobile} onReady={onReady} onFailure={onFailure} /></SceneBoundary>}
    </div>
    <Header />
    <main id="main" className="story-main">
      <section className="story-section story-hero" id="signature" aria-labelledby="story-title">
        <h1 id="story-title" className="story-wordmark">ATMAN</h1>
        <div className="story-hero-intro"><p>Parfum buatan sendiri.<br />Sebuah studi tentang diri.</p><p>Signature concept<br />Citrus · Floral · Woody</p></div>
        <div className="story-hero-bottom"><p>Aroma yang terasa<br />seperti diri sendiri.</p><a className="text-link" href="#notes">Scroll untuk menjelajah <span aria-hidden="true">↓</span></a></div>
      </section>

      <div id="notes" className="notes-journey">

      {signature.notes.map((note, i) => <section key={note.layer} id={i ? noteIds[i] : 'notes-citrus'} className={`story-note story-note-${note.art}`} aria-labelledby={`heading-${note.art}`}>
        <div className="note-card">
        <figure className="note-art"><BotanicalArt kind={note.art} /><figcaption>{noteNames[i]} / Ilustrasi konsep</figcaption></figure>
        <div className="story-copy">
          <div className="note-heading">
          <div className="note-context"><span>{note.layer}</span><span>0{i + 1} / 03</span></div>
          <h2 id={`heading-${note.art}`}>{note.ingredients.split(' · ').map((ingredient) => <span key={ingredient}>{ingredient}{' '}</span>)}</h2>
          </div>
          <p className="note-description">{note.description}</p>
          <nav className="note-navigation" aria-label={`Jelajahi lapisan dari ${note.layer}`}>
            {signature.notes.map((layer, index) => <a key={layer.layer} href={`#${index ? noteIds[index] : 'notes-citrus'}`} aria-current={i === index ? 'location' : undefined}>{['Top', 'Middle', 'Base'][index]}</a>)}
            <a href={i === 2 ? '#detail' : `#${noteIds[i + 1]}`} className="note-next" aria-label={i === 2 ? 'Lanjut ke detail botol' : `Lanjut ke ${signature.notes[i + 1].layer}`}><span aria-hidden="true">{i === 2 ? '↓' : '→'}</span></a>
          </nav>
          <p className="story-caption">Komposisi konsep · Belum formula final.</p>
        </div></div>
      </section>)}
      </div>

      <section className="story-section story-detail copy-left" id="detail" aria-labelledby="detail-title">
        <div className="story-copy story-detail-copy"><h2 id="detail-title">Lebih dekat.</h2><p className="story-lead">Satu titik temu.</p><p>{signature.story}</p><Link href="/products/atman" className="text-link">Lihat konsep ATMAN <span aria-hidden="true">↗</span></Link><p className="story-caption">Studi botol dan cerita ilustratif.<br />Kemasan asli belum ditetapkan.</p></div>
      </section>

      <section className="story-section story-closing" id="collection" aria-labelledby="closing-title">
        <div className="story-closing-heading"><h2 id="closing-title">Temukan karaktermu.</h2><p>Perjalanan aroma dimulai dari rasa ingin tahu.</p></div>
        <div className="story-closing-bottom"><div className="story-collection"><p>Jelajahi konsep lainnya</p><div>{products.slice(1).map((product) => <Link href={`/products/${product.slug}`} key={product.slug}><span>{product.name}</span><span>{product.mood}</span><span aria-hidden="true">↗</span></Link>)}</div></div><p className="story-caption">Semua produk masih konsep dummy.<br />Belum tersedia untuk pembelian.</p><a className="text-link" href="#top">Kembali ke awal <span aria-hidden="true">↑</span></a></div>
      </section>
    </main>
    <div className="story-ui"><button type="button" onClick={() => setStaticMode(!staticMode)} aria-pressed={quiet} disabled={preferences.reduced} title={preferences.reduced ? 'Mengikuti pengaturan pengurangan gerak perangkat' : undefined}>{staticMode && !preferences.reduced ? 'Aktifkan 3D' : 'Mode statis'}</button></div>
    {!quiet && <div className="story-progress-track" aria-hidden="true"><div className="story-progress" ref={meter} role="progressbar" aria-label="Progres cerita" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} /></div>}
  </div>;
}
