'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

const InteractiveBottle = dynamic(() => import('./bottle-scene').then((module) => module.BottleScene), {
  ssr: false,
  loading: () => <p role="status" className="product-visual-loading">Menyiapkan tampilan 3D…</p>,
});

export function ProductVisual({ slug, name, color }: { slug: string; name: string; color: string }) {
  const [interactive, setInteractive] = useState(false);
  const openButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const hasOpened = useRef(false);

  useEffect(() => {
    if (interactive) {
      hasOpened.current = true;
      closeButton.current?.focus();
    } else if (hasOpened.current) openButton.current?.focus();
  }, [interactive]);

  return <div className="product-visual">
    {interactive ? <>
      <InteractiveBottle name={name} color={color} />
      <button ref={closeButton} type="button" className="text-link product-visual-close" onClick={() => setInteractive(false)}>← Kembali ke gambar</button>
    </> : <figure>
      <Image src={`/images/renders/${slug}.webp`} width={1200} height={1000} alt={`Render ilustratif botol konsep ${name}, bukan foto produk atau kemasan final`} sizes="(max-width: 600px) 100vw, 50vw" preload />
      <figcaption><span>Render konsep · Bukan kemasan final</span><button ref={openButton} type="button" className="text-link" onClick={() => setInteractive(true)}>Jelajahi botol 3D <span aria-hidden="true">↗</span></button></figcaption>
    </figure>}
  </div>;
}
