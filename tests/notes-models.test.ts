import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { aboutCopy, brandConstants, collectionCopy, footerCopy, heroCopy, notesCopy } from '../src/content/copy.ts';
import { findProduct } from '../src/lib/products.ts';
import { buildWhatsAppDiscoveryUrl, buildWhatsAppSampleUrl, buildWhatsAppUrl } from '../src/lib/site-config.ts';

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

test('ATMAN note layers match requested ingredients and point to valid single-hero GLB assets', () => {
  const atman = findProduct('atman');
  assert.ok(atman);
  assert.match(atman.mood, /Citrus-woody/i);

  const expected = [
    {
      layer: 'Top notes',
      modelPath: '/models/note-top.glb',
      file: 'public/models/note-top.glb',
      ingredients: ['Bergamot', 'Lemon', 'Mint', 'Pink pepper'],
      nodes: ['HeroBergamot'],
    },
    {
      layer: 'Middle notes',
      modelPath: '/models/note-heart.glb',
      file: 'public/models/note-heart.glb',
      ingredients: ['Ginger', 'Nutmeg', 'Jasmine', 'Dry cedar'],
      nodes: ['HeroGingerBody', 'HeroNutmegSeed'],
    },
    {
      layer: 'Base notes',
      modelPath: '/models/note-base.glb',
      file: 'public/models/note-base.glb',
      ingredients: ['Sandalwood', 'Cedar', 'Amber', 'Labdanum', 'Vetiver'],
      nodes: ['HeroAmberCrystal'],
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

test('ATMAN bottle GLB has exact 5 named nodes and total 3D models stay under 6 MB', () => {
  const gltf = readGlbJson('public/models/atman-bottle.glb');
  const nodeNames = (gltf.nodes ?? []).map((node: { name?: string }) => node.name).filter(Boolean).sort();
  assert.deepEqual(nodeNames, ['Cap', 'Collar', 'Glass', 'Label', 'Liquid']);

  const modelsDir = resolve(process.cwd(), 'public/models');
  const glbFiles = readdirSync(modelsDir).filter((name) => name.endsWith('.glb'));
  const totalBytes = glbFiles.reduce((sum, name) => sum + statSync(resolve(modelsDir, name)).size, 0);
  assert.ok(totalBytes > 0 && totalBytes < 6 * 1024 * 1024, `Total GLB size ${totalBytes} exceeds 6 MB`);

  const hdriHeader = readFileSync(resolve(process.cwd(), 'public/env/studio-softbox.hdr')).subarray(0, 10).toString('ascii');
  assert.equal(hdriHeader, '#?RADIANCE');
  assert.ok(statSync(resolve(process.cwd(), 'public/draco/draco_decoder.wasm')).size > 0);
});

test('Landing page copy source aligns with spec constants and constraints', () => {
  assert.equal(heroCopy.headline, 'Wangi yang tidak berisik.');
  assert.equal('batch' in brandConstants, false);
  assert.equal('batchNote' in footerCopy, false);
  assert.doesNotMatch(heroCopy.right, /batch/i);
  assert.doesNotMatch(heroCopy.specs, /batch/i);
  assert.equal(aboutCopy.lines.length, 3);
  assert.equal(notesCopy.title, 'Three layers.');
  assert.equal(notesCopy.panels.length, 3);
  assert.equal(notesCopy.panels[0].numeral, '01');
  assert.match(notesCopy.panels[0].timeRange, /^0–15 min/);
  assert.match(notesCopy.panels[1].timeRange, /^1–3 hrs/);
  assert.match(notesCopy.panels[2].timeRange, /^4–8 hrs/);
  notesCopy.panels.forEach((panel) => {
    assert.ok(panel.ingredients.length >= 4);
  });
  assert.equal(collectionCopy.products.length, 3);
  assert.equal(collectionCopy.discoverySet.title, 'Discovery set 3 × 2 ml');
  assert.equal(footerCopy.craftNote, 'Diracik sendiri');
});

test('WhatsApp order, sample, and discovery builders create prefilled wa.me links', () => {
  const url = buildWhatsAppUrl('ATMAN', '50 ml', 'Rp225.000');
  assert.match(url, /^https:\/\/wa\.me\/\d+\?text=/);
  assert.match(decodeURIComponent(url), /ATMAN \(50 ml · Rp225\.000\)/);

  const sampleUrl = buildWhatsAppSampleUrl('Fajar');
  assert.match(decodeURIComponent(sampleUrl), /sample Fajar \(2 ml/);

  const discoveryUrl = buildWhatsAppDiscoveryUrl('Discovery set 3 × 2 ml', 'Rp95.000');
  assert.match(decodeURIComponent(discoveryUrl), /Discovery set 3 × 2 ml \(Rp95\.000\)/);
});
