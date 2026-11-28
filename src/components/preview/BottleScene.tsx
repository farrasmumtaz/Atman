'use client';

import { Suspense, useEffect, useRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Text } from '@react-three/drei';
import { ACESFilmicToneMapping, Color, DirectionalLight, Group, MathUtils } from 'three';
import { Bottle, type BottleMotion } from './Bottle';
import { HeroNotes } from './HeroNotes';
import { notesLightEnvelope, notesLightProgress } from '@/lib/notes-light';

const NOTES_LIGHT_INTENSITY = 0.48;
// Citrus cream -> warm ginger linen -> deep amber sandalwood
const NOTES_COLORS = [new Color('#ffe699'), new Color('#f0d9c4'), new Color('#c47a38')];

type Props = {
  motion: RefObject<BottleMotion>;
  mobile: boolean;
  reduced: boolean;
  active: boolean;
  loadNotes: boolean;
  onReady: () => void;
  onFailure: () => void;
};

function Monitor({ onReady, onFailure, reduced }: Pick<Props, 'onReady' | 'onFailure' | 'reduced'>) {
  const gl = useThree(state => state.gl);
  const invalidate = useThree(state => state.invalidate);

  useEffect(() => {
    const lost = (event: Event) => {
      event.preventDefault();
      onFailure();
    };
    gl.domElement.addEventListener('webglcontextlost', lost);
    onReady();
    return () => gl.domElement.removeEventListener('webglcontextlost', lost);
  }, [gl, onReady, onFailure]);

  useEffect(() => {
    if (!reduced) return;
    const redraw = () => invalidate();
    window.addEventListener('scroll', redraw, { passive: true });
    window.addEventListener('resize', redraw);
    return () => {
      window.removeEventListener('scroll', redraw);
      window.removeEventListener('resize', redraw);
    };
  }, [invalidate, reduced]);

  return null;
}

function HeroDetails({ motion, mobile }: Pick<Props, 'motion' | 'mobile'>) {
  const word = useRef<Group>(null);
  const shadow = useRef<Group>(null);

  useFrame((state) => {
    const { value, distance, heroStart, heroEnd, introTextOpacity } = motion.current;
    if (word.current) {
      word.current.visible = value < heroEnd && introTextOpacity > 0.01;
      const height = state.viewport.getCurrentViewport(state.camera, [0, 0, -1.6]).height;
      word.current.position.y = (value * distance) / state.size.height * height;
      const fade = 1 - MathUtils.smoothstep(value, heroStart, heroEnd);
      word.current.scale.setScalar(0.96 + 0.04 * introTextOpacity);
      word.current.traverse((obj) => {
        if ('material' in obj && obj.material && typeof obj.material === 'object' && 'opacity' in obj.material) {
          (obj.material as { opacity: number; transparent: boolean }).transparent = true;
          (obj.material as { opacity: number }).opacity = introTextOpacity * fade;
        }
      });
    }
    if (shadow.current) {
      shadow.current.visible = value < heroStart;
      const height = state.viewport.getCurrentViewport(state.camera, [0, 0, 0]).height;
      const heroFit = Math.min(1, state.size.height / (state.size.width * 0.4));
      const compact = state.size.width <= 480;
      const heroScale = heroFit * (compact ? 0.72 : mobile ? 1.04 : 1.24);
      const heroOffsetY = compact ? -height * 0.14 : mobile ? -height * 0.11 : -0.22;
      shadow.current.position.x = mobile ? 0 : 0.12;
      shadow.current.position.y = heroOffsetY - 1.42 * (1 - heroFit) - 1.42 * (heroScale - 1);
    }
  });

  return (
    <>
      <group ref={word}>
        <Wordmark mobile={mobile} />
      </group>
      <group ref={shadow}>
        <ContactShadows
          position={[0, -1.44, 0]}
          opacity={0.32}
          scale={6.5}
          blur={2.4}
          far={3.6}
          resolution={mobile ? 64 : 128}
          frames={1}
        />
      </group>
    </>
  );
}

function Wordmark({ mobile }: { mobile: boolean }) {
  const { camera, viewport, size } = useThree();
  // Positioned across the narrow glass neck/shoulder on desktop so all 5 letters ATMAN remain readable
  const visible = viewport.getCurrentViewport(camera, [0, 0, -1.6], size);
  return (
    <Text
      font="/fonts/montserrat-latin-500-normal.woff"
      characters="ATMN"
      position={[
        0,
        mobile ? visible.height * 0.24 : 0.52,
        -1.6,
      ]}
      fontSize={
        mobile
          ? Math.min(visible.width * 0.23, visible.height * 0.19)
          : Math.min(visible.width * 0.22, visible.height * 0.27)
      }
      letterSpacing={0.02}
      color="#000000"
      anchorX="center"
      anchorY="middle"
      sdfGlyphSize={128}
    >
      ATMAN
      <meshBasicMaterial color="#000000" toneMapped={false} transparent opacity={1} />
    </Text>
  );
}

function NotesLight({ motion, reduced }: Pick<Props, 'motion' | 'reduced'>) {
  const light = useRef<DirectionalLight>(null);

  useFrame(() => {
    if (!light.current) return;
    const { value, notesStart, notesEnd } = motion.current;
    const progress = reduced ? -1 : notesLightProgress(value, notesStart, notesEnd);
    light.current.intensity = NOTES_LIGHT_INTENSITY * notesLightEnvelope(progress);
    if (progress < 0) return;
    if (progress <= 0.5) {
      light.current.color.lerpColors(NOTES_COLORS[0], NOTES_COLORS[1], MathUtils.smoothstep(progress, 1 / 6, 0.5));
    } else {
      light.current.color.lerpColors(NOTES_COLORS[1], NOTES_COLORS[2], MathUtils.smoothstep(progress, 0.5, 5 / 6));
    }
  });

  return <directionalLight ref={light} position={[1.4, 2.2, 4.2]} intensity={0} />;
}

export default function BottleScene({ motion, mobile, reduced, active, loadNotes, onReady, onFailure }: Props) {
  return (
    <Canvas
      className="preview-canvas"
      aria-hidden="true"
      dpr={mobile ? 1 : [1, 1.5]}
      camera={{ position: [0, 0.35, mobile ? 12.2 : 10.8], fov: 32, near: 0.1, far: 50 }}
      frameloop={!active ? 'never' : reduced ? 'demand' : 'always'}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: mobile ? 'low-power' : 'high-performance',
        toneMapping: ACESFilmicToneMapping,
        toneMappingExposure: 0.78,
      }}
      onCreated={(rootState) => {
        const renderer = rootState.gl;
        renderer.transmissionResolutionScale = mobile ? 0.4 : 0.5;
      }}
    >
      <Suspense fallback={null}>
        <Monitor onReady={onReady} onFailure={onFailure} reduced={reduced} />
        <Environment files="/env/studio-softbox.hdr" />
        <ambientLight intensity={0.22} />
        <directionalLight position={[-3.2, 4.5, 4.2]} intensity={0.58} color="#fff4e0" />
        <directionalLight position={[3.6, 2.4, -2.4]} intensity={0.48} color="#ffffff" />
        <NotesLight motion={motion} reduced={reduced} />
        <HeroDetails motion={motion} mobile={mobile} />
        <Bottle motion={motion} mobile={mobile} reduced={reduced} />
        {loadNotes && <HeroNotes motion={motion} mobile={mobile} reduced={reduced} />}
      </Suspense>
    </Canvas>
  );
}
