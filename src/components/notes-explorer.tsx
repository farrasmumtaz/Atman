'use client';

import dynamic from 'next/dynamic';
import { useId, useState } from 'react';
import type { Note } from '@/lib/products';
import { BotanicalArt } from './botanical-art';

const InteractiveNotes = dynamic(() => import('./notes-scene').then((module) => module.NotesScene), {
  ssr: false,
  loading: () => <p role="status" className="note-viewer-loading">Menyiapkan model 3D notes…</p>,
});

export function NotesExplorer({ notes }: { notes: Note[] }) {
  const [active, setActive] = useState(0);
  const id = useId();
  const note = notes[active];
  const hasModel = Boolean(note.model);

  return <div className="notes-explorer">
    {note.model ? (
      <div className="note-visual note-visual--3d">
        <InteractiveNotes model={note.model} label={note.layer} ingredients={note.ingredients} fallbackArt={note.art} />
        <span>Model 3D notes · Seret untuk memutar</span>
      </div>
    ) : (
      <div className="note-visual" key={note.art}>
        <BotanicalArt kind={note.art} />
        <span>Ilustrasi bahan · Komposisi dummy</span>
      </div>
    )}
    <div className="notes-content">
      <div className="notes-tabs" role="tablist" aria-label="Lapisan aroma">
        {notes.map((item, index) => <button key={item.layer} id={`${id}-tab-${index}`} type="button" role="tab" aria-selected={active === index} tabIndex={active === index ? 0 : -1} aria-controls={`${id}-panel`} onClick={() => setActive(index)} onKeyDown={(event) => {
          let next = index;
          if (event.key === 'ArrowRight') next = (index + 1) % notes.length;
          else if (event.key === 'ArrowLeft') next = (index + notes.length - 1) % notes.length;
          else if (event.key === 'Home') next = 0;
          else if (event.key === 'End') next = notes.length - 1;
          else return;
          event.preventDefault(); setActive(next); document.getElementById(`${id}-tab-${next}`)?.focus();
        }}>{item.layer}</button>)}
      </div>
      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${active}`} tabIndex={0} className="note-panel">
        <h3>{note.title}</h3><p className="ingredients">{note.ingredients}</p><p>{note.description}</p>
      </div>
      <p className="note-disclaimer">
        {hasModel
          ? 'Visual 3D bahan aroma berstatus konsep preview untuk mengeksplorasi susunan notes ATMAN.'
          : 'Sebuah sketsa aroma. Notes ini ilustratif dan belum merupakan formula produk ATMAN.'}
      </p>
    </div>
  </div>;
}
