import { test } from 'node:test';
import assert from 'node:assert/strict';
import { notesLightEnvelope, notesLightProgress } from '../src/lib/notes-light.ts';

test('notes light stays off outside the measured section and with invalid bounds', () => {
  for (const value of [-1, .19, .8, 1]) {
    assert.equal(notesLightEnvelope(notesLightProgress(value, .2, .8)), 0);
  }
  assert.equal(notesLightProgress(.5, .5, .5), -1);
});

test('notes light fades continuously at both ends and follows scroll in both directions', () => {
  const start = .2, end = .8;
  const at = (fraction: number) => notesLightProgress(start + (end - start) * fraction, start, end);
  assert.ok(notesLightEnvelope(at(.05)) > 0 && notesLightEnvelope(at(.05)) < 1);
  assert.equal(notesLightEnvelope(at(.5)), 1);
  assert.ok(notesLightEnvelope(at(.95)) > 0 && notesLightEnvelope(at(.95)) < 1);
  assert.ok(Math.abs(notesLightEnvelope(at(.05)) - notesLightEnvelope(at(.95))) < 1e-10);
});
