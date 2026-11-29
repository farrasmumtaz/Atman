import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { aboutCopy, collectionCopy, footerCopy, heroCopy, navCopy, notesCopy } from '../src/content/copy.ts';
import { archivedVisualAssets, findProduct, products, signature } from '../src/content/products.ts';
import { contactWhatsappUrl, instagramUrl, whatsappNumber } from '../src/lib/site-config.ts';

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

test('GLB bottle and note assets remain intact on disk under 6 MB', () => {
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
  for (const asset of archivedVisualAssets) {
    assert.ok(statSync(resolve(process.cwd(), 'public', asset.replace(/^\//, ''))).size > 0);
  }
});

test('Copy matches Indonesian Signature 01 development positioning without unverified claims or prices', () => {
  const forbiddenClaims = /Rp\s?\d+|50\s?ml|2\s?ml|Unisex|Bandung|Jakarta|14\s+percobaan|Sanskerta|diracik sendiri|Composed in house|Top notes|Middle notes|Base notes|15\s?min|3\s?hrs|8\s?hrs|6281234567890|atman\.perfumery/i;

  assert.equal(navCopy.primaryLabel, 'Aroma Pertama');
  assert.equal(navCopy.primaryHref, '#aroma-pertama');

  assert.deepEqual(heroCopy.leftLines, [
    'Wewangian untuk keseharian.',
    'Berawal dari kesegaran yang sederhana.',
  ]);
  assert.equal(heroCopy.right, 'Signature 01 · Konsep aroma');
  assert.equal(heroCopy.headline, 'Segar, dengan caramu sendiri.');
  assert.deepEqual(heroCopy.chips, ['Fresh', 'Clean', 'Soft woody']);
  assert.equal(heroCopy.status, 'Aroma pertama sedang dikembangkan');
  assert.equal(heroCopy.cta, 'Kenali Aroma Pertama');

  assert.equal(aboutCopy.label, 'Tentang ATMAN');
  assert.equal(aboutCopy.lines.length, 4);
  assert.equal(aboutCopy.lines[0], 'Berawal dari parfum yang ingin kami pakai setiap hari.');
  assert.equal(aboutCopy.lines[3], 'Dari rutinitas kecil, menjadi sesuatu yang personal.');

  assert.equal(notesCopy.title, 'Kenali karakternya.');
  assert.equal(notesCopy.subtitle, 'Tiga karakter yang menjadi arah pengembangan aroma pertama ATMAN.');
  assert.deepEqual(notesCopy.panels.map((p) => p.title), ['Segar.', 'Bersih.', 'Lembut.']);
  assert.deepEqual(notesCopy.panels.map((p) => p.marker), ['01 / Kesegaran', '02 / Karakter', '03 / Kesan']);

  assert.equal(collectionCopy.heading, 'Aroma pertama kami.');
  assert.equal(footerCopy.brand, 'ATMAN');
  assert.equal(footerCopy.tagline, 'Segar, dengan caramu sendiri.');

  const allText = [
    ...heroCopy.leftLines,
    heroCopy.right,
    heroCopy.headline,
    heroCopy.description,
    ...heroCopy.chips,
    heroCopy.status,
    heroCopy.cta,
    aboutCopy.label,
    ...aboutCopy.lines,
    notesCopy.title,
    notesCopy.subtitle,
    ...notesCopy.panels.flatMap((p) => [p.marker, p.title, p.tags, p.description]),
    collectionCopy.heading,
    footerCopy.tagline,
    signature.subtitle,
    signature.description,
    signature.developmentStatus,
  ].join(' | ');

  assert.doesNotMatch(allText, forbiddenClaims);
});

test('Only primary product ATMAN is active and unconfigured placeholder contacts remain hidden', () => {
  assert.deepEqual(products.map((p) => p.slug), ['atman']);
  assert.equal(findProduct('atman'), signature);
  assert.equal(findProduct('fajar'), undefined);
  assert.equal(findProduct('teduh'), undefined);
  assert.equal(whatsappNumber, null);
  assert.equal(contactWhatsappUrl, null);
  assert.equal(instagramUrl, null);
});
