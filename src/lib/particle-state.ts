export const particleModes = ['hero', 'notes-citrus', 'notes-floral', 'notes-wood', 'bottle'] as const;
export type ParticleMode = typeof particleModes[number];

export function particleModeFromHash(hash: string): number | null {
  const aliases: Record<string, number> = {
    hero: 0, signature: 0, top: 0, collection: 0,
    notes: 1, 'notes-citrus': 1, 'notes-flower': 2, 'notes-floral': 2,
    'notes-wood': 3, detail: 4, bottle: 4,
  };
  return aliases[hash.replace(/^#/, '')] ?? null;
}

export function particleModeAtScroll(scroll: number, offsets: readonly number[]): number {
  const states = [0, 1, 2, 3, 4, 0];
  let mode = 0;
  for (let i = 0; i < Math.min(offsets.length, states.length); i++) {
    if (scroll >= offsets[i]) mode = states[i];
  }
  return mode;
}
