'use client';

import dynamic from 'next/dynamic';
import { Component, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import type { BottleMotion } from './Bottle';
import { previewScroll } from './scroll-controller';

const Scene = dynamic(() => import('./BottleScene'), { ssr: false });

class SceneBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function useMedia(query: string) {
  const subscribe = useCallback((notify: () => void) => {
    const media = window.matchMedia(query);
    media.addEventListener('change', notify);
    return () => media.removeEventListener('change', notify);
  }, [query]);
  const snapshot = useCallback(() => window.matchMedia(query).matches, [query]);
  return useSyncExternalStore(subscribe, snapshot, () => true);
}

export function HeroExperience({ fallback }: { fallback: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const motion = useRef<BottleMotion>({ value: 0, distance: 1, heroStart: 0, heroEnd: 1, storyStart: 1, storyEnd: 1, notesStart: 1, notesEnd: 1, pointerX: 0, pointerY: 0 });
  const reduced = useMedia('(prefers-reduced-motion: reduce)');
  const mobile = useMedia('(max-width: 767px), (pointer: coarse)');
  const [active, setActive] = useState(true);
  const [ready, setReady] = useState(false);
  const [measured, setMeasured] = useState(false);
  const [failed, setFailed] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const onFailure = useCallback(() => setFailed(true), []);

  useEffect(() => {
    const element = stage.current?.parentElement;
    if (!element) return;
    let inView = true;
    const update = () => setActive(inView && !document.hidden);
    const observer = new IntersectionObserver(entries => { inView = entries[0]?.isIntersecting ?? false; update(); }, { threshold: .01 });
    observer.observe(element);
    document.addEventListener('visibilitychange', update);
    update();
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', update); };
  }, []);

  useLayoutEffect(() => {
    const element = stage.current;
    const root = element?.parentElement;
    const hero = root?.querySelector<HTMLElement>('.preview-hero');
    const story = root?.querySelector<HTMLElement>('.preview-story');
    const notes = root?.querySelector<HTMLElement>('.preview-notes');
    const notesController = notes?.querySelector<HTMLElement>('.preview-notes-controller');
    if (!element || !hero || !story || !notes || !notesController) return;
    let measured = false;
    const update = () => {
      if (!measured) return;
      const scroll = window.scrollY;
      const heroBottom = hero.getBoundingClientRect().bottom + scroll;
      const notesBottom = notes.getBoundingClientRect().bottom + scroll;
      const storyArea = story.parentElement?.classList.contains('pin-spacer') ? story.parentElement : story;
      const storyTop = storyArea.getBoundingClientRect().top + scroll;
      const storyBottom = storyArea.getBoundingClientRect().bottom + scroll;
      const end = Math.max(1, notesBottom - window.innerHeight);
      motion.current.distance = end;
      motion.current.value = Math.max(0, Math.min(1, scroll / end));
      motion.current.heroStart = Math.max(0, (heroBottom - window.innerHeight * .95) / end);
      motion.current.heroEnd = Math.max(motion.current.heroStart + .001, (heroBottom - window.innerHeight * .2) / end);
      motion.current.storyStart = storyTop / end;
      motion.current.storyEnd = (storyBottom - window.innerHeight) / end;
      motion.current.notesStart = (notesController.getBoundingClientRect().top + scroll) / end;
      motion.current.notesEnd = (notesBottom - window.innerHeight) / end;
      const exit = Math.max(0, Math.min(1, 1 - (scroll - end) / (window.innerHeight * .35)));
      const introProgress = (scroll - (motion.current.notesStart * end - window.innerHeight)) / window.innerHeight;
      const introFade = window.innerWidth <= 480 ? 1 - .7 * Math.max(0, Math.min(1, introProgress * 4, (1 - introProgress) * 4)) : 1;
      element.style.opacity = String(exit * introFade);
      element.style.visibility = exit > 0 ? 'visible' : 'hidden';
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches && scroll >= storyBottom - window.innerHeight * .2) {
        element.style.opacity = '0';
        element.style.visibility = 'hidden';
      }
    };
    element.dataset.positioned = 'true';
    element.style.visibility = 'hidden';
    const ready = () => { measured = true; update(); setMeasured(true); };
    window.addEventListener('atman:scroll-ready', ready);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    ScrollTrigger.addEventListener('refresh', update);
    return () => {
      window.removeEventListener('atman:scroll-ready', ready);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      ScrollTrigger.removeEventListener('refresh', update);
    };
  }, []);

  useEffect(() => {
    if (reduced || !stage.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ autoRaf: false, lerp: .085, anchors: true });
    previewScroll.current = lenis;
    const tick = (time: number) => lenis.raf(time * 1000);
    const pointer = (event: PointerEvent) => {
      motion.current.pointerX = event.clientX / window.innerWidth * 2 - 1;
      motion.current.pointerY = 1 - event.clientY / window.innerHeight * 2;
    };
    window.addEventListener('pointermove', pointer, { passive: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick);
    return () => {
      window.removeEventListener('pointermove', pointer);
      gsap.ticker.remove(tick);
      if (previewScroll.current === lenis) previewScroll.current = null;
      lenis.off('scroll', ScrollTrigger.update); lenis.destroy();
    };
  }, [reduced]);

  return <div ref={stage} className="preview-stage" data-ready={ready && !failed} aria-hidden="true">
    {(!ready || failed) && <div className="preview-fallback">{fallback}</div>}
    {!failed && measured && <SceneBoundary onFailure={onFailure}>
      <Scene motion={motion} mobile={mobile} reduced={reduced} active={active} onReady={onReady} onFailure={onFailure} />
    </SceneBoundary>}
  </div>;
}
