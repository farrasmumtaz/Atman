'use client';

import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import {
  Box3,
  BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  MathUtils,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
} from 'three';
import { notesLightProgress } from '@/lib/notes-light';
import { showPreviewLabel } from '@/lib/site-config';

export type BottleMotion = {
  value: number;
  distance: number;
  heroStart: number;
  heroEnd: number;
  storyStart: number;
  storyEnd: number;
  notesStart: number;
  notesEnd: number;
  pointerX: number;
  pointerY: number;
  dragYaw: number;
  dragPitch: number;
  dragVelYaw: number;
  dragging: boolean;
  introY: number;
  introSpin: number;
  introTextOpacity: number;
};

type BottleProps = {
  motion: RefObject<BottleMotion>;
  mobile: boolean;
  reduced: boolean;
  loadSplit?: boolean;
};

const BOTTLE_GLB_URL = '/models/atman-bottle.glb';
const DRACO_PATH = '/draco/';
const FULL_LIQUID_MIN_Y = -1.118;
const FULL_LIQUID_SPAN_Y = 1.68;

useGLTF.preload(BOTTLE_GLB_URL, DRACO_PATH, true);

class ModelErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch() { /* Fallback procedural bottle remains rendered. */ }
  render() { return this.state.hasError ? this.props.fallback : this.props.children; }
}

function useLabelTexture(flipY: boolean) {
  const gl = useThree(state => state.gl);
  const label = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1024;
    const texture = new CanvasTexture(canvas);
    // glTF UV v=0 maps to image top; Three.js procedural CylinderGeometry uses v=1 at top
    texture.flipY = flipY;
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy());
    const draw = () => {
      const context = canvas.getContext('2d');
      if (!context) return;
      context.fillStyle = '#f3ebe0';
      context.fillRect(0, 0, 1024, 1024);
      context.fillStyle = 'rgba(0, 0, 0, 0.028)';
      for (let py = 0; py < 1024; py += 5) context.fillRect(0, py, 1024, 1);
      context.strokeStyle = 'rgba(0, 0, 0, 0.28)';
      context.lineWidth = 3;
      context.strokeRect(38, 38, 948, 948);
      context.fillStyle = '#000000';
      context.textAlign = 'center';
      const font = getComputedStyle(document.body).fontFamily || 'Montserrat, sans-serif';
      context.font = `500 124px ${font}`;
      context.fillText('ATMAN', 512, 440);
      context.fillStyle = 'rgba(0, 0, 0, 0.42)';
      context.fillRect(442, 502, 140, 2);
      context.fillStyle = '#000000';
      context.font = `500 33px ${font}`;
      context.fillText('CITRUS · WOODY', 512, 582);
      if (showPreviewLabel) {
        context.fillStyle = 'rgba(0, 0, 0, 0.56)';
        context.font = `400 32px ${font}`;
        context.fillText('Preview • Concept', 512, 742);
      }
      texture.needsUpdate = true;
    };
    draw();
    return { texture, draw };
  }, [gl, flipY]);

  useEffect(() => {
    let mounted = true;
    void document.fonts.ready.then(() => {
      if (mounted) label.draw();
    });
    return () => {
      mounted = false;
      label.texture.dispose();
    };
  }, [label]);

  return label.texture;
}

function createSharedMaterials(mobile: boolean, labelTexture: CanvasTexture) {
  const glass = mobile
    ? new MeshPhysicalMaterial({
      color: '#f6efe2',
      roughness: 0.09,
      metalness: 0.03,
      transparent: true,
      opacity: 0.3,
      clearcoat: 0.38,
      clearcoatRoughness: 0.18,
      envMapIntensity: 0.85,
      depthWrite: false,
    })
    : new MeshPhysicalMaterial({
      color: '#f7f1e6',
      transmission: 0.94,
      thickness: 1.1,
      ior: 1.48,
      roughness: 0.085,
      clearcoat: 0.42,
      clearcoatRoughness: 0.18,
      attenuationColor: new Color('#e6cca0'),
      attenuationDistance: 2.3,
      envMapIntensity: 0.72,
    });

  const liquid = new MeshPhysicalMaterial({
    color: '#ffffff',
    emissive: '#592c0a',
    emissiveIntensity: 0.045,
    roughness: 0.16,
    clearcoat: 0.24,
    clearcoatRoughness: 0.16,
    envMapIntensity: 0.58,
  });
  liquid.customProgramCacheKey = () => 'atman-amber-liquid-v1';
  liquid.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'attribute float aLiquidT;\nvarying float vLiquidT;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLiquidT = aLiquidT;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        'varying float vLiquidT;\nfloat atmanDither(vec2 p) {\n  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;\n}\nvoid main() {',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float tSmooth = smoothstep(0.0, 1.0, clamp(vLiquidT, 0.0, 1.0));
        vec3 deepAmber = vec3(0.32, 0.105, 0.015);
        vec3 midAmber = vec3(0.58, 0.255, 0.048);
        vec3 topAmber = vec3(0.79, 0.515, 0.145);
        vec3 grad = mix(deepAmber, midAmber, smoothstep(0.0, 0.52, tSmooth));
        grad = mix(grad, topAmber, smoothstep(0.45, 1.0, tSmooth));
        grad += atmanDither(gl_FragCoord.xy) * (1.2 / 255.0);
        diffuseColor.rgb = grad;`,
      );
  };

  const cap = new MeshPhysicalMaterial({
    color: '#171615',
    roughness: 0.24,
    metalness: 0.22,
    clearcoat: 0.42,
    clearcoatRoughness: 0.18,
    envMapIntensity: 0.8,
  });

  const collar = new MeshStandardMaterial({
    color: '#bfa46f',
    metalness: 0.92,
    roughness: 0.3,
    envMapIntensity: 0.88,
  });

  const label = new MeshStandardMaterial({
    map: labelTexture,
    roughness: 0.96,
    metalness: 0,
    envMapIntensity: 0.22,
  });

  return { glass, liquid, cap, collar, label };
}

function addLiquidGradientAttribute(geo: BufferGeometry, overrideMinY?: number, overrideSpanY?: number) {
  let minY = overrideMinY ?? 0;
  let spanY = overrideSpanY ?? 1;
  if (overrideMinY === undefined || overrideSpanY === undefined) {
    geo.computeBoundingBox();
    const box = geo.boundingBox ?? new Box3();
    minY = box.min.y;
    spanY = Math.max(box.max.y - minY, 0.001);
  }
  const position = geo.getAttribute('position');
  const liquidT = new Float32Array(position.count);
  for (let i = 0; i < position.count; i++) {
    liquidT[i] = MathUtils.clamp((position.getY(i) - minY) / spanY, 0, 1);
  }
  geo.setAttribute('aLiquidT', new Float32BufferAttribute(liquidT, 1));
  return geo;
}

function applyVerticalAmberGradient(mesh: Mesh) {
  const geo = mesh.geometry.clone();
  mesh.geometry = addLiquidGradientAttribute(geo);
  return geo;
}

function toVec2(points: Array<[number, number]>) {
  return points.map(([x, y]) => new Vector2(x, y));
}

function buildSplitBottleGeometries(mobile: boolean) {
  const segs = mobile ? 44 : 72;

  // Horizontal cut planes at y = -0.70 and y = +0.30 keep the curved Label [-0.67..+0.27] whole inside Middle Tier
  const glassBase = new LatheGeometry(
    toVec2([
      [0, -1.42], [0.65, -1.42], [0.75, -1.40], [0.80, -1.36], [0.822, -1.30], [0.825, -1.21],
      [0.825, -0.706], [0.819, -0.700], [0.761, -0.700], [0.755, -0.706],
      [0.755, -1.040], [0.715, -1.100], [0.610, -1.135], [0.350, -1.120], [0, -1.095],
    ]),
    segs,
  );

  const glassMid = new LatheGeometry(
    toVec2([
      [0.761, -0.700], [0.819, -0.700], [0.825, -0.694],
      [0.825, 0.294], [0.819, 0.300], [0.761, 0.300],
      [0.755, 0.294], [0.755, -0.694], [0.761, -0.700],
    ]),
    segs,
  );

  const glassTop = new LatheGeometry(
    toVec2([
      [0.761, 0.300], [0.819, 0.300], [0.825, 0.306], [0.825, 0.66],
      [0.820, 0.75], [0.805, 0.84], [0.775, 0.92], [0.725, 0.99], [0.645, 1.05], [0.530, 1.10],
      [0.395, 1.15], [0.295, 1.195], [0.278, 1.230], [0.278, 1.390], [0.265, 1.410], [0.218, 1.410],
      [0.206, 1.390], [0.206, 1.230], [0.295, 1.180], [0.415, 1.130], [0.535, 1.080], [0.625, 1.020],
      [0.690, 0.950], [0.735, 0.860], [0.752, 0.750], [0.755, 0.640], [0.755, 0.306], [0.761, 0.300],
    ]),
    segs,
  );

  const liquidBase = addLiquidGradientAttribute(
    new LatheGeometry(
      toVec2([
        [0, -1.085], [0.595, -1.118], [0.705, -1.088], [0.744, -1.01],
        [0.745, -0.706], [0.739, -0.700], [0, -0.700],
      ]),
      segs,
    ),
    FULL_LIQUID_MIN_Y,
    FULL_LIQUID_SPAN_Y,
  );

  const liquidMid = addLiquidGradientAttribute(
    new LatheGeometry(
      toVec2([
        [0, -0.700], [0.739, -0.700], [0.745, -0.694],
        ...Array.from({ length: 16 }, (_, i): [number, number] => [0.745, -0.65 + i * (0.94 / 15)]),
        [0.739, 0.300], [0, 0.300],
      ]),
      segs,
    ),
    FULL_LIQUID_MIN_Y,
    FULL_LIQUID_SPAN_Y,
  );

  const liquidTop = addLiquidGradientAttribute(
    new LatheGeometry(
      toVec2([
        [0, 0.300], [0.739, 0.300], [0.745, 0.306], [0.745, 0.490],
        [0.740, 0.562], [0.715, 0.542], [0.640, 0.532], [0.450, 0.528], [0, 0.528],
      ]),
      segs,
    ),
    FULL_LIQUID_MIN_Y,
    FULL_LIQUID_SPAN_Y,
  );

  const collar = new LatheGeometry(
    toVec2([
      [0, 1.22], [0.304, 1.22], [0.312, 1.238], [0.312, 1.32],
      [0.296, 1.335], [0.296, 1.408], [0.282, 1.425], [0.282, 1.448], [0, 1.448],
    ]),
    segs,
  );

  const cap = new LatheGeometry(
    toVec2([
      [0, 1.448], [0.378, 1.448], [0.402, 1.466], [0.404, 1.958],
      [0.392, 1.988], [0.365, 2.008], [0.260, 2.020], [0.130, 2.027], [0, 2.030],
    ]),
    segs,
  );

  const upperRing = new TorusGeometry(0.865, 0.0055, 12, segs);
  const lowerRing = new TorusGeometry(0.865, 0.0055, 12, segs);

  return { glassBase, glassMid, glassTop, liquidBase, liquidMid, liquidTop, collar, cap, upperRing, lowerRing };
}

type SplitMeshesProps = {
  mobile: boolean;
  topTierRef: RefObject<Group | null>;
  midTierRef: RefObject<Group | null>;
  baseTierRef: RefObject<Group | null>;
  splitCapRef: RefObject<Group | null>;
  upperRingRef: RefObject<Mesh | null>;
  lowerRingRef: RefObject<Mesh | null>;
};

function SplitBottleMeshes({
  mobile,
  topTierRef,
  midTierRef,
  baseTierRef,
  splitCapRef,
  upperRingRef,
  lowerRingRef,
}: SplitMeshesProps) {
  const splitLabelTexture = useLabelTexture(true);
  const splitMaterials = useMemo(() => createSharedMaterials(mobile, splitLabelTexture), [mobile, splitLabelTexture]);
  const splitGeometries = useMemo(() => buildSplitBottleGeometries(mobile), [mobile]);
  const ringMats = useMemo(
    () => ({
      upper: new MeshStandardMaterial({ color: '#3b2d20', roughness: 0.7, transparent: true, opacity: 0, depthWrite: false }),
      lower: new MeshStandardMaterial({ color: '#3b2d20', roughness: 0.7, transparent: true, opacity: 0, depthWrite: false }),
    }),
    [],
  );

  useEffect(() => () => {
    Object.values(splitGeometries).forEach((g) => g.dispose());
    Object.values(splitMaterials).forEach((m) => m.dispose());
    ringMats.upper.dispose();
    ringMats.lower.dispose();
  }, [splitGeometries, splitMaterials, ringMats]);

  const labelSegs = mobile ? 44 : 64;

  return (
    <>
      <mesh ref={upperRingRef} geometry={splitGeometries.upperRing} material={ringMats.upper} rotation={[-Math.PI / 2, 0, 0]} dispose={null} />
      <mesh ref={lowerRingRef} geometry={splitGeometries.lowerRing} material={ringMats.lower} rotation={[-Math.PI / 2, 0, 0]} dispose={null} />
      <group ref={topTierRef}>
        <mesh geometry={splitGeometries.glassTop} material={splitMaterials.glass} castShadow dispose={null} />
        <mesh geometry={splitGeometries.liquidTop} material={splitMaterials.liquid} dispose={null} />
        <mesh geometry={splitGeometries.collar} material={splitMaterials.collar} castShadow dispose={null} />
        <group ref={splitCapRef}>
          <mesh geometry={splitGeometries.cap} material={splitMaterials.cap} castShadow dispose={null} />
        </group>
      </group>
      <group ref={midTierRef}>
        <mesh geometry={splitGeometries.glassMid} material={splitMaterials.glass} castShadow dispose={null} />
        <mesh geometry={splitGeometries.liquidMid} material={splitMaterials.liquid} dispose={null} />
        <mesh position={[0, -0.2, 0]} material={splitMaterials.label} renderOrder={2}>
          <cylinderGeometry args={[0.829, 0.829, 0.94, labelSegs, 1, true, -0.67, 1.34]} />
        </mesh>
      </group>
      <group ref={baseTierRef}>
        <mesh geometry={splitGeometries.glassBase} material={splitMaterials.glass} castShadow dispose={null} />
        <mesh geometry={splitGeometries.liquidBase} material={splitMaterials.liquid} dispose={null} />
      </group>
    </>
  );
}

function BottleChoreographyBody({
  motion,
  mobile,
  reduced,
  loadSplit = true,
  children,
}: BottleProps & { children: ReactNode }) {
  const groupRef = useRef<Group>(null);
  const intactGroupRef = useRef<Group>(null);
  const splitGroupRef = useRef<Group>(null);
  const topTierRef = useRef<Group>(null);
  const midTierRef = useRef<Group>(null);
  const baseTierRef = useRef<Group>(null);
  const splitCapRef = useRef<Group>(null);
  const upperRingRef = useRef<Mesh>(null);
  const lowerRingRef = useRef<Mesh>(null);

  const initialized = useRef(false);
  const time = useRef(0);
  const compact = useThree(state => state.size.width <= 480);

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) return;
    const dt = Math.max(0.001, Math.min(delta, 0.05));
    if (!reduced) time.current += dt;

    const m = motion.current;
    const progress = MathUtils.smoothstep(m.value, m.heroStart, m.heroEnd);
    const idle = reduced ? 0 : Math.sin(time.current * 0.48) * 0.025 * (1 - progress);
    const px = reduced || mobile ? 0 : m.pointerX;
    const py = reduced || mobile ? 0 : m.pointerY;
    const viewport = state.viewport.getCurrentViewport(state.camera, [0, 0, 0]);
    const heroFit = Math.min(1, state.size.height / (state.size.width * 0.4));
    const heroScale = heroFit * (compact ? 0.72 : mobile ? 1.06 : 1.32);
    const heroOffsetY = compact ? -viewport.height * 0.1 : mobile ? -Math.min(0.28, viewport.height * 0.04) : -0.16;

    let targetY =
      idle +
      (heroOffsetY - 1.42 * (1 - heroFit) + m.introY) * (1 - progress) +
      (mobile ? -viewport.height * 0.2 : -viewport.height * 0.08) * progress;
    let targetScale = MathUtils.lerp(heroScale, mobile ? 0.44 : 0.72, progress);
    let targetX = (mobile ? 0.06 : 0.12) * (1 - progress);

    let storyRotY = 0;
    let storyRotZ = 0;
    let storyRotX = 0;

    if (!reduced && m.storyEnd > m.storyStart && m.value >= m.storyStart && m.value <= m.storyEnd) {
      const story = MathUtils.clamp((m.value - m.storyStart) / (m.storyEnd - m.storyStart), 0, 1);
      const enter = MathUtils.smoothstep(story, 0, 0.22);
      const labelFocus = MathUtils.smoothstep(story, 0.34, 0.68);
      const leave = MathUtils.smoothstep(story, 0.78, 1);
      const envelope = enter * (1 - leave);
      const baselineY = mobile ? -viewport.height * 0.2 : -viewport.height * 0.08;

      // Dynamic 3-beat panoramic turn revealing shoulder, collar & label
      storyRotY = Math.sin(story * Math.PI * 1.35) * 0.42 * envelope;
      storyRotZ = Math.sin(story * Math.PI) * -0.055 * envelope;
      storyRotX = Math.sin(story * Math.PI * 2) * 0.04 * envelope;

      if (mobile) {
        targetScale = MathUtils.lerp(0.44, 0.88, envelope);
        targetY = baselineY;
      } else {
        targetX = viewport.width * 0.20 * envelope;
        targetScale = MathUtils.lerp(MathUtils.lerp(0.72, MathUtils.lerp(1.42, 1.24, labelFocus), enter), 0.72, leave);
        targetY = MathUtils.lerp(MathUtils.lerp(baselineY, MathUtils.lerp(-1.45, -0.22, labelFocus), enter), baselineY, leave);
      }
    }

    const nProg = notesLightProgress(m.value, m.notesStart, m.notesEnd);
    let notesRotX = 0;
    let notesRotY = 0;
    let notesRotZ = 0;

    if (!reduced && nProg >= 0) {
      if (compact) targetScale = 0.52;
      else if (!mobile) {
        targetX = MathUtils.lerp(targetX, -0.28, MathUtils.smoothstep(nProg, 0, 0.14));
        if (nProg < 0.33) {
          targetScale = MathUtils.lerp(0.72, 0.76, MathUtils.smoothstep(nProg, 0, 0.2));
        } else if (nProg < 0.67) {
          targetScale = MathUtils.lerp(0.76, 0.79, MathUtils.smoothstep(nProg, 0.33, 0.55));
        } else {
          targetScale = MathUtils.lerp(0.79, 0.82, MathUtils.smoothstep(nProg, 0.67, 0.85));
        }
      }

      if (nProg < 0.34) {
        const local = MathUtils.clamp(nProg / 0.34, 0, 1);
        const w = Math.sin(local * Math.PI);
        notesRotX = 0.08 * w;
        notesRotY = Math.sin(local * Math.PI * 1.15) * 0.32;
        notesRotZ = -0.045 * w;
      } else if (nProg < 0.67) {
        const local = MathUtils.clamp((nProg - 0.34) / 0.33, 0, 1);
        const w = Math.sin(local * Math.PI);
        notesRotX = 0.035 * w;
        notesRotY = Math.cos(local * Math.PI) * 0.28;
        notesRotZ = 0.045 * w;
      } else {
        const local = MathUtils.clamp((nProg - 0.67) / 0.33, 0, 1);
        const w = Math.sin(local * Math.PI);
        notesRotX = -0.055 * w;
        notesRotY = -0.24 + local * 0.36;
        notesRotZ = 0.02 * w;
      }
    }

    // Horizontal 3-layer split dissection across Top -> Middle -> Base
    const openEase = !reduced && nProg >= 0 ? MathUtils.smoothstep(nProg, 0.01, 0.09) : 0;
    const closeEase = !reduced && nProg >= 0 ? 1 - MathUtils.smoothstep(nProg, 0.92, 0.99) : 0;
    const openEnvelope = openEase * closeEase;
    const isSplit = openEnvelope >= 0.004;

    if (intactGroupRef.current) {
      intactGroupRef.current.visible = !isSplit;
    }
    if (splitGroupRef.current) {
      splitGroupRef.current.visible = isSplit;
    }

    const topTier = topTierRef.current;
    const midTier = midTierRef.current;
    const baseTier = baseTierRef.current;
    const splitCap = splitCapRef.current;

    if (topTier && midTier && baseTier && splitCap) {
      let topY = 0;
      let topZ = 0;
      let topRotZ = 0;
      let midY = 0;
      let midZ = 0;
      let midRotY = 0;
      let baseY = 0;
      let baseZ = 0;
      let baseRotX = 0;
      let upperAlpha = 0;
      let lowerAlpha = 0;

      if (isSplit) {
        if (nProg < 0.34) {
          topY = 0.50;
          topZ = 0.16;
          topRotZ = -0.035;
          midY = -0.14;
          midZ = -0.02;
          baseY = -0.44;
          baseZ = -0.04;
          upperAlpha = 0.42;
          lowerAlpha = 0.14;
        } else if (nProg < 0.67) {
          const p = MathUtils.smoothstep(nProg, 0.34, 0.46);
          topY = MathUtils.lerp(0.50, 0.62, p);
          topZ = MathUtils.lerp(0.16, -0.06, p);
          topRotZ = MathUtils.lerp(-0.035, 0.02, p);
          midY = MathUtils.lerp(-0.14, 0.0, p);
          midZ = MathUtils.lerp(-0.02, 0.22, p);
          midRotY = MathUtils.lerp(0, 0.14, p);
          baseY = MathUtils.lerp(-0.44, -0.60, p);
          baseZ = MathUtils.lerp(-0.04, -0.06, p);
          upperAlpha = MathUtils.lerp(0.42, 0.36, p);
          lowerAlpha = MathUtils.lerp(0.14, 0.36, p);
        } else {
          const p = MathUtils.smoothstep(nProg, 0.67, 0.79);
          topY = MathUtils.lerp(0.62, 0.52, p);
          topZ = MathUtils.lerp(-0.06, -0.08, p);
          topRotZ = MathUtils.lerp(0.02, 0, p);
          midY = MathUtils.lerp(0.0, 0.18, p);
          midZ = MathUtils.lerp(0.22, -0.05, p);
          midRotY = MathUtils.lerp(0.14, 0, p);
          baseY = MathUtils.lerp(-0.60, -0.40, p);
          baseZ = MathUtils.lerp(-0.06, 0.24, p);
          baseRotX = MathUtils.lerp(0, 0.14, p);
          upperAlpha = MathUtils.lerp(0.36, 0.14, p);
          lowerAlpha = MathUtils.lerp(0.36, 0.44, p);
        }
      }

      const sl = isSplit ? 7 : 12;
      topTier.position.y = MathUtils.damp(topTier.position.y, topY * openEnvelope, sl, dt);
      topTier.position.z = MathUtils.damp(topTier.position.z, topZ * openEnvelope, sl, dt);
      topTier.rotation.z = MathUtils.damp(topTier.rotation.z, topRotZ * openEnvelope, sl, dt);

      midTier.position.y = MathUtils.damp(midTier.position.y, midY * openEnvelope, sl, dt);
      midTier.position.z = MathUtils.damp(midTier.position.z, midZ * openEnvelope, sl, dt);
      midTier.rotation.y = MathUtils.damp(midTier.rotation.y, midRotY * openEnvelope, sl, dt);

      baseTier.position.y = MathUtils.damp(baseTier.position.y, baseY * openEnvelope, sl, dt);
      baseTier.position.z = MathUtils.damp(baseTier.position.z, baseZ * openEnvelope, sl, dt);
      baseTier.rotation.x = MathUtils.damp(baseTier.rotation.x, baseRotX * openEnvelope, sl, dt);

      const float = Math.sin(time.current * 1.7) * 0.03 * openEnvelope;
      const capTargetY = 0.44 * openEnvelope + float;
      const capTargetRotY = nProg >= 0.67 ? MathUtils.lerp(time.current * 0.35, 0, 1 - closeEase) : time.current * 0.35;
      splitCap.position.y = MathUtils.damp(splitCap.position.y, capTargetY, 6, dt);
      splitCap.rotation.y = MathUtils.damp(splitCap.rotation.y, capTargetRotY * openEnvelope, 6, dt);

      if (upperRingRef.current) {
        upperRingRef.current.position.y = (midTier.position.y + 0.3 + topTier.position.y + 0.3) * 0.5;
        const mat = upperRingRef.current.material as MeshStandardMaterial;
        mat.opacity = MathUtils.damp(mat.opacity, upperAlpha * openEnvelope, 8, dt);
      }
      if (lowerRingRef.current) {
        lowerRingRef.current.position.y = (baseTier.position.y - 0.7 + midTier.position.y - 0.7) * 0.5;
        const mat = lowerRingRef.current.material as MeshStandardMaterial;
        mat.opacity = MathUtils.damp(mat.opacity, lowerAlpha * openEnvelope, 8, dt);
      }
    }

    const dragFade = 1 - progress;
    const targetRotX = 0.02 + (py * 0.07 + m.dragPitch) * dragFade + storyRotX + notesRotX;
    const targetRotY =
      -0.18 * (1 - progress) +
      (px * 0.12 + m.dragYaw + m.introSpin) * dragFade +
      (reduced ? 0 : Math.sin(time.current * 0.23) * 0.08 * (1 - progress)) +
      storyRotY +
      notesRotY;
    const targetRotZ = 0.025 * (1 - progress) + storyRotZ + notesRotZ;

    const lambda = reduced || !initialized.current ? 10000 : 6;
    group.position.x = MathUtils.damp(group.position.x, targetX, lambda, dt);
    group.position.y = MathUtils.damp(group.position.y, targetY, lambda, dt);
    group.rotation.x = MathUtils.damp(group.rotation.x, targetRotX, lambda, dt);
    group.rotation.y = MathUtils.damp(group.rotation.y, targetRotY, lambda, dt);
    group.rotation.z = MathUtils.damp(group.rotation.z, targetRotZ, lambda, dt);
    const scale = MathUtils.damp(group.scale.x, targetScale, lambda, dt);
    group.scale.setScalar(scale);
    initialized.current = true;
  });

  return (
    <group ref={groupRef} rotation={[0.02, -0.18, 0.025]}>
      <group ref={intactGroupRef}>
        {children}
      </group>
      <group ref={splitGroupRef} visible={false}>
        {loadSplit && (
          <SplitBottleMeshes
            mobile={mobile}
            topTierRef={topTierRef}
            midTierRef={midTierRef}
            baseTierRef={baseTierRef}
            splitCapRef={splitCapRef}
            upperRingRef={upperRingRef}
            lowerRingRef={lowerRingRef}
          />
        )}
      </group>
    </group>
  );
}

function GlbBottle({ motion, mobile, reduced, loadSplit }: BottleProps) {
  const labelTexture = useLabelTexture(false);
  const { scene } = useGLTF(BOTTLE_GLB_URL, DRACO_PATH, true);

  const built = useMemo(() => {
    const cloned = scene.clone(true);
    const materials = createSharedMaterials(mobile, labelTexture);
    const clonedGeometries: Array<{ dispose: () => void }> = [];

    cloned.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      node.castShadow = true;
      node.receiveShadow = true;
      if (node.name === 'Glass') {
        node.material = materials.glass;
      } else if (node.name === 'Liquid') {
        const g = applyVerticalAmberGradient(node);
        clonedGeometries.push(g);
        node.material = materials.liquid;
      } else if (node.name === 'Cap') {
        node.material = materials.cap;
      } else if (node.name === 'Collar') {
        node.material = materials.collar;
      } else if (node.name === 'Label') {
        node.material = materials.label;
        node.renderOrder = 2;
      }
    });

    return { cloned, materials, clonedGeometries };
  }, [scene, mobile, labelTexture]);

  useEffect(() => () => {
    built.clonedGeometries.forEach((g) => g.dispose());
    Object.values(built.materials).forEach((m) => m.dispose());
  }, [built]);

  return (
    <BottleChoreographyBody motion={motion} mobile={mobile} reduced={reduced} loadSplit={loadSplit}>
      <group position={[0, -1.42, 0]}>
        <primitive object={built.cloned} />
      </group>
    </BottleChoreographyBody>
  );
}

function ProceduralBottle({ motion, mobile, reduced, loadSplit }: BottleProps) {
  const labelTexture = useLabelTexture(true);
  const materials = useMemo(() => createSharedMaterials(mobile, labelTexture), [mobile, labelTexture]);

  const geometries = useMemo(() => {
    const segs = mobile ? 44 : 72;
    const glassGeo = new LatheGeometry(
      toVec2([
        [0, -1.42], [0.65, -1.42], [0.75, -1.40], [0.80, -1.36], [0.822, -1.30], [0.825, -1.21], [0.825, 0.66],
        [0.820, 0.75], [0.805, 0.84], [0.775, 0.92], [0.725, 0.99], [0.645, 1.05], [0.530, 1.10],
        [0.395, 1.15], [0.295, 1.195], [0.278, 1.230], [0.278, 1.390], [0.265, 1.410], [0.218, 1.410],
        [0.206, 1.390], [0.206, 1.230], [0.295, 1.180], [0.415, 1.130], [0.535, 1.080], [0.625, 1.020],
        [0.690, 0.950], [0.735, 0.860], [0.752, 0.750], [0.755, 0.640], [0.755, -1.040],
        [0.715, -1.100], [0.610, -1.135], [0.350, -1.120], [0, -1.095],
      ]),
      segs,
    );

    const liquidGeo = addLiquidGradientAttribute(
      new LatheGeometry(
        toVec2([
          [0, -1.085], [0.595, -1.118], [0.705, -1.088], [0.744, -1.01],
          ...Array.from({ length: 24 }, (_, i): [number, number] => [0.745, -0.96 + i * (1.45 / 23)]),
          [0.740, 0.562], [0.715, 0.542], [0.640, 0.532], [0.450, 0.528], [0, 0.528],
        ]),
        segs,
      ),
    );

    const collarGeo = new LatheGeometry(
      toVec2([
        [0, 1.22], [0.304, 1.22], [0.312, 1.238], [0.312, 1.32],
        [0.296, 1.335], [0.296, 1.408], [0.282, 1.425], [0.282, 1.448], [0, 1.448],
      ]),
      segs,
    );

    const capGeo = new LatheGeometry(
      toVec2([
        [0, 1.448], [0.378, 1.448], [0.402, 1.466], [0.404, 1.958],
        [0.392, 1.988], [0.365, 2.008], [0.260, 2.020], [0.130, 2.027], [0, 2.030],
      ]),
      segs,
    );

    return { glassGeo, liquidGeo, collarGeo, capGeo };
  }, [mobile]);

  useEffect(() => () => {
    Object.values(geometries).forEach((g) => g.dispose());
    Object.values(materials).forEach((m) => m.dispose());
  }, [geometries, materials]);

  const labelSegs = mobile ? 44 : 64;

  return (
    <BottleChoreographyBody motion={motion} mobile={mobile} reduced={reduced} loadSplit={loadSplit}>
      <mesh name="Glass" geometry={geometries.glassGeo} material={materials.glass} castShadow dispose={null} />
      <mesh name="Liquid" geometry={geometries.liquidGeo} material={materials.liquid} dispose={null} />
      <mesh name="Collar" geometry={geometries.collarGeo} material={materials.collar} castShadow dispose={null} />
      <mesh name="Cap" geometry={geometries.capGeo} material={materials.cap} castShadow dispose={null} />
      <mesh name="Label" position={[0, -0.2, 0]} material={materials.label} renderOrder={2}>
        <cylinderGeometry args={[0.829, 0.829, 0.94, labelSegs, 1, true, -0.67, 1.34]} />
      </mesh>
    </BottleChoreographyBody>
  );
}

export function Bottle(props: BottleProps) {
  return (
    <ModelErrorBoundary fallback={<ProceduralBottle {...props} />}>
      <Suspense fallback={<ProceduralBottle {...props} />}>
        <GlbBottle {...props} />
      </Suspense>
    </ModelErrorBoundary>
  );
}
