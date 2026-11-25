function smooth(value: number): number {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

export function notesLightProgress(value: number, start: number, end: number): number {
  if (end <= start || value < start || value >= end) return -1;
  return (value - start) / (end - start);
}

export function notesLightEnvelope(progress: number): number {
  if (progress < 0 || progress >= 1) return 0;
  return smooth(progress / .1) * smooth((1 - progress) / .1);
}
