'use client';

import { useEffect, useMemo } from 'react';
import { useGLTF, RoundedBox } from '@react-three/drei';
import { Box3, CanvasTexture, SRGBColorSpace, Vector3 } from 'three';

// Set a local /models/atman.glb when the approved asset is available.
export const BOTTLE_MODEL_URL = null;

function GltfBottle({ url }) {
  const { scene } = useGLTF(url);
  const model = useMemo(() => {
    const clone = scene.clone(true);
    const box = new Box3().setFromObject(clone);
    const center = box.getCenter(new Vector3());
    const size = box.getSize(new Vector3());
    clone.position.sub(center);
    clone.traverse((object) => { if (object.isMesh) object.castShadow = true; });
    return { clone, scale: 3.55 / Math.max(size.y, .001) };
  }, [scene]);
  return <group scale={model.scale} dispose={null}><primitive object={model.clone} /></group>;
}

export function BottleModel({ mobile }) {
  const label = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#f2e9de'; ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#000'; ctx.textAlign = 'center';
    ctx.font = '500 76px Montserrat, sans-serif'; ctx.fillText('ATMAN', 256, 210);
    ctx.font = '400 23px Montserrat, sans-serif'; ctx.fillText('Signature concept', 256, 285);
    ctx.font = '500 24px Montserrat, sans-serif'; ctx.fillText('ATMAN', 256, 425);
    const texture = new CanvasTexture(canvas); texture.colorSpace = SRGBColorSpace;
    return texture;
  }, []);
  useEffect(() => () => label?.dispose(), [label]);
  if (BOTTLE_MODEL_URL) return <GltfBottle url={BOTTLE_MODEL_URL} />;
  return <>
    <RoundedBox args={[1.8, 2.65, .85]} radius={.14} smoothness={mobile ? 2 : 4} castShadow>
      {mobile ? <meshStandardMaterial color="#cdbb96" roughness={.24} metalness={.1} /> : <meshPhysicalMaterial color="#d8c69f" roughness={.15} transmission={.78} thickness={.38} ior={1.48} clearcoat={.6} envMapIntensity={.7} />}
    </RoundedBox>
    <RoundedBox args={[1.58, 2.04, .63]} radius={.1} smoothness={2} position={[0, -.13, 0]}>
      <meshStandardMaterial color="#b49760" roughness={.28} envMapIntensity={.45} />
    </RoundedBox>
    <mesh position={[0, 1.4, 0]} castShadow><cylinderGeometry args={[.28, .29, .25, 32]} /><meshStandardMaterial color="#bda775" metalness={.85} roughness={.2} /></mesh>
    <RoundedBox args={[.97, .73, .86]} radius={.08} smoothness={3} position={[0, 1.85, 0]} castShadow><meshStandardMaterial color="#171a14" metalness={.28} roughness={.27} /></RoundedBox>
    <mesh position={[0, -.17, .433]}><planeGeometry args={[1.14, 1.15]} /><meshBasicMaterial map={label} toneMapped={false} /></mesh>
    <mesh position={[0, -.17, -.433]} rotation={[0, Math.PI, 0]}><planeGeometry args={[.85, .95]} /><meshStandardMaterial color="#f2e9de" roughness={.8} /></mesh>
  </>;
}
