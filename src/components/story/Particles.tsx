'use client';

import { useEffect, useMemo, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { AdditiveBlending, Color, MathUtils, ShaderMaterial, Vector2 } from 'three';
import { createParticleGeometry } from './particles/surface';
import { vertexShader } from './shaders/vertex.glsl';
import { fragmentShader } from './shaders/fragment.glsl';

export type ParticleDriver = { state: number; scroll: number; paused: boolean; reduced: boolean };
type Props = { driver: RefObject<ParticleDriver>; mobile: boolean; modelUrl?: string };

export function Particles({ driver, mobile, modelUrl = '/models/atman-concept.glb' }: Props) {
  const { scene } = useGLTF(modelUrl);
  const gl = useThree(state => state.gl);
  const count = mobile ? 6000 : 20000;
  const geometry = useMemo(() => createParticleGeometry(scene, count), [scene, count]);
  const material = useMemo(() => new ShaderMaterial({
    vertexShader, fragmentShader, transparent: true, depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uTime: { value: 0 }, uState: { value: 0 }, uScroll: { value: 0 },
      uPointer: { value: new Vector2() }, uPixelRatio: { value: 1 }, uReduced: { value: 0 },
      uMist: { value: new Color('#b8a58e') }, uCitrus: { value: new Color('#bd902f') },
      uFloral: { value: new Color('#b78d9c') }, uWood: { value: new Color('#ab612e') },
      uBottle: { value: new Color('#d4b277') },
    },
  }), []);
  useEffect(() => {
    gl.domElement.dataset.particleCount = String(geometry.getAttribute('position').count);
    return () => { delete gl.domElement.dataset.particleCount; geometry.dispose(); material.dispose(); };
  }, [geometry, material, gl]);
  useFrame(({ pointer }, delta) => {
    if (driver.current.paused) return;
    const dt = Math.min(delta, .05);
    const uniforms = material.uniforms;
    if (!driver.current.reduced) uniforms.uTime.value += dt;
    uniforms.uState.value = MathUtils.damp(uniforms.uState.value, driver.current.state, 6, dt);
    uniforms.uScroll.value = MathUtils.damp(uniforms.uScroll.value, driver.current.scroll, 5, dt);
    const mouse = uniforms.uPointer.value as Vector2;
    mouse.x = MathUtils.damp(mouse.x, mobile ? 0 : pointer.x, 4, dt);
    mouse.y = MathUtils.damp(mouse.y, mobile ? 0 : pointer.y, 4, dt);
    uniforms.uPixelRatio.value = gl.getPixelRatio();
    uniforms.uReduced.value = driver.current.reduced ? 1 : 0;
  });
  return <points name="fragrance-mist" geometry={geometry} material={material} frustumCulled={false} dispose={null} />;
}
