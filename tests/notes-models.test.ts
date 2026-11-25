import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { findProduct } from '../src/lib/products.ts';

function readGlbJson(relativePath: string) {
  const fullPath = resolve(process.cwd(), relativePath);
  const buffer = readFileSync(fullPath);
  assert.equal(buffer.subarray(0, 4).toString('ascii'), 'glTF', `${relativePath} must start with glTF magic header`);
  assert.equal(buffer.readUInt32LE(4), 2, `${relativePath} must be glTF version 2`);
  assert.equal(buffer.readUInt32LE(8), buffer.byteLength, `${relativePath} header byteLength must match file size`);
  assert.equal(buffer.subarray(16, 20).toString('ascii'), 'JSON', `${relativePath} first chunk must be JSON`);
  const jsonLength = buffer.readUInt32LE(12);
  return JSON.parse(buffer.subarray(20, 20 + jsonLength).toString('utf8'));
}

test('ATMAN note layers match requested ingredients and point to valid 3D GLB assets', () => {
  const atman = findProduct('atman');
  assert.ok(atman);
  assert.match(atman.mood, /Citrus-woody/i);

  const expected = [
    {
      layer: 'Top notes',
      modelPath: '/models/notes-top.glb',
      file: 'public/models/notes-top.glb',
      ingredients: ['Bergamot', 'Lemon', 'Mint', 'Pink pepper'],
      nodes: ['BergamotFruit', 'LemonSlice', 'MintSprig', 'PinkPepperCluster'],
    },
    {
      layer: 'Middle notes',
      modelPath: '/models/notes-middle.glb',
      file: 'public/models/notes-middle.glb',
      ingredients: ['Ginger', 'Nutmeg', 'Jasmine', 'Dry cedar'],
      nodes: ['GingerRhizome', 'NutmegAndMace', 'JasmineBlossoms', 'DryCedarSlat'],
    },
    {
      layer: 'Base notes',
      modelPath: '/models/notes-base.glb',
      file: 'public/models/notes-base.glb',
      ingredients: ['Sandalwood', 'Cedar', 'Amber', 'Labdanum', 'Vetiver'],
      nodes: ['Sandalwood', 'CedarBlock', 'AmberCrystal', 'LabdanumDrop_1', 'VetiverRoots'],
    },
  ];

  assert.equal(atman.notes.length, expected.length);
  expected.forEach((spec, idx) => {
    const note = atman.notes[idx];
    assert.equal(note.layer, spec.layer);
    assert.equal(note.model, spec.modelPath);
    for (const ingredient of spec.ingredients) {
      assert.match(note.ingredients, new RegExp(ingredient, 'i'));
    }
    const gltf = readGlbJson(spec.file);
    const nodeNames = new Set((gltf.nodes ?? []).map((node: { name?: string }) => node.name));
    for (const expectedNode of spec.nodes) {
      assert.ok(nodeNames.has(expectedNode), `${spec.file} missing node ${expectedNode}`);
    }
  });
});

test('ATMAN bottle GLB assets are valid glTF 2.0 files with required parts', () => {
  for (const file of ['public/models/atman-bottle.glb', 'public/models/atman-concept.glb']) {
    const gltf = readGlbJson(file);
    const nodeNames = new Set((gltf.nodes ?? []).map((node: { name?: string }) => node.name));
    for (const part of ['BottleGlass', 'BottleLiquid', 'BottleDipTube', 'BottleCollar', 'BottleCap', 'BottleLabel']) {
      assert.ok(nodeNames.has(part), `${file} missing node ${part}`);
    }
  }
});
