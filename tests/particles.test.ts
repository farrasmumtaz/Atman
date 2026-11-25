import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Group, Mesh, MeshBasicMaterial } from 'three';
import { createParticleGeometry } from '../src/components/story/particles/surface.ts';
import { particleModeAtScroll, particleModeFromHash } from '../src/lib/particle-state.ts';

test('hash aliases and real section offsets select all particle modes including return to mist', () => {
  for (const hash of ['#hero', '#signature']) assert.equal(particleModeFromHash(hash), 0);
  for (const hash of ['#notes-flower', '#notes-floral']) assert.equal(particleModeFromHash(hash), 2);
  assert.equal(particleModeFromHash('#bottle'), 4);
  assert.equal(particleModeFromHash('#unknown'), null);
  const offsets = [0, 800, 1800, 2800, 4000, 5400];
  assert.deepEqual(offsets.map(y => particleModeAtScroll(y, offsets)), [0, 1, 2, 3, 4, 0]);
  assert.equal(particleModeAtScroll(1799, offsets), 1);
});

test('surface sampling merges indexed/nonindexed transformed GLB meshes without mutating source geometry', () => {
  const root = new Group();
  const material = new MeshBasicMaterial();
  const body = new BoxGeometry(1.8, 2.65, .85);
  const cap = new BoxGeometry(1, .7, .8).toNonIndexed();
  root.add(new Mesh(body, material));
  const capMesh = new Mesh(cap, material); capMesh.position.y = 1.85; root.add(capMesh);
  const particles = createParticleGeometry(root, 256);
  for (const name of ['position', 'aBottle', 'aBottleNormal', 'aRandom']) {
    const attribute = particles.getAttribute(name);
    assert.equal(attribute.count, 256);
    assert.ok(Array.from(attribute.array).every(Number.isFinite));
  }
  const target = particles.getAttribute('aBottle');
  const ys = Array.from({ length: target.count }, (_, i) => target.getY(i));
  assert.ok(Math.max(...ys) - Math.min(...ys) > 3);
  assert.ok(body.index); assert.equal(cap.index, null);
  assert.throws(() => createParticleGeometry(new Group(), 100), /no sampleable mesh/);
  assert.throws(() => createParticleGeometry(root, 0), /positive integer/);
  particles.dispose(); body.dispose(); cap.dispose(); material.dispose();
});
