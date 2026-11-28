import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { aboutCopy, brandConstants, collectionCopy, footerCopy, heroCopy, notesCopy } from '../src/content/copy.ts';
import { findProduct, products, signature } from '../src/content/products.ts';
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

test('ATMAN note layers match requested ingredients and point to valid GLB assets', () => {
  const atman = findProduct('atman');
  assert.ok(atman);
  assert.equal(atman, signature);
  assert.match(atman.mood, /Citrus woody/i);

  const expected = [
    {
      layer: 'Top notes',
      modelPath: '/models/note-top.glb',
      file: 'public/models/note-top.glb',
      ingredients: ['Bergamot', 'Lemon', 'Mint', 'Pink pepper'],
      nodes: ['HeroBergamot', 'HeroBergamotSliceFlesh'],
    },
    {
      layer: 'Middle notes',
      modelPath: '/models/note-heart.glb',
      file: 'public/models/note-heart.glb',
      ingredients: ['Ginger', 'Nutmeg', 'Jasmine', 'Dry cedar'],
      nodes: ['HeroGingerBody', 'HeroNutmegSeed', 'HeroJasmineCenter'],
    },
    {
      layer: 'Base notes',
      modelPath: '/models/note-base.glb',
      file: 'public/models/note-base.glb',
      ingredients: ['Sandalwood', 'Cedar', 'Amber', 'Labdanum', 'Vetiver'],
      nodes: ['HeroAmberCrystal', 'HeroCedarWood'],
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

test('Copy and product source align with English luxury copy, Bandung, Signature edition, and dash-free strings', () => {
  const dashPattern = /[-–—]/;

  assert.equal(heroCopy.headline, 'A quiet presence.');
  assert.equal(brandConstants.city, 'Bandung');
  assert.doesNotMatch(heroCopy.bottom, /14|Jakarta/i);
  [heroCopy.headline, heroCopy.left, heroCopy.right, heroCopy.bottom, heroCopy.cta, heroCopy.scrollCue].forEach((text) => {
    assert.doesNotMatch(text, dashPattern);
  });
  heroCopy.chips.forEach((chip) => assert.doesNotMatch(chip, dashPattern));

  assert.equal(aboutCopy.heading, 'About ATMAN');
  assert.equal(aboutCopy.lines.length, 3);
  aboutCopy.lines.forEach((line) => assert.doesNotMatch(line, /14|[-–—]/));
  assert.equal(aboutCopy.metaBadge, 'Signature Edition');
  assert.equal(aboutCopy.craftVisual.image, undefined);
  assert.doesNotMatch(aboutCopy.craftVisual.caption, dashPattern);

  assert.equal(notesCopy.title, 'Three layers.');
  assert.equal(notesCopy.panels.length, 3);
  assert.equal(notesCopy.panels[0].title, 'Freshly peeled citrus zest.');
  assert.equal(notesCopy.panels[1].title, 'Warmth settles in.');
  assert.equal(notesCopy.panels[2].title, 'What lingers on your collar.');
  notesCopy.panels.forEach((panel) => {
    assert.ok(panel.ingredients.length >= 4);
    assert.doesNotMatch(panel.marker, dashPattern);
    assert.doesNotMatch(panel.timeRange, dashPattern);
    assert.doesNotMatch(panel.title, dashPattern);
    assert.doesNotMatch(panel.description, dashPattern);
  });

  assert.deepEqual(products.map((p) => p.slug), ['atman', 'fajar', 'teduh']);
  assert.notEqual(products[0].liquid.color.toLowerCase(), products[2].liquid.color.toLowerCase());
  products.forEach((product) => {
    assert.doesNotMatch(product.badge, dashPattern);
    assert.doesNotMatch(product.moment, dashPattern);
    assert.doesNotMatch(product.description, dashPattern);
    assert.doesNotMatch(product.story, dashPattern);
  });

  assert.equal(collectionCopy.heading, 'Collection');
  assert.equal(collectionCopy.discoverySet.title, 'Discovery Set 3 × 2 ml');
  assert.equal(footerCopy.craftNote, 'Composed in house');
  assert.doesNotMatch(collectionCopy.discoverySet.description, dashPattern);
});

test('WhatsApp order, sample, and discovery builders create prefilled wa.me links', () => {
  const url = buildWhatsAppUrl('ATMAN', '50 ml', 'Rp225.000');
  assert.match(url, /^https:\/\/wa\.me\/\d+\?text=/);
  assert.match(decodeURIComponent(url), /order ATMAN \(50 ml · Rp225\.000\)/);

  const sampleUrl = buildWhatsAppSampleUrl('Fajar');
  assert.match(decodeURIComponent(sampleUrl), /Fajar sample \(2 ml/);

  const discoveryUrl = buildWhatsAppDiscoveryUrl('Discovery Set 3 × 2 ml', 'Rp95.000');
  assert.match(decodeURIComponent(discoveryUrl), /Discovery Set 3 × 2 ml \(Rp95\.000\)/);
});
