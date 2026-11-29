'use client';

import dynamic from 'next/dynamic';
import { Component, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import type { BottleMotion } from './Bottle';
import { notesLightProgress } from '@/lib/notes-light';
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

function lerpHexColor(a: string, b: string, t: number) {
  const clampT = Math.max(0, Math.min(1, t));
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * clampT);
  const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * clampT);
  const bl = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * clampT);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

export function HeroExperience({ fallback }: { fallback: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const motion = useRef<BottleMotion>({
    value: 0,
    distance: 1,
    heroStart: 0,
    heroEnd: 1,
    storyStart: 1,
    storyEnd: 1,
    notesStart: 1,
    notesEnd: 1,
    pointerX: 0,
    pointerY: 0,
    dragYaw: 0,
    dragPitch: 0,
    dragVelYaw: 0,
    dragging: false,
    introY: -1.35,
    introSpin: -0.55,
    introTextOpacity: 0,
  });
  const reduced = useMedia('(prefers-reduced-motion: reduce)');
  const mobile = useMedia('(max-width: 767px), (pointer: coarse)');
  const [active, setActive] = useState(true);
  const [ready, setReady] = useState(false);
  const [measured, setMeasured] = useState(false);
  const [sceneMounted, setSceneMounted] = useState(false);
  const [loadNotes, setLoadNotes] = useState(false);
  const notesRequestedRef = useRef(false);
  const [failed, setFailed] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const onFailure = useCallback(() => setFailed(true), []);

  useEffect(() => {
    if (!measured || sceneMounted) return;
    let cancelled = false;
    let timerId: number | undefined;
    let idleId: number | undefined;

    const mount = () => {
      if (cancelled) return;
      setSceneMounted(true);
      cleanup();
    };

    const events = ['scroll', 'pointerdown', 'keydown', 'touchstart'] as const;
    const cleanup = () => {
      events.forEach((ev) => window.removeEventListener(ev, mount));
      if (timerId !== undefined) window.clearTimeout(timerId);
      if (idleId !== undefined && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
    };

    events.forEach((ev) => window.addEventListener(ev, mount, { once: true, passive: true }));
    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(mount, { timeout: 900 });
    } else {
      timerId = window.setTimeout(mount, 450);
    }

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [measured, sceneMounted]);

  useEffect(() => {
    if (reduced) {
      motion.current.introY = 0;
      motion.current.introSpin = 0;
      motion.current.introTextOpacity = 1;
      return;
    }
    const tweenState = { y: -1.35, spin: -0.55, textAlpha: 0 };
    const tl = gsap.timeline();
    tl.to(tweenState, {
      y: 0,
      spin: 0,
      duration: 1.6,
      ease: 'power3.out',
      onUpdate: () => {
        motion.current.introY = tweenState.y;
        motion.current.introSpin = tweenState.spin;
      },
    }, 0).to(tweenState, {
      textAlpha: 1,
      duration: 0.9,
      ease: 'power2.out',
      onUpdate: () => {
        motion.current.introTextOpacity = tweenState.textAlpha;
      },
    }, 0.45);
    return () => {
      tl.kill();
    };
  }, [reduced]);

  useEffect(() => {
    const element = stage.current?.parentElement;
    if (!element) return;
    let inView = true;
    const update = () => setActive(inView && !document.hidden);
    const observer = new IntersectionObserver((entries) => {
      inView = entries[0]?.isIntersecting ?? false;
      update();
    }, { threshold: 0.01 });
    observer.observe(element);
    document.addEventListener('visibilitychange', update);
    update();
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  useLayoutEffect(() => {
    const element = stage.current;
    const root = element?.parentElement;
    const hero = root?.querySelector<HTMLElement>('.preview-hero');
    const story = root?.querySelector<HTMLElement>('.preview-story');
    const notes = root?.querySelector<HTMLElement>('.preview-notes');
    const notesController = notes?.querySelector<HTMLElement>('.preview-notes-controller');
    if (!element || !root || !hero || !story || !notes || !notesController) return;
    let isMeasured = false;

    const prevScrollRestoration = 'scrollRestoration' in window.history ? window.history.scrollRestoration : undefined;
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    const navType = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
    if (navType === 'reload' || !window.location.hash) {
      if (navType === 'reload' && window.location.hash) {
        window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
      }
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }

    const update = () => {
      if (!isMeasured) return;
      const scroll = window.scrollY;
      const heroBottom = hero.getBoundingClientRect().bottom + scroll;
      const notesBottom = notes.getBoundingClientRect().bottom + scroll;
      const storyArea = story.parentElement?.classList.contains('pin-spacer') ? story.parentElement : story;
      const storyTop = storyArea.getBoundingClientRect().top + scroll;
      const storyBottom = storyArea.getBoundingClientRect().bottom + scroll;
      const end = Math.max(1, notesBottom - window.innerHeight);

      motion.current.distance = end;
      motion.current.value = Math.max(0, Math.min(1, scroll / end));
      motion.current.heroStart = Math.max(0, (heroBottom - window.innerHeight * 0.95) / end);
      motion.current.heroEnd = Math.max(motion.current.heroStart + 0.001, (heroBottom - window.innerHeight * 0.2) / end);
      motion.current.storyStart = storyTop / end;
      motion.current.storyEnd = (storyBottom - window.innerHeight) / end;
      motion.current.notesStart = (notesController.getBoundingClientRect().top + scroll) / end;
      motion.current.notesEnd = (notesBottom - window.innerHeight) / end;

      const exit = Math.max(0, Math.min(1, 1 - (scroll - end) / (window.innerHeight * 0.35)));
      const introProgress = (scroll - (motion.current.notesStart * end - window.innerHeight)) / window.innerHeight;
      const introFade = window.innerWidth <= 480 ? 1 - 0.7 * Math.max(0, Math.min(1, introProgress * 4, (1 - introProgress) * 4)) : 1;
      element.style.opacity = String(exit * introFade);
      element.style.visibility = exit > 0 ? 'visible' : 'hidden';

      if (!notesRequestedRef.current && scroll > window.innerHeight * 0.25) {
        notesRequestedRef.current = true;
        setSceneMounted(true);
        setLoadNotes(true);
      }

      // Clear yet luxury-minimalist background progression across Top -> Middle -> Base without per-frame setState
      const nProg = notesLightProgress(motion.current.value, motion.current.notesStart, motion.current.notesEnd);
      if (nProg < 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        root.style.setProperty('--notes-bg', '#f2e9de');
      } else if (nProg < 0.08) {
        root.style.setProperty('--notes-bg', lerpHexColor('#f2e9de', '#f5eed0', nProg / 0.08));
      } else if (nProg < 0.26) {
        root.style.setProperty('--notes-bg', '#f5eed0');
      } else if (nProg < 0.42) {
        root.style.setProperty('--notes-bg', lerpHexColor('#f5eed0', '#eadbd0', (nProg - 0.26) / 0.16));
      } else if (nProg < 0.60) {
        root.style.setProperty('--notes-bg', '#eadbd0');
      } else if (nProg < 0.76) {
        root.style.setProperty('--notes-bg', lerpHexColor('#eadbd0', '#d8c1a6', (nProg - 0.60) / 0.16));
      } else if (nProg < 0.92) {
        root.style.setProperty('--notes-bg', '#d8c1a6');
      } else {
        root.style.setProperty('--notes-bg', lerpHexColor('#d8c1a6', '#f2e9de', (nProg - 0.92) / 0.08));
      }

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches && scroll >= storyBottom - window.innerHeight * 0.2) {
        element.style.opacity = '0';
        element.style.visibility = 'hidden';
      }
    };

    element.dataset.positioned = 'true';
    element.style.visibility = 'hidden';
    const onScrollReady = () => {
      isMeasured = true;
      update();
      setMeasured(true);
    };
    window.addEventListener('atman:scroll-ready', onScrollReady);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    ScrollTrigger.addEventListener('refresh', update);
    return () => {
      if (prevScrollRestoration !== undefined) window.history.scrollRestoration = prevScrollRestoration;
      root.style.removeProperty('--notes-bg');
      window.removeEventListener('atman:scroll-ready', onScrollReady);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      ScrollTrigger.removeEventListener('refresh', update);
    };
  }, []);

  useEffect(() => {
    const hero = stage.current?.parentElement?.querySelector<HTMLElement>('.preview-hero');
    if (reduced || !stage.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ autoRaf: false, lerp: 0.085, anchors: true });
    previewScroll.current = lenis;
    const tick = (time: number) => lenis.raf(time * 1000);
    const pointerMove = (event: PointerEvent) => {
      motion.current.pointerX = (event.clientX / window.innerWidth) * 2 - 1;
      motion.current.pointerY = 1 - (event.clientY / window.innerHeight) * 2;
    };

    // Hero inertial drag rotation (mouse/pen only so touch vertical scroll stays natural)
    let startX = 0;
    let startY = 0;
    let baseYaw = 0;
    let basePitch = 0;
    let prevX = 0;
    let prevTime = 0;
    let inertiaTween: gsap.core.Timeline | null = null;

    const onHeroDown = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || !hero) return;
      if (event.target instanceof Element && event.target.closest('a, button')) return;
      inertiaTween?.kill();
      motion.current.dragging = true;
      motion.current.dragVelYaw = 0;
      startX = event.clientX;
      startY = event.clientY;
      prevX = event.clientX;
      prevTime = performance.now();
      baseYaw = motion.current.dragYaw;
      basePitch = motion.current.dragPitch;
      hero.setPointerCapture(event.pointerId);
    };

    const onHeroMove = (event: PointerEvent) => {
      if (!motion.current.dragging) return;
      const now = performance.now();
      const dt = Math.max(8, now - prevTime);
      const dx = event.clientX - prevX;
      motion.current.dragVelYaw = (dx * 0.009) / (dt / 1000);
      prevX = event.clientX;
      prevTime = now;
      motion.current.dragYaw = Math.max(-1.35, Math.min(1.35, baseYaw + (event.clientX - startX) * 0.0085));
      motion.current.dragPitch = Math.max(-0.28, Math.min(0.28, basePitch + (event.clientY - startY) * 0.004));
    };

    const onHeroUp = () => {
      if (!motion.current.dragging) return;
      motion.current.dragging = false;
      const coastYaw = Math.max(-1.4, Math.min(1.4, motion.current.dragYaw + motion.current.dragVelYaw * 0.14));
      const stateObj = { yaw: motion.current.dragYaw, pitch: motion.current.dragPitch };
      inertiaTween?.kill();
      inertiaTween = gsap.timeline()
        .to(stateObj, {
          yaw: coastYaw,
          duration: 0.18,
          ease: 'power2.out',
          onUpdate: () => { motion.current.dragYaw = stateObj.yaw; },
        })
        .to(stateObj, {
          yaw: 0,
          pitch: 0,
          duration: 0.95,
          ease: 'power3.out',
          onUpdate: () => {
            motion.current.dragYaw = stateObj.yaw;
            motion.current.dragPitch = stateObj.pitch;
          },
        });
    };

    window.addEventListener('pointermove', pointerMove, { passive: true });
    hero?.addEventListener('pointerdown', onHeroDown);
    hero?.addEventListener('pointermove', onHeroMove);
    hero?.addEventListener('pointerup', onHeroUp);
    hero?.addEventListener('pointercancel', onHeroUp);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick);

    return () => {
      window.removeEventListener('pointermove', pointerMove);
      hero?.removeEventListener('pointerdown', onHeroDown);
      hero?.removeEventListener('pointermove', onHeroMove);
      hero?.removeEventListener('pointerup', onHeroUp);
      hero?.removeEventListener('pointercancel', onHeroUp);
      gsap.ticker.remove(tick);
      inertiaTween?.kill();
      if (previewScroll.current === lenis) previewScroll.current = null;
      lenis.off('scroll', ScrollTrigger.update);
      lenis.destroy();
    };
  }, [reduced]);

  return (
    <div
      ref={stage}
      className="preview-stage"
      data-ready={ready && !failed}
      role="img"
      aria-label="Visual konsep 3D botol ATMAN dan eksplorasi tiga karakter aroma"
    >
      {(!ready || failed) && <div className="preview-fallback">{fallback}</div>}
      {!failed && measured && sceneMounted && (
        <SceneBoundary onFailure={onFailure}>
          <Scene motion={motion} mobile={mobile} reduced={reduced} active={active} loadNotes={loadNotes} onReady={onReady} onFailure={onFailure} />
        </SceneBoundary>
      )}
    </div>
  );
}
