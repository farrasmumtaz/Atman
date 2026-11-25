import { mkdir, writeFile } from 'node:fs/promises';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

// GLTFExporter expects FileReader in browser environments even when exporting binary GLB.
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((result) => {
      this.result = result;
      this.onloadend?.();
    });
  }
};

function createRng(initialSeed) {
  let state = initialSeed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function applyVertexColors(geometry, colorFn) {
  const position = geometry.getAttribute('position');
  const colors = new Float32Array(position.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    colorFn(position.getX(i), position.getY(i), position.getZ(i), c, i);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

function addMesh(parent, name, geometry, material, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(...pos);
  mesh.rotation.set(...rot);
  mesh.scale.set(...scale);
  parent.add(mesh);
  return mesh;
}

function makeTube(points, radius, material, name, parent, radialSegments = 10, tubularSegments = 28) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
  return addMesh(parent, name, geo, material);
}

function createParametricLeafGeometry({ length = 0.72, maxWidth = 0.24, serration = 0.04, cup = 0.06, arch = 0.14, baseColor = '#4d774e', tipColor = '#699462' }) {
  const uSeg = 26;
  const vSeg = 12;
  const positions = [];
  const colors = [];
  const indices = [];
  const cBase = new THREE.Color(baseColor);
  const cTip = new THREE.Color(tipColor);
  const cMid = new THREE.Color('#7ca36f');
  const c = new THREE.Color();

  for (let i = 0; i <= uSeg; i++) {
    const t = i / uSeg;
    const envelope = Math.pow(Math.sin(Math.PI * t), 0.78) * (1 - 0.15 * t);
    const tooth = 1 + serration * Math.sin(t * Math.PI * 14) * Math.sin(Math.PI * t);
    const halfW = envelope * maxWidth * tooth;
    const yArch = Math.sin(Math.PI * t) * arch - 0.04 * t * t;

    for (let j = 0; j <= vSeg; j++) {
      const s = (j / vSeg) * 2 - 1;
      const x = s * halfW;
      const midribDip = -0.012 * (1 - Math.min(1, Math.abs(s) * 4));
      const y = yArch + s * s * cup * Math.sin(Math.PI * t) + midribDip;
      const z = t * length;

      positions.push(x, y, z);
      c.lerpColors(cBase, cTip, t);
      if (Math.abs(s) < 0.12) c.lerp(cMid, 0.35);
      colors.push(c.r, c.g, c.b);

      if (i < uSeg && j < vSeg) {
        const a = i * (vSeg + 1) + j;
        const b = a + 1;
        const d = a + vSeg + 1;
        const e = d + 1;
        indices.push(a, d, b, b, d, e);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createJasminePetalGeometry(length = 0.34, width = 0.115) {
  const uSeg = 18;
  const vSeg = 10;
  const positions = [];
  const colors = [];
  const indices = [];
  const cBase = new THREE.Color('#efe7cf');
  const cTip = new THREE.Color('#fcfaf2');
  const c = new THREE.Color();

  for (let i = 0; i <= uSeg; i++) {
    const t = i / uSeg;
    const w = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.65) * width * (1 - 0.18 * t);
    const lift = 0.04 + 0.16 * Math.sin(t * Math.PI * 0.85) - 0.05 * t * t;

    for (let j = 0; j <= vSeg; j++) {
      const s = (j / vSeg) * 2 - 1;
      const x = s * w;
      const y = lift + s * s * 0.032 * Math.sin(Math.PI * t);
      const z = t * length;
      positions.push(x, y, z);
      c.lerpColors(cBase, cTip, Math.min(1, t * 1.15));
      colors.push(c.r, c.g, c.b);

      if (i < uSeg && j < vSeg) {
        const a = i * (vSeg + 1) + j;
        const b = a + 1;
        const d = a + vSeg + 1;
        const e = d + 1;
        indices.push(a, d, b, b, d, e);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createWoodGrainBox(length, height, depth, radius, baseHex, darkHex, seed) {
  const geo = new RoundedBoxGeometry(length, height, depth, 5, radius);
  const pos = geo.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  const cBase = new THREE.Color(baseHex);
  const cDark = new THREE.Color(darkHex);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const wave = Math.sin(x * 7.5 + z * 12 + seed) * 0.008;
    pos.setY(i, y + wave);
    const grain = 0.5 + 0.5 * Math.sin(z * 28 + Math.sin(x * 4.5 + seed) * 3.2 + y * 16);
    c.lerpColors(cDark, cBase, 0.25 + 0.75 * grain);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildTopNotes() {
  const root = new THREE.Group();
  root.name = 'ATMAN_Top_Notes';

  // 1. Bergamot Fruit (slightly pyriform / dimpled citrus in muted green-gold)
  const bergamotGeo = new THREE.SphereGeometry(0.56, 64, 48);
  const bPos = bergamotGeo.getAttribute('position');
  const bColors = new Float32Array(bPos.count * 3);
  const cGreen = new THREE.Color('#7f9442');
  const cGold = new THREE.Color('#c8b44b');
  const tmp = new THREE.Color();

  for (let i = 0; i < bPos.count; i++) {
    let x = bPos.getX(i);
    let y = bPos.getY(i);
    let z = bPos.getZ(i);
    const ny = y / 0.56;
    const taper = ny > 0.25 ? 1 - 0.18 * Math.pow((ny - 0.25) / 0.75, 1.4) : 1 + 0.04 * (1 - ny * ny);
    const dimple = 1 + 0.012 * Math.sin(x * 26) * Math.sin(y * 26) * Math.sin(z * 26);
    x *= taper * dimple;
    z *= taper * dimple;
    y *= 1.04 * dimple;
    bPos.setXYZ(i, x, y, z);

    const blend = THREE.MathUtils.clamp(0.5 + 0.45 * ny + 0.1 * Math.sin(x * 4 + z * 3), 0, 1);
    tmp.lerpColors(cGreen, cGold, blend);
    bColors[i * 3] = tmp.r;
    bColors[i * 3 + 1] = tmp.g;
    bColors[i * 3 + 2] = tmp.b;
  }
  bergamotGeo.setAttribute('color', new THREE.BufferAttribute(bColors, 3));
  bergamotGeo.computeVertexNormals();

  const bergamotMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.68,
    metalness: 0.02,
  });
  addMesh(root, 'BergamotFruit', bergamotGeo, bergamotMat, [-0.46, 0.12, -0.14], [0.1, 0.3, -0.08]);

  const calyxMat = new THREE.MeshStandardMaterial({ color: '#58612b', roughness: 0.78 });
  addMesh(root, 'BergamotCalyx', new THREE.CylinderGeometry(0.085, 0.035, 0.07, 6), calyxMat, [-0.41, 0.71, -0.08], [0.1, 0.3, -0.08]);
  addMesh(root, 'BergamotStem', new THREE.CylinderGeometry(0.025, 0.03, 0.14, 12), calyxMat, [-0.40, 0.78, -0.07], [0.1, 0.3, -0.08]);

  // 2. Lemon Slice (tilted citrus wheel with rind, pith, and 10 juicy pulp wedges)
  const lemonGroup = new THREE.Group();
  lemonGroup.name = 'LemonSlice';
  lemonGroup.position.set(0.54, -0.22, 0.42);
  lemonGroup.rotation.set(0.46, -0.35, -0.18);
  root.add(lemonGroup);

  const rindMat = new THREE.MeshStandardMaterial({ color: '#e4cb52', roughness: 0.56 });
  const pithMat = new THREE.MeshStandardMaterial({ color: '#f5edd4', roughness: 0.75 });
  const pulpMat = new THREE.MeshStandardMaterial({ color: '#f2dc72', roughness: 0.26, metalness: 0.02 });

  addMesh(lemonGroup, 'LemonRind', new THREE.CylinderGeometry(0.56, 0.56, 0.11, 56), rindMat);
  addMesh(lemonGroup, 'LemonPith', new THREE.CylinderGeometry(0.50, 0.50, 0.116, 48), pithMat);
  addMesh(lemonGroup, 'LemonCore', new THREE.CylinderGeometry(0.06, 0.06, 0.122, 20), pithMat);

  const segments = 10;
  for (let i = 0; i < segments; i++) {
    const startAngle = (i / segments) * Math.PI * 2 + 0.035;
    const sweep = (Math.PI * 2) / segments - 0.07;
    const shape = new THREE.Shape();
    shape.moveTo(Math.cos(startAngle) * 0.08, Math.sin(startAngle) * 0.08);
    shape.absarc(0, 0, 0.455, startAngle, startAngle + sweep, false);
    shape.lineTo(Math.cos(startAngle + sweep) * 0.08, Math.sin(startAngle + sweep) * 0.08);
    shape.closePath();

    const wedgeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
      curveSegments: 10,
    });
    wedgeGeo.rotateX(Math.PI / 2);
    wedgeGeo.translate(0, 0.06, 0);
    addMesh(lemonGroup, `LemonWedge_${i + 1}`, wedgeGeo, pulpMat);
  }

  // 3. Mint Sprig (arching stem + 7 paired serrated sage-emerald leaves)
  const mintGroup = new THREE.Group();
  mintGroup.name = 'MintSprig';
  mintGroup.position.set(0.18, 0.10, -0.35);
  root.add(mintGroup);

  const mintStemMat = new THREE.MeshStandardMaterial({ color: '#4c6d45', roughness: 0.7 });
  makeTube([[0, -0.45, 0.2], [0.12, -0.05, 0.02], [0.30, 0.35, -0.18], [0.46, 0.72, -0.34]], 0.022, mintStemMat, 'MintStem', mintGroup);

  const mintLeafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.58,
    side: THREE.DoubleSide,
  });

  const leafPlacements = [
    { pos: [0.06, -0.22, 0.12], rot: [-0.35, -0.85, 0.25], scale: 0.92 },
    { pos: [0.08, -0.18, 0.10], rot: [-0.28, 0.95, -0.22], scale: 0.88 },
    { pos: [0.16, 0.08, -0.02], rot: [-0.42, -0.65, 0.30], scale: 1.0 },
    { pos: [0.19, 0.12, -0.04], rot: [-0.30, 1.05, -0.20], scale: 0.96 },
    { pos: [0.30, 0.38, -0.18], rot: [-0.48, -0.55, 0.22], scale: 0.78 },
    { pos: [0.32, 0.42, -0.20], rot: [-0.42, 0.75, -0.18], scale: 0.76 },
    { pos: [0.44, 0.68, -0.32], rot: [-0.62, 0.15, 0.05], scale: 0.62 },
  ];

  leafPlacements.forEach((cfg, idx) => {
    const leafGeo = createParametricLeafGeometry({
      length: 0.62 * cfg.scale,
      maxWidth: 0.22 * cfg.scale,
      serration: 0.055,
      cup: 0.055,
      arch: 0.12,
      baseColor: '#436c45',
      tipColor: '#6d9b65',
    });
    addMesh(mintGroup, `MintLeaf_${idx + 1}`, leafGeo, mintLeafMat, cfg.pos, cfg.rot);
  });

  // 4. Pink Pepper Twig & Berries (delicate arching twig + glossy coral-rose berries)
  const pepperGroup = new THREE.Group();
  pepperGroup.name = 'PinkPepperCluster';
  pepperGroup.position.set(-0.25, -0.36, 0.42);
  root.add(pepperGroup);

  const twigMat = new THREE.MeshStandardMaterial({ color: '#6b5344', roughness: 0.82 });
  makeTube([[-0.55, -0.08, 0.15], [-0.18, 0.02, 0.02], [0.22, 0.08, -0.06], [0.48, 0.18, -0.14]], 0.014, twigMat, 'PinkPepperTwig', pepperGroup);
  makeTube([[-0.18, 0.02, 0.02], [-0.08, 0.14, 0.18]], 0.01, twigMat, 'PinkPepperSubTwig_1', pepperGroup);
  makeTube([[0.12, 0.06, -0.03], [0.25, 0.18, 0.12]], 0.01, twigMat, 'PinkPepperSubTwig_2', pepperGroup);

  const pepperMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.30,
    metalness: 0.04,
  });

  const rng = createRng(401);
  const berryPositions = [
    [-0.45, -0.05, 0.21], [-0.36, -0.02, 0.08], [-0.26, 0.06, 0.16],
    [-0.14, 0.16, 0.22], [-0.06, 0.11, 0.11], [-0.02, -0.03, 0.06],
    [0.08, 0.14, -0.01], [0.18, 0.20, 0.14], [0.28, 0.15, 0.09],
    [0.36, 0.10, -0.12], [0.46, 0.22, -0.08],
  ];

  berryPositions.forEach((pos, idx) => {
    const r = 0.062 + rng() * 0.016;
    const berryGeo = applyVertexColors(new THREE.SphereGeometry(r, 20, 16), (x, y, z, c) => {
      const shade = 0.5 + 0.5 * Math.sin(x * 18 + y * 14 + idx);
      c.set('#c95d63').lerp(new THREE.Color('#a83c48'), shade * 0.55);
    });
    addMesh(pepperGroup, `PinkPeppercorn_${idx + 1}`, berryGeo, pepperMat, pos);
  });

  return root;
}

function buildMiddleNotes() {
  const root = new THREE.Group();
  root.name = 'ATMAN_Middle_Notes';

  // 1. Dry Cedar Slat (architectural dry cedarwood bar)
  const cedarGeo = createWoodGrainBox(1.85, 0.24, 0.48, 0.045, '#b68c63', '#8b6340', 1.7);
  const cedarMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.01,
  });
  addMesh(root, 'DryCedarSlat', cedarGeo, cedarMat, [-0.04, -0.34, 0.04], [0.06, 0.34, -0.05]);

  // 2. Ginger Rhizome + Cut Face
  const gingerGroup = new THREE.Group();
  gingerGroup.name = 'GingerRhizome';
  gingerGroup.position.set(-0.46, 0.04, 0.18);
  gingerGroup.rotation.set(0.12, -0.45, 0.08);
  root.add(gingerGroup);

  const gingerSkinMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.78,
  });

  const lobes = [
    { name: 'GingerMainLobe', pos: [0, 0, 0], rot: [0.1, 0.2, 1.35], scale: [0.28, 0.56, 0.25] },
    { name: 'GingerKnob_1', pos: [0.30, 0.14, 0.08], rot: [0.25, -0.1, 0.65], scale: [0.20, 0.36, 0.19] },
    { name: 'GingerKnob_2', pos: [-0.26, 0.18, -0.10], rot: [-0.2, 0.3, -0.55], scale: [0.18, 0.32, 0.17] },
    { name: 'GingerKnob_3', pos: [0.08, -0.08, 0.22], rot: [0.95, 0.2, 0.1], scale: [0.16, 0.28, 0.15] },
  ];

  lobes.forEach((lobe, idx) => {
    const geo = new THREE.SphereGeometry(1, 32, 24);
    const p = geo.getAttribute('position');
    const c = new Float32Array(p.count * 3);
    const colA = new THREE.Color('#c9ae7e');
    const colB = new THREE.Color('#ad8d5b');
    const tmp = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const vy = p.getY(i);
      const vz = p.getZ(i);
      const ring = 1 + 0.035 * Math.sin(vy * 16 + idx);
      p.setXYZ(i, vx * ring, vy, vz * ring);
      tmp.lerpColors(colB, colA, 0.5 + 0.5 * Math.sin(vy * 10 + vx * 3));
      c[i * 3] = tmp.r;
      c[i * 3 + 1] = tmp.g;
      c[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    geo.computeVertexNormals();
    addMesh(gingerGroup, lobe.name, geo, gingerSkinMat, lobe.pos, lobe.rot, lobe.scale);
  });

  // Cut ginger slice resting right in front
  const sliceRimMat = new THREE.MeshStandardMaterial({ color: '#c4a472', roughness: 0.72 });
  const sliceFleshMat = new THREE.MeshStandardMaterial({ color: '#e6cf7a', roughness: 0.40 });
  const gingerSlice = new THREE.Group();
  gingerSlice.name = 'GingerCutSlice';
  gingerSlice.position.set(0.18, -0.22, 0.44);
  gingerSlice.rotation.set(0.35, 0.25, -0.2);
  root.add(gingerSlice);
  addMesh(gingerSlice, 'GingerSliceRim', new THREE.CylinderGeometry(0.22, 0.23, 0.075, 32), sliceRimMat);
  addMesh(gingerSlice, 'GingerSliceFlesh', new THREE.CylinderGeometry(0.20, 0.20, 0.08, 32), sliceFleshMat);

  // 3. Nutmeg Seed & Mace Aril
  const nutmegGroup = new THREE.Group();
  nutmegGroup.name = 'NutmegAndMace';
  nutmegGroup.position.set(0.56, -0.02, 0.36);
  nutmegGroup.rotation.set(0.2, -0.5, 0.3);
  root.add(nutmegGroup);

  const nutmegGeo = new THREE.SphereGeometry(0.24, 36, 28);
  const nPos = nutmegGeo.getAttribute('position');
  const nCol = new Float32Array(nPos.count * 3);
  const cNutA = new THREE.Color('#70482e');
  const cNutB = new THREE.Color('#4f301d');
  const nTmp = new THREE.Color();
  for (let i = 0; i < nPos.count; i++) {
    const x = nPos.getX(i);
    const y = nPos.getY(i) * 1.24;
    const z = nPos.getZ(i);
    const ridge = 1 + 0.025 * Math.sin(Math.atan2(z, x) * 10);
    nPos.setXYZ(i, x * ridge, y, z * ridge);
    nTmp.lerpColors(cNutB, cNutA, 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 10)));
    nCol[i * 3] = nTmp.r;
    nCol[i * 3 + 1] = nTmp.g;
    nCol[i * 3 + 2] = nTmp.b;
  }
  nutmegGeo.setAttribute('color', new THREE.BufferAttribute(nCol, 3));
  nutmegGeo.computeVertexNormals();
  addMesh(nutmegGroup, 'NutmegSeed', nutmegGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.58 }));

  const maceMat = new THREE.MeshStandardMaterial({ color: '#9d3b2d', roughness: 0.54 });
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + 0.25;
    const pts = [
      [Math.cos(a) * 0.14, -0.25, Math.sin(a) * 0.14],
      [Math.cos(a + 0.35) * 0.26, -0.05, Math.sin(a + 0.35) * 0.26],
      [Math.cos(a + 0.7) * 0.25, 0.14, Math.sin(a + 0.7) * 0.25],
      [Math.cos(a + 0.95) * 0.13, 0.27, Math.sin(a + 0.95) * 0.13],
    ];
    makeTube(pts, 0.022, maceMat, `NutmegMace_${k + 1}`, nutmegGroup, 8, 20);
  }

  // 4. Jasmine Blossoms (3 cupped ivory star blossoms + gold stamens + 3 botanical leaves)
  const jasmineGroup = new THREE.Group();
  jasmineGroup.name = 'JasmineBlossoms';
  jasmineGroup.position.set(0.18, 0.20, -0.20);
  root.add(jasmineGroup);

  const petalMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const stamenMat = new THREE.MeshStandardMaterial({ color: '#d4b158', roughness: 0.55 });
  const jasmineLeafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.62,
    side: THREE.DoubleSide,
  });

  const flowers = [
    { pos: [0.0, 0.14, 0.05], rot: [0.22, 0.1, -0.1], scale: 1.08 },
    { pos: [-0.46, 0.26, -0.22], rot: [0.35, 0.75, 0.18], scale: 0.86 },
    { pos: [0.46, 0.18, -0.18], rot: [0.18, -0.65, -0.22], scale: 0.90 },
  ];

  flowers.forEach((f, fIdx) => {
    const fg = new THREE.Group();
    fg.name = `JasmineBlossom_${fIdx + 1}`;
    fg.position.set(...f.pos);
    fg.rotation.set(...f.rot);
    fg.scale.setScalar(f.scale);
    jasmineGroup.add(fg);

    const petalGeo = createJasminePetalGeometry(0.36, 0.105);
    for (let p = 0; p < 5; p++) {
      addMesh(fg, `JasminePetal_${fIdx + 1}_${p + 1}`, petalGeo, petalMat, [0, 0, 0], [0, (p * Math.PI * 2) / 5, 0]);
    }
    addMesh(fg, `JasmineCenter_${fIdx + 1}`, new THREE.SphereGeometry(0.055, 16, 12), stamenMat, [0, 0.05, 0], [0, 0, 0], [1, 0.65, 1]);
  });

  [
    { pos: [-0.10, -0.06, -0.12], rot: [-0.25, -2.2, 0.15], scale: 0.95 },
    { pos: [0.20, -0.02, -0.14], rot: [-0.22, 2.3, -0.12], scale: 0.90 },
    { pos: [0.02, 0.04, -0.26], rot: [-0.32, 3.05, 0.05], scale: 0.84 },
  ].forEach((lf, idx) => {
    const lGeo = createParametricLeafGeometry({
      length: 0.65 * lf.scale,
      maxWidth: 0.19 * lf.scale,
      serration: 0.01,
      cup: 0.035,
      arch: 0.09,
      baseColor: '#374d35',
      tipColor: '#526f4c',
    });
    addMesh(jasmineGroup, `JasmineLeaf_${idx + 1}`, lGeo, jasmineLeafMat, lf.pos, lf.rot);
  });

  return root;
}

function buildBaseNotes() {
  const root = new THREE.Group();
  root.name = 'ATMAN_Base_Notes';

  // 1. Sandalwood Logs + Delicate Spiral Curl
  const sandalwoodGroup = new THREE.Group();
  sandalwoodGroup.name = 'Sandalwood';
  root.add(sandalwoodGroup);

  const sandalMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.76,
    metalness: 0.01,
  });

  const sandalGeo1 = applyVertexColors(new THREE.CylinderGeometry(0.22, 0.24, 1.56, 36), (x, y, z, c) => {
    const ring = 0.5 + 0.5 * Math.sin(Math.hypot(x, z) * 32 + y * 5);
    c.set('#cfb189').lerp(new THREE.Color('#b69062'), ring * 0.65);
  });
  addMesh(sandalwoodGroup, 'SandalwoodLog_1', sandalGeo1, sandalMat, [-0.14, -0.18, 0.12], [0.04, 0.22, Math.PI / 2 - 0.12]);

  const sandalGeo2 = applyVertexColors(new THREE.CylinderGeometry(0.17, 0.18, 1.24, 32), (x, y, z, c) => {
    const ring = 0.5 + 0.5 * Math.sin(Math.hypot(x, z) * 28 + y * 6 + 1.2);
    c.set('#d6ba94').lerp(new THREE.Color('#ba9568'), ring * 0.6);
  });
  addMesh(sandalwoodGroup, 'SandalwoodLog_2', sandalGeo2, sandalMat, [0.22, 0.10, -0.20], [-0.12, -0.35, Math.PI / 2 + 0.22]);

  // Delicate wood shaving curl
  const curlSegU = 40;
  const curlSegV = 6;
  const curlPos = [];
  const curlIdx = [];
  for (let i = 0; i <= curlSegU; i++) {
    const t = i / curlSegU;
    const angle = t * Math.PI * 3.1;
    const radius = 0.26 * (1 - 0.52 * t);
    const cx = Math.cos(angle) * radius - 0.52;
    const cz = Math.sin(angle) * radius + 0.44;
    for (let j = 0; j <= curlSegV; j++) {
      const s = j / curlSegV - 0.5;
      curlPos.push(cx + Math.cos(angle) * s * 0.02, -0.22 + s * 0.17 + t * 0.10, cz + Math.sin(angle) * s * 0.02);
      if (i < curlSegU && j < curlSegV) {
        const a = i * (curlSegV + 1) + j;
        const b = a + 1;
        const d = a + curlSegV + 1;
        const e = d + 1;
        curlIdx.push(a, d, b, b, d, e);
      }
    }
  }
  const curlGeo = new THREE.BufferGeometry();
  curlGeo.setAttribute('position', new THREE.Float32BufferAttribute(curlPos, 3));
  curlGeo.setIndex(curlIdx);
  curlGeo.computeVertexNormals();
  addMesh(sandalwoodGroup, 'SandalwoodCurl', curlGeo, new THREE.MeshStandardMaterial({ color: '#dec49f', roughness: 0.72, side: THREE.DoubleSide }));

  // 2. Darker Cedarwood Block
  const cedarGeo = createWoodGrainBox(1.48, 0.30, 0.46, 0.05, '#7e4f34', '#563320', 3.4);
  const cedarMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.82,
    metalness: 0.01,
  });
  addMesh(root, 'CedarBlock', cedarGeo, cedarMat, [0.10, -0.24, -0.22], [0.08, -0.52, 0.06]);

  // 3. Sculpted Faceted Amber Crystal
  const amberGeo = new THREE.IcosahedronGeometry(0.42, 1);
  const aPos = amberGeo.getAttribute('position');
  const aCol = new Float32Array(aPos.count * 3);
  const cAmberCore = new THREE.Color('#c8741e');
  const cAmberEdge = new THREE.Color('#e8a346');
  const aTmp = new THREE.Color();
  for (let i = 0; i < aPos.count; i++) {
    let x = aPos.getX(i);
    let y = aPos.getY(i);
    let z = aPos.getZ(i);
    const facetWarp = 1 + 0.14 * Math.sin(x * 4.2 + 1.1) * Math.cos(z * 3.8);
    x *= facetWarp * 1.08;
    y *= 1.18 * (1 + 0.08 * Math.sin(z * 5));
    z *= 0.88 * facetWarp;
    aPos.setXYZ(i, x, y, z);
    const edge = THREE.MathUtils.clamp((y + 0.45) / 0.9, 0, 1);
    aTmp.lerpColors(cAmberCore, cAmberEdge, edge);
    aCol[i * 3] = aTmp.r;
    aCol[i * 3 + 1] = aTmp.g;
    aCol[i * 3 + 2] = aTmp.b;
  }
  amberGeo.setAttribute('color', new THREE.BufferAttribute(aCol, 3));
  const flatAmberGeo = amberGeo.toNonIndexed();
  flatAmberGeo.computeVertexNormals();

  const amberMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.14,
    metalness: 0.04,
    clearcoat: 0.75,
    clearcoatRoughness: 0.08,
    emissive: '#783908',
    emissiveIntensity: 0.22,
  });
  addMesh(root, 'AmberCrystal', flatAmberGeo, amberMat, [0.32, 0.34, 0.24], [0.22, 0.45, -0.18]);

  // 4. Glossy Labdanum Resin Drops
  const labdanumProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.11, 0.02),
    new THREE.Vector2(0.13, 0.07),
    new THREE.Vector2(0.095, 0.15),
    new THREE.Vector2(0.035, 0.22),
    new THREE.Vector2(0, 0.25),
  ];
  const dropGeo = new THREE.LatheGeometry(labdanumProfile, 28);
  const labdanumMat = new THREE.MeshPhysicalMaterial({
    color: '#3b2012',
    roughness: 0.15,
    metalness: 0.06,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
  });
  addMesh(root, 'LabdanumDrop_1', dropGeo, labdanumMat, [-0.14, 0.02, 0.40], [0.15, 0, -0.1]);
  addMesh(root, 'LabdanumDrop_2', dropGeo, labdanumMat, [0.06, -0.02, 0.48], [0.08, 0.4, 0.12], [0.76, 0.76, 0.76]);
  addMesh(root, 'LabdanumDrop_3', dropGeo, labdanumMat, [-0.28, -0.36, 0.56], [0.05, -0.3, 0.05], [0.68, 0.62, 0.68]);

  // 5. Vetiver Roots (14 slender twisting earthy strands weaving around the wood)
  const vetiverGroup = new THREE.Group();
  vetiverGroup.name = 'VetiverRoots';
  root.add(vetiverGroup);

  const vetiverMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.01,
  });

  const rng = createRng(907);
  for (let i = 0; i < 14; i++) {
    const baseAngle = (i / 14) * Math.PI * 1.6 - 0.8;
    const pts = [];
    for (let s = 0; s < 5; s++) {
      const t = s / 4;
      const spread = 0.35 + t * 0.85;
      const x = -0.35 + t * 1.15 + (rng() - 0.5) * 0.24;
      const y = -0.40 + Math.sin(t * Math.PI + i) * 0.08 + (rng() - 0.5) * 0.05;
      const z = Math.sin(baseAngle + t * 1.4) * spread * 0.45 + (rng() - 0.5) * 0.18;
      pts.push([x, y, z]);
    }
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const geo = new THREE.TubeGeometry(curve, 24, 0.013 + rng() * 0.008, 6, false);
    applyVertexColors(geo, (x, y, z, c) => {
      const blend = THREE.MathUtils.clamp((x + 0.6) / 1.4, 0, 1);
      c.set('#6e5c42').lerp(new THREE.Color('#978260'), blend);
    });
    addMesh(vetiverGroup, `VetiverStrand_${i + 1}`, geo, vetiverMat);
  }

  return root;
}

function disposeGroup(group) {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => m.dispose());
    }
  });
}

async function exportGlb(filename, group) {
  const exporter = new GLTFExporter();
  const buffer = await exporter.parseAsync(group, { binary: true });
  const target = `public/models/${filename}`;
  await writeFile(target, new Uint8Array(buffer));
  disposeGroup(group);
  console.log(`Created ${target} (${buffer.byteLength} bytes)`);
}

await mkdir('public/models', { recursive: true });
await exportGlb('notes-top.glb', buildTopNotes());
await exportGlb('notes-middle.glb', buildMiddleNotes());
await exportGlb('notes-base.glb', buildBaseNotes());
