import { mkdir, writeFile } from 'node:fs/promises';
import { Group, Mesh, MeshStandardMaterial, CylinderGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

// GLTFExporter uses the browser FileReader API even for a texture-free binary.
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then(result => { this.result = result; this.onloadend?.(); });
  }
};
const model = new Group();
model.name = 'ATMAN procedural concept — not approved product packaging';
for (const [geometry, color, y] of [
  [new RoundedBoxGeometry(1.8, 2.65, .85, 3, .14), '#d8c69f', 0],
  [new CylinderGeometry(.28, .29, .25, 24), '#bda775', 1.4],
  [new RoundedBoxGeometry(.97, .73, .86, 3, .08), '#171a14', 1.85],
]) {
  const mesh = new Mesh(geometry, new MeshStandardMaterial({ color }));
  mesh.position.y = y;
  model.add(mesh);
}
const result = await new GLTFExporter().parseAsync(model, { binary: true });
await mkdir('public/models', { recursive: true });
await writeFile('public/models/atman-concept.glb', new Uint8Array(result));
model.traverse(object => { if (object.isMesh) { object.geometry.dispose(); object.material.dispose(); } });
console.log('Created public/models/atman-concept.glb (procedural placeholder).');
