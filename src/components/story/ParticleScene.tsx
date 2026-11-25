'use client';

import { useEffect, useRef, type RefObject, type ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { ACESFilmicToneMapping } from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { Particles, type ParticleDriver } from './Particles';
import { particleModeAtScroll, particleModeFromHash, particleModes } from '@/lib/particle-state';

type Props = {
  eventSource: RefObject<HTMLElement | null>;
  motion: RefObject<{ progress: number; paused: boolean }>;
  mobile: boolean;
};

export default function ParticleCanvas({ eventSource, mobile, children }: Pick<Props, 'eventSource' | 'mobile'> & { children: ReactNode }) {
  return <Canvas eventSource={eventSource} eventPrefix="client"
    style={{ position: 'fixed', inset: 0, pointerEvents: 'none' }}
    camera={{ position: [0, .6, mobile ? 9 : 7.4], fov: 32, near: .1, far: 50 }}
    dpr={[1, 2]}
    gl={{ alpha: true, antialias: !mobile, powerPreference: 'low-power', toneMapping: ACESFilmicToneMapping, toneMappingExposure: .9 }}
    fallback={<span className="sr-only">Tampilan 3D tidak tersedia.</span>}
  >{children}</Canvas>;
}

// This effect joins the existing Canvas and bottle group; it never creates a second renderer.
export function ParticleScene({ eventSource, motion, mobile }: Props) {
  const driver = useRef<ParticleDriver>({ state: 0, scroll: 0, paused: false, reduced: false });
  const { gl, setFrameloop, invalidate } = useThree();
  useEffect(() => {
    const root = eventSource.current;
    if (!root) return;
    const motionState = motion.current;
    gsap.registerPlugin(ScrollTrigger);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const lenis = reduced.matches ? null : new Lenis({ autoRaf: false, lerp: .085, anchors: { duration: 1.2 } });
    const tick = (time: number) => { if (!driver.current.paused) lenis?.raf(time * 1000); };
    lenis?.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    let offsets: number[] = [];
    let currentMode = -1;
    let hashOverride: number | null = null;
    let morph: gsap.core.Tween | null = null;
    const setMode = (mode: number) => {
      if (mode === currentMode) return;
      currentMode = mode;
      morph?.kill();
      gl.domElement.dataset.particleMode = particleModes[mode];
      morph = gsap.to(driver.current, { state: mode, duration: 1.6, ease: 'power3.inOut', onUpdate: () => invalidate() });
    };
    const measure = () => {
      offsets = ['#signature', '#notes-citrus', '#notes-flower', '#notes-wood', '#detail', '#collection'].map(selector => {
        const section = root.querySelector(selector);
        return section ? section.getBoundingClientRect().top + window.scrollY : Infinity;
      });
    };
    const fromScroll = () => {
      const mode = particleModeAtScroll(driver.current.scroll * Math.max(1, root.scrollHeight - innerHeight) + innerHeight * .2, offsets);
      if (hashOverride !== null) {
        if (mode !== hashOverride) return;
        hashOverride = null;
      }
      setMode(mode);
    };
    const context = gsap.context(() => {
      gsap.to(driver.current, {
        scroll: 1, ease: 'none', onUpdate: fromScroll,
        scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: 1.2,
          onRefresh: () => { measure(); fromScroll(); } },
      });
    }, root);
    const fromHash = () => {
      const mode = particleModeFromHash(location.hash);
      if (mode === null) return;
      hashOverride = mode;
      setMode(mode);
    };
    const manualScroll = () => { hashOverride = null; };
    const activity = () => {
      driver.current.paused = document.hidden;
      driver.current.reduced = reduced.matches;
      motion.current.paused = document.hidden || reduced.matches;
      gl.domElement.dataset.particlePaused = String(document.hidden || reduced.matches);
      if (document.hidden) { morph?.pause(); lenis?.stop(); setFrameloop('never'); }
      else {
        if (!reduced.matches) { morph?.resume(); lenis?.start(); }
        setFrameloop(reduced.matches ? 'demand' : 'always'); invalidate();
      }
    };
    measure(); fromHash(); activity(); ScrollTrigger.refresh();
    window.addEventListener('hashchange', fromHash);
    window.addEventListener('wheel', manualScroll, { passive: true });
    window.addEventListener('touchstart', manualScroll, { passive: true });
    window.addEventListener('keydown', manualScroll);
    document.addEventListener('visibilitychange', activity);
    reduced.addEventListener('change', activity);
    return () => {
      window.removeEventListener('hashchange', fromHash);
      window.removeEventListener('wheel', manualScroll);
      window.removeEventListener('touchstart', manualScroll);
      window.removeEventListener('keydown', manualScroll);
      document.removeEventListener('visibilitychange', activity);
      reduced.removeEventListener('change', activity);
      context.revert(); morph?.kill();
      gsap.ticker.remove(tick); gsap.ticker.lagSmoothing(500, 33);
      lenis?.off('scroll', ScrollTrigger.update); lenis?.destroy();
      motionState.paused = false;
      delete gl.domElement.dataset.particleMode;
      delete gl.domElement.dataset.particlePaused;
      setFrameloop('always');
    };
  }, [eventSource, motion, mobile, gl, setFrameloop, invalidate]);
  return <Particles driver={driver} mobile={mobile} />;
}
