'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function SignatureStory({ children }: { children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const section = root.current;
    if (!section) return;
    const lines = Array.from(section.querySelectorAll<HTMLElement>('.preview-story-line'));
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      section.classList.add('is-story-pinned');
      const show = (progress: number) => {
        const active = Math.min(lines.length - 1, Math.floor(progress * lines.length));
        lines.forEach((line, index) => {
          line.dataset.state = index > active ? 'upcoming' : index === active ? 'active' : 'past';
        });
      };
      show(0);
      const trigger = ScrollTrigger.create({ trigger: section, pin: true, start: 'top top',
        end: () => `+=${window.innerHeight * 2}`, refreshPriority: 1,
        onUpdate: self => show(self.progress), onRefresh: self => show(self.progress) });
      return () => { trigger.kill(); section.classList.remove('is-story-pinned'); lines.forEach(line => delete line.dataset.state); };
    });
    section.dataset.storyReady = 'true';
    window.dispatchEvent(new Event('atman:story-ready'));
    return () => { delete section.dataset.storyReady; media.revert(); };
  }, []);
  return <section ref={root} className="preview-story" aria-labelledby="story-title">{children}</section>;
}
