import { Box3, BufferAttribute, BufferGeometry, Mesh, Object3D, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';

export function createParticleGeometry(scene: Object3D, count: number): BufferGeometry {
  if (!Number.isInteger(count) || count <= 0) throw new Error('Particle count must be a positive integer');
  scene.updateWorldMatrix(true, true);
  const surfaces: BufferGeometry[] = [];
  scene.traverse(object => {
    if (object instanceof Mesh) {
      let geometry: BufferGeometry = object.geometry.clone();
      if (geometry.index) {
        const unindexed = geometry.toNonIndexed();
        geometry.dispose(); geometry = unindexed;
      }
      geometry.applyMatrix4(object.matrixWorld);
      for (const name of Object.keys(geometry.attributes)) if (!['position', 'normal'].includes(name)) geometry.deleteAttribute(name);
      if (!geometry.getAttribute('normal')) geometry.computeVertexNormals();
      surfaces.push(geometry);
    }
  });
  if (!surfaces.length) throw new Error('Bottle GLB has no sampleable mesh');
  const surface = mergeGeometries(surfaces);
  surfaces.forEach(geometry => geometry.dispose());
  if (!surface) throw new Error('Bottle meshes could not be merged');
  const bounds = new Box3().setFromBufferAttribute(surface.getAttribute('position') as BufferAttribute);
  const center = bounds.getCenter(new Vector3());
  const scale = 3.55 / Math.max(bounds.getSize(new Vector3()).y, .001);
  const sampler = new MeshSurfaceSampler(new Mesh(surface)).build();
  const geometry = new BufferGeometry();
  const positions = new Float32Array(count * 3);
  const bottle = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const randoms = new Float32Array(count * 4);
  const point = new Vector3(), normal = new Vector3();
  for (let i = 0; i < count; i++) {
    sampler.sample(point, normal);
    point.sub(center).multiplyScalar(scale);
    point.y += .445;
    point.toArray(bottle, i * 3);
    normal.toArray(normals, i * 3);
    // A centered volume seeds mist; surface sampling runs once, never per frame.
    const azimuth = Math.random() * Math.PI * 2;
    const vertical = Math.random() * 2 - 1;
    const radius = Math.cbrt(Math.random());
    const ring = Math.sqrt(1 - vertical * vertical);
    positions.set([Math.cos(azimuth) * ring * radius * 3.4, vertical * radius * 2.6, Math.sin(azimuth) * ring * radius * 1.7], i * 3);
    randoms.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
  }
  surface.dispose();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('aBottle', new BufferAttribute(bottle, 3));
  geometry.setAttribute('aBottleNormal', new BufferAttribute(normals, 3));
  geometry.setAttribute('aRandom', new BufferAttribute(randoms, 4));
  return geometry;
}
