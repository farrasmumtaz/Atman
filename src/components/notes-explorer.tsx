'use client';

import { useId, useState } from 'react';
import type { Note } from '@/lib/products';
import { BotanicalArt } from './botanical-art';

export function NotesExplorer({ notes }: { notes: Note[] }) {
  const [active, setActive] = useState(0);
  const id = useId();
  const note = notes[active];

  return <div className="notes-explorer">
    <div className="note-visual" key={note.art}>
      <BotanicalArt kind={note.art} />
      <span>Visual konsep</span>
    </div>
    <div className="notes-content">
      <div className="notes-tabs" role="tablist" aria-label="Tahap karakter aroma">
        {notes.map((item, index) => <button key={item.stage} id={`${id}-tab-${index}`} type="button" role="tab" aria-selected={active === index} tabIndex={active === index ? 0 : -1} aria-controls={`${id}-panel`} onClick={() => setActive(index)} onKeyDown={(event) => {
          let next = index;
          if (event.key === 'ArrowRight') next = (index + 1) % notes.length;
          else if (event.key === 'ArrowLeft') next = (index + notes.length - 1) % notes.length;
          else if (event.key === 'Home') next = 0;
          else if (event.key === 'End') next = notes.length - 1;
          else return;
          event.preventDefault(); setActive(next); document.getElementById(`${id}-tab-${next}`)?.focus();
        }}>{item.stage}</button>)}
      </div>
      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${active}`} tabIndex={0} className="note-panel">
        <h3>{note.title}</h3><p className="ingredients">{note.tags}</p><p>{note.description}</p>
      </div>
      <p className="note-disclaimer">
        Eksplorasi karakter aroma konsep. Komposisi final masih dalam tahap pengembangan.
      </p>
    </div>
  </div>;
}
