'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { previewScroll } from './scroll-controller';

const Notes3D = dynamic(() => import('./PreviewNotes3D').then((module) => module.PreviewNotes3D), { ssr: false });

export const notesProgress = { value: 0 };

export function NotesController({ children, label, markers, models }: { children: ReactNode; label: string; markers: readonly string[]; models?: readonly string[] }) {
  const root = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [notes3dReady, setNotes3dReady] = useState(false);
  const [notes3dFailed, setNotes3dFailed] = useState(false);
  const handleReady = useCallback(() => setNotes3dReady(true), []);
  const handleFailure = useCallback(() => setNotes3dFailed(true), []);

  useEffect(() => {
    const container = root.current;
    if (!container) return;
    const pin = container.querySelector<HTMLElement>('.preview-notes-pin');
    const panels = Array.from(container.querySelectorAll<HTMLElement>('.preview-note'));
    const links = Array.from(container.querySelectorAll<HTMLAnchorElement>('.preview-notes-indicators a'));
    const targets = Array.from(container.querySelectorAll<HTMLElement>('.preview-notes-target'));
    if (!pin || panels.length !== markers.length) return;

    const historyState = window.history.state ?? {};
    const entryId = typeof historyState.__atmanEntry === 'string' ? historyState.__atmanEntry : crypto.randomUUID();
    if (!historyState.__atmanEntry) window.history.replaceState({ ...historyState, __atmanEntry: entryId }, '');
    const storageKey = `atman-preview-scroll:${entryId}`;
    let savedScroll: number | null = null;
    let suppressSave = false;
    try {
      const navigation = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
      if ((navigation === 'reload' || navigation === 'back_forward') && location.hash !== '#koleksi') {
        const saved = sessionStorage.getItem(storageKey);
        if (saved !== null && Number.isFinite(Number(saved))) savedScroll = Number(saved);
      }
    } catch { /* Storage can be unavailable in private contexts. */ }
    const saveScroll = () => {
      try {
        const trigger = triggerRef.current;
        const story = document.querySelector<HTMLElement>('.preview-story');
        const storyTrigger = ScrollTrigger.getAll().find(item => item.trigger === story);
        const inRange = trigger && storyTrigger && window.scrollY >= storyTrigger.start && window.scrollY <= trigger.end;
        if (suppressSave && !inRange) suppressSave = false;
        if (inRange && !suppressSave) sessionStorage.setItem(storageKey, String(window.scrollY));
        else sessionStorage.removeItem(storageKey);
      } catch { /* Browser restoration remains available without storage. */ }
    };
    const clearOnCollection = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest('a[href="#koleksi"]')) return;
      suppressSave = true;
      try { sessionStorage.removeItem(storageKey); } catch { /* Storage is optional. */ }
    };
    document.addEventListener('click', clearOnCollection, true);
    window.addEventListener('pagehide', saveScroll);

    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      container.classList.add('is-pinned');
      let current = -1;
      let measured = false;
      let animation: gsap.core.Timeline | undefined;
      const art = panels.map(panel => panel.querySelector<SVGSVGElement>('.preview-note-art'));
      const paths = panels.map(panel => Array.from(panel.querySelectorAll<SVGPathElement>('path')));
      const finish = (active: number) => {
        panels.forEach((panel, index) => {
          panel.hidden = index !== active;
          panel.inert = index !== active;
          if (index === active) panel.removeAttribute('aria-hidden');
          else panel.setAttribute('aria-hidden', 'true');
        });
      };
      const preparePaths = (index: number) => paths[index].forEach(path => {
        const length = path.getTotalLength();
        gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
      });
      const drawPaths = (timeline: gsap.core.Timeline, index: number, duration: number) => {
        timeline.to(paths[index], { strokeDashoffset: 0, duration: duration - .06, stagger: .03, ease: 'none' }, 0);
      };
      const animateTop = () => {
        if (current !== 0) return;
        animation?.kill();
        gsap.set(panels[0], { opacity: 0, y: 24 });
        gsap.set(art[0], { scale: .82 });
        preparePaths(0);
        animation = gsap.timeline().to(panels[0], { opacity: 1, y: 0, duration: .32, ease: 'power3.out' }, 0)
          .to(art[0], { scale: 1, duration: .32, ease: 'power3.out' }, 0);
        drawPaths(animation, 0, .32);
      };
      const transition = (from: number, to: number) => {
        animation?.kill();
        const duration = to === 2 ? .48 : .4;
        const ease = to === 2 ? 'power2.out' : 'sine.out';
        panels.forEach((panel, index) => {
          panel.hidden = index !== from && index !== to;
          panel.inert = index !== to;
          if (index === to) panel.removeAttribute('aria-hidden');
          else panel.setAttribute('aria-hidden', 'true');
        });
        gsap.set(panels, { clearProps: 'opacity,transform' });
        gsap.set(art.filter(Boolean), { clearProps: 'transform' });
        gsap.set(paths.flat(), { clearProps: 'strokeDasharray,strokeDashoffset' });
        gsap.set(panels[to], { opacity: 0, y: to === 2 ? -24 : 12 });
        gsap.set(art[to], to === 2 || to === 0 ? { scale: to === 0 ? .82 : .94 } : { rotation: -22, transformOrigin: '50% 50%' });
        preparePaths(to);
        const enter = duration * .3;
        const enterDuration = duration - enter;
        animation = gsap.timeline({ onComplete: () => finish(to) })
          .to(panels[from], { opacity: 0, y: -14, duration: duration * .4, ease: 'none' }, 0)
          .to(panels[to], { opacity: 1, y: 0, duration: enterDuration, ease }, enter);
        if (to === 2) {
          animation.to(art[to], { scale: 1.04, duration: enterDuration * .7, ease }, enter)
            .to(art[to], { scale: 1, duration: enterDuration * .3, ease: 'sine.out' }, enter + enterDuration * .7);
        } else if (to === 0) animation.to(art[to], { scale: 1, duration: enterDuration, ease: 'power3.out' }, enter);
        else animation.to(art[to], { rotation: 0, duration: enterDuration, ease: 'sine.out' }, enter);
        animation.to(paths[to], { strokeDashoffset: 0, duration: enterDuration - .06, stagger: .03, ease: 'none' }, enter);
      };
      const show = (progress: number) => {
        notesProgress.value = progress;
        const active = Math.min(panels.length - 1, Math.floor(progress * panels.length));
        if (current < 0) finish(active);
        else if (active !== current) {
          transition(current, active);
          setActiveIndex(active);
        }
        current = active;
        links.forEach((link, index) => {
          if (index === active) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        });
      };
      show(0);
      const trigger = ScrollTrigger.create({
        trigger: pin, pin: true, start: 'top top', end: () => `+=${window.innerHeight * 3}`,
        onEnter: () => { if (measured) animateTop(); },
        onUpdate: self => { if (measured) show(self.progress); },
        onRefresh: self => {
          const top = container.getBoundingClientRect().top + window.scrollY;
          const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
          targets.forEach((target, index) => {
            target.style.top = `${self.start - top + (self.end - self.start) * ((index + .5) / panels.length) + padding}px`;
          });
          if (measured) show(self.progress);
        },
      });
      triggerRef.current = trigger;
      let alive = true;
      const measure = () => requestAnimationFrame(() => {
        if (!alive) return;
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
        requestAnimationFrame(() => {
          if (!alive) return;
          if (savedScroll !== null) {
            const lenis = previewScroll.current;
            lenis?.stop(); lenis?.start();
            if (lenis) { lenis.resize(); lenis.scrollTo(savedScroll, { immediate: true, force: true }); }
            else window.scrollTo({ top: savedScroll, behavior: 'instant' });
          }
          measured = true;
          ScrollTrigger.update();
          trigger.update();
          show(trigger.progress);
          try { sessionStorage.removeItem(storageKey); } catch { /* Storage is optional. */ }
          window.addEventListener('scroll', saveScroll, { passive: true });
          saveScroll();
          window.dispatchEvent(new Event('atman:scroll-ready'));
        });
      });
      void document.fonts.ready.then(() => {
        if (!alive) return;
        if (document.querySelector<HTMLElement>('.preview-story')?.dataset.storyReady === 'true') measure();
        else window.addEventListener('atman:story-ready', measure, { once: true });
      });
      return () => {
        alive = false;
        window.removeEventListener('atman:story-ready', measure);
        window.removeEventListener('scroll', saveScroll);
        triggerRef.current = null;
        animation?.kill();
        trigger.kill();
        container.classList.remove('is-pinned');
        panels.forEach(panel => { panel.hidden = false; panel.inert = false; panel.removeAttribute('aria-hidden'); });
        gsap.set([...panels, ...art.filter(Boolean), ...paths.flat()], { clearProps: 'opacity,transform,strokeDasharray,strokeDashoffset' });
        links.forEach(link => link.removeAttribute('aria-current'));
        notesProgress.value = 0;
      };
    });
    let alive = true;
    void document.fonts.ready.then(() => {
      if (alive && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        ScrollTrigger.refresh();
        window.dispatchEvent(new Event('atman:scroll-ready'));
      }
    });
    return () => { alive = false; window.removeEventListener('pagehide', saveScroll); document.removeEventListener('click', clearOnCollection, true); media.revert(); };
  }, [markers]);

  const activeModel = models?.[activeIndex];

  return <div className="preview-notes-controller" ref={root}>
    {markers.map((marker, index) => <span className="preview-notes-target" id={`notes-phase-${index + 1}`} key={marker} aria-hidden="true" />)}
    <div className="preview-notes-pin" data-notes-3d={activeModel && notes3dReady && !notes3dFailed ? 'true' : undefined}>
      <p className="preview-notes-pin-label">{label}</p>
      {children}
      {activeModel && !notes3dFailed && (
        <div className="preview-notes-stage" aria-hidden="true">
          <Notes3D model={activeModel} onReady={handleReady} onFailure={handleFailure} />
        </div>
      )}
      <nav className="preview-notes-indicators" aria-label="Pilih fase notes">
        {markers.map((marker, index) => <a key={marker} href={`#notes-phase-${index + 1}`}
          aria-label={`Lihat ${marker}`} onClick={event => {
            event.preventDefault();
            event.stopPropagation();
            const trigger = triggerRef.current;
            if (!trigger) return;
            const target = trigger.start + (trigger.end - trigger.start) * ((index + .5) / markers.length);
            const lenis = previewScroll.current;
            if (lenis) {
              lenis.stop(); lenis.start(); lenis.resize();
              lenis.scrollTo(target, { duration: .7, lerp: 0, force: true });
            } else window.scrollTo({ top: target, behavior: 'smooth' });
          }} />)}
      </nav>
    </div>
  </div>;
}
