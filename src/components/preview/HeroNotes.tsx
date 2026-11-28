'use client';

import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import {
  Box3,
  BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  Group,
  MathUtils,
  Mesh,
  MeshPhysicalMaterial,
  NormalBlending,
  Points,
  PointsMaterial,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { noteModelsConfig } from '@/content/copy';
import { notesLightEnvelope, notesLightProgress } from '@/lib/notes-light';
import type { BottleMotion } from './Bottle';

const DRACO_PATH = '/draco/';
const MIST_COLORS = [new Color('#c99614'), new Color('#9e4f22'), new Color('#8c4510')] as const;

class NotesBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { /* Notes fallback silently if GLBs are missing. */ }
  render() { return this.state.failed ? null : this.props.children; }
}

function createSoftParticleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.72)');
    grad.addColorStop(0.7, 'rgba(255, 255, 255, 0.18)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function useNormalizedNote(url: string, targetSize: number, amberResin = false, mobile = false) {
  const { scene } = useGLTF(url, DRACO_PATH, true);
  const prepared = useMemo(() => {
    const wrapper = new Group();
    const cloned = scene.clone(true);
    cloned.updateMatrixWorld(true);
    const box = new Box3().setFromObject(cloned);
    if (!box.isEmpty()) {
      const size = box.getSize(new Vector3());
      const center = box.getCenter(new Vector3());
      const scale = targetSize / Math.max(size.x, size.y, size.z, 0.001);
      cloned.position.sub(center).multiplyScalar(scale);
      cloned.scale.setScalar(scale);
    }

    let customAmberMat: MeshPhysicalMaterial | null = null;
    if (amberResin) {
      customAmberMat = new MeshPhysicalMaterial({
        color: '#ffae2b',
        roughness: 0.12,
        metalness: 0,
        clearcoat: 0.85,
        clearcoatRoughness: 0.12,
        ior: 1.54,
        transmission: mobile ? 0 : 0.90,
        thickness: 1.35,
        attenuationColor: new Color('#f07810'),
        attenuationDistance: 1.55,
        transparent: mobile,
        opacity: mobile ? 0.90 : 1,
        emissive: new Color('#f27405'),
        emissiveIntensity: mobile ? 0.38 : 0.34,
        envMapIntensity: 1.05,
      });
      cloned.traverse((obj) => {
        if (obj instanceof Mesh && obj.name.toLowerCase().includes('amber')) {
          obj.material = customAmberMat;
        }
      });
    }

    wrapper.add(cloned);
    return { wrapper, customAmberMat };
  }, [scene, targetSize, amberResin, mobile]);

  useEffect(() => () => {
    prepared.customAmberMat?.dispose();
  }, [prepared]);

  return prepared.wrapper;
}

function AromaticMist({ motion, mobile, reduced }: { motion: RefObject<BottleMotion>; mobile: boolean; reduced: boolean }) {
  const pointsRef = useRef<Points>(null);
  const materialRef = useRef<PointsMaterial>(null);
  const count = 42;

  const { geometry, seeds, sprite } = useMemo(() => {
    const geo = new BufferGeometry();
    const positions = new Float32Array(count * 3);
    const seedArr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Deterministic spiral seeds around the open bottle neck
      const a = i * 2.39996;
      const r = 0.09 + ((i % 7) / 7) * 0.44;
      seedArr[i * 3] = a;
      seedArr[i * 3 + 1] = r;
      seedArr[i * 3 + 2] = (i % 11) / 11;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = ((i % 11) / 11) * 1.65;
      positions[i * 3 + 2] = Math.sin(a) * r;
    }
    geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
    return { geometry: geo, seeds: seedArr, sprite: createSoftParticleTexture() };
  }, []);

  useEffect(() => () => {
    geometry.dispose();
    sprite.dispose();
  }, [geometry, sprite]);

  useFrame((state) => {
    const pts = pointsRef.current;
    const mat = materialRef.current;
    if (!pts || !mat) return;
    const m = motion.current;
    const progress = reduced ? -1 : notesLightProgress(m.value, m.notesStart, m.notesEnd);
    const env = notesLightEnvelope(progress);

    if (progress < 0 || env <= 0.01) {
      pts.visible = false;
      return;
    }

    pts.visible = true;
    const t = state.clock.elapsedTime;
    const originX = mobile ? 0 : -0.28;
    pts.position.set(originX, 0.28, 0.14);

    const posAttr = geometry.getAttribute('position');
    for (let i = 0; i < count; i++) {
      const a0 = seeds[i * 3];
      const r0 = seeds[i * 3 + 1];
      const phase = (seeds[i * 3 + 2] + t * 0.16) % 1;
      const swirl = a0 + t * 0.45 + phase * 1.4;
      const radius = r0 * (0.4 + phase * 1.65);
      const y = phase * 1.68;
      posAttr.setXYZ(i, Math.cos(swirl) * radius, y, Math.sin(swirl) * radius);
    }
    posAttr.needsUpdate = true;

    mat.opacity = 0.65 * env;
    if (progress < 0.5) {
      mat.color.lerpColors(MIST_COLORS[0], MIST_COLORS[1], MathUtils.smoothstep(progress, 0.15, 0.5));
    } else {
      mat.color.lerpColors(MIST_COLORS[1], MIST_COLORS[2], MathUtils.smoothstep(progress, 0.5, 0.85));
    }
  });

  return (
    <points ref={pointsRef} geometry={geometry} visible={false}>
      <pointsMaterial
        ref={materialRef}
        map={sprite}
        size={mobile ? 0.12 : 0.16}
        sizeAttenuation
        transparent
        opacity={0}
        depthWrite={false}
        blending={NormalBlending}
      />
    </points>
  );
}

function OrbitingHeroNotes({ motion, mobile, reduced }: { motion: RefObject<BottleMotion>; mobile: boolean; reduced: boolean }) {
  const topRef = useRef<Group>(null);
  const heartRef = useRef<Group>(null);
  const baseRef = useRef<Group>(null);
  const timeRef = useRef(0);

  const topModel = useNormalizedNote(noteModelsConfig.urls.top, mobile ? 1.16 : 1.78);
  const heartModel = useNormalizedNote(noteModelsConfig.urls.heart, mobile ? 1.22 : 1.84);
  const baseModel = useNormalizedNote(noteModelsConfig.urls.base, mobile ? 1.55 : 2.45, true, mobile);

  useFrame((_, delta) => {
    const dt = Math.max(0.001, Math.min(delta, 0.05));
    if (!reduced) timeRef.current += dt;

    const m = motion.current;
    const progress = notesLightProgress(m.value, m.notesStart, m.notesEnd);
    const refs = [topRef.current, heartRef.current, baseRef.current];

    if (progress < 0 || reduced) {
      refs.forEach((group) => {
        if (!group) return;
        group.visible = false;
        group.scale.setScalar(0.001);
      });
      return;
    }

    const px = mobile ? 0 : m.pointerX;
    const py = mobile ? 0 : m.pointerY;

    refs.forEach((group, idx) => {
      if (!group) return;
      const start = idx / 3;
      const end = (idx + 1) / 3;
      const local = (progress - start) / (end - start);
      const active = local >= -0.06 && local <= 1.06;

      if (!active) {
        group.visible = false;
        return;
      }

      group.visible = true;
      const c = MathUtils.clamp(local, 0, 1);
      const fadeIn = MathUtils.smoothstep(c, 0, 0.16);
      const fadeOut = 1 - MathUtils.smoothstep(c, 0.84, 1);
      const scaleTarget = Math.max(0.001, fadeIn * fadeOut);
      const xScale = mobile ? 0.56 : 1;

      let targetX = 0;
      let targetY = 0;
      let targetZ = 0;
      let targetRotY = -0.35 + timeRef.current * 0.42;
      let targetRotX = 0.12 + py * 0.12;

      if (idx === 0) {
        // Bergamot & citrus slice offset cleanly to upper-right, clear of bottle shoulder & collar
        const arc = MathUtils.smoothstep(c, 0, 0.55);
        targetX = MathUtils.lerp(1.18, 1.56, arc) * xScale + px * 0.14;
        targetY = 0.88 - c * 0.16 + Math.sin(timeRef.current * 1.3) * 0.05 + py * 0.1;
        targetZ = 0.28 + Math.sin(c * Math.PI) * 0.44;
        targetRotY += c * 0.9;
      } else if (idx === 1) {
        // Ginger, Nutmeg & white Jasmine orbit smoothly beside the middle bottle waist
        const angle = (c - 0.5) * 1.15;
        targetX = (1.05 * Math.cos(angle * 0.65) + 0.16) * xScale + px * 0.16;
        targetY = 0.02 + Math.sin(c * Math.PI * 1.5) * 0.14 + Math.cos(timeRef.current * 1.1) * 0.04 + py * 0.1;
        targetZ = 0.44 + Math.sin(c * Math.PI) * 0.48;
        targetRotY -= c * 0.75;
        targetRotX = 0.18 + Math.sin(c * Math.PI) * 0.1 + py * 0.12;
      } else {
        // Large translucent honey Amber & Cedarwood rise beside lower right base
        targetX = 1.32 * xScale + px * 0.14;
        targetY = MathUtils.lerp(-0.92, -0.26, MathUtils.smoothstep(c, 0, 0.55)) + Math.sin(timeRef.current * 0.9) * 0.04 + py * 0.08;
        targetZ = 0.44 + Math.sin(c * Math.PI) * 0.28;
        targetRotY += c * 0.65;
      }

      group.position.x = MathUtils.damp(group.position.x, targetX, 7, dt);
      group.position.y = MathUtils.damp(group.position.y, targetY, 7, dt);
      group.position.z = MathUtils.damp(group.position.z, targetZ, 7, dt);
      group.rotation.y = targetRotY + px * 0.22;
      group.rotation.x = targetRotX;

      const s = MathUtils.damp(group.scale.x, scaleTarget, 8, dt);
      group.scale.setScalar(s);
    });
  });

  return (
    <group>
      <AromaticMist motion={motion} mobile={mobile} reduced={reduced} />
      <group ref={topRef} visible={false}>
        <primitive object={topModel} />
      </group>
      <group ref={heartRef} visible={false}>
        <primitive object={heartModel} />
      </group>
      <group ref={baseRef} visible={false}>
        <primitive object={baseModel} />
      </group>
    </group>
  );
}

export function HeroNotes({ motion, mobile, reduced }: { motion: RefObject<BottleMotion>; mobile: boolean; reduced: boolean }) {
  return (
    <NotesBoundary>
      <Suspense fallback={null}>
        <OrbitingHeroNotes motion={motion} mobile={mobile} reduced={reduced} />
      </Suspense>
    </NotesBoundary>
  );
}
