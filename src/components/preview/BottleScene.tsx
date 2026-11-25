import { Suspense, useEffect, useRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, Text } from '@react-three/drei';
import { ACESFilmicToneMapping, Color, DirectionalLight, Group, MathUtils } from 'three';
import { Bottle, type BottleMotion } from './Bottle';
import { notesLightEnvelope, notesLightProgress } from '@/lib/notes-light';

const NOTES_LIGHT_INTENSITY = .22;
const NOTES_COLORS = [new Color('#f5dc98'), new Color('#efd2c7'), new Color('#bf8a64')];

type Props = {
  motion: RefObject<BottleMotion>;
  mobile: boolean;
  reduced: boolean;
  active: boolean;
  onReady: () => void;
  onFailure: () => void;
};

function Monitor({ onReady, onFailure, reduced }: Pick<Props, 'onReady' | 'onFailure' | 'reduced'>) {
  const gl = useThree(state => state.gl);
  const invalidate = useThree(state => state.invalidate);
  useEffect(() => {
    const lost = (event: Event) => { event.preventDefault(); onFailure(); };
    gl.domElement.addEventListener('webglcontextlost', lost);
    onReady();
    return () => gl.domElement.removeEventListener('webglcontextlost', lost);
  }, [gl, onReady, onFailure]);
  useEffect(() => {
    if (!reduced) return;
    const redraw = () => invalidate();
    window.addEventListener('scroll', redraw, { passive: true });
    window.addEventListener('resize', redraw);
    return () => { window.removeEventListener('scroll', redraw); window.removeEventListener('resize', redraw); };
  }, [invalidate, reduced]);
  return null;
}

function HeroDetails({ motion, mobile, reduced }: Pick<Props, 'motion' | 'mobile' | 'reduced'>) {
  const word = useRef<Group>(null);
  const shadow = useRef<Group>(null);
  useFrame(state => {
    const { value, distance, heroStart, heroEnd } = motion.current;
    if (word.current) {
      word.current.visible = value < heroEnd;
      const height = state.viewport.getCurrentViewport(state.camera, [0, 0, -1]).height;
      word.current.position.y = value * distance / state.size.height * height;
    }
    if (shadow.current) {
      shadow.current.visible = value < heroStart;
      const height = state.viewport.getCurrentViewport(state.camera, [0, 0, 0]).height;
      shadow.current.position.y = state.size.width <= 480 ? -height * .12 + 1.46 * .42 : mobile ? -Math.min(.3, height * .045) : 0;
    }
  });
  return <>
    <group ref={word}><Wordmark mobile={mobile} /></group>
    <group ref={shadow}>
    <ContactShadows position={[0, -1.46, 0]} opacity={.28} scale={6} blur={2.8} far={3.5}
      resolution={mobile ? 128 : 256} frames={reduced ? 1 : Infinity} />
    </group>
  </>;
}

function Wordmark({ mobile }: { mobile: boolean }) {
  const { camera, viewport, size } = useThree();
  const visible = viewport.getCurrentViewport(camera, [0, 0, -1], size);
  return <Text font="/fonts/montserrat-latin-500-normal.woff" characters="ATMN"
    position={[0, -.10 + (size.width <= 480 ? visible.height * .20 : mobile ? visible.height * .05 : 0), -1]}
    fontSize={Math.min(visible.width * (mobile ? .255 : .27), visible.height * .30)} letterSpacing={-.075}
    color="#000000" anchorX="center" anchorY="middle" sdfGlyphSize={128}>
    ATMAN<meshBasicMaterial color="#000000" toneMapped={false} />
  </Text>;
}

function NotesLight({ motion, reduced }: Pick<Props, 'motion' | 'reduced'>) {
  const light = useRef<DirectionalLight>(null);
  useFrame(() => {
    if (!light.current) return;
    const { value, notesStart, notesEnd } = motion.current;
    const progress = reduced ? -1 : notesLightProgress(value, notesStart, notesEnd);
    light.current.intensity = NOTES_LIGHT_INTENSITY * notesLightEnvelope(progress);
    if (progress < 0) return;
    if (progress <= .5) {
      light.current.color.lerpColors(NOTES_COLORS[0], NOTES_COLORS[1], MathUtils.smoothstep(progress, 1 / 6, .5));
    } else {
      light.current.color.lerpColors(NOTES_COLORS[1], NOTES_COLORS[2], MathUtils.smoothstep(progress, .5, 5 / 6));
    }
  });
  return <directionalLight ref={light} position={[0, 1, 4]} intensity={0} />;
}

export default function BottleScene({ motion, mobile, reduced, active, onReady, onFailure }: Props) {
  return <Canvas className="preview-canvas" aria-hidden="true" dpr={[1, 1.5]}
    camera={{ position: [0, .35, mobile ? 12.2 : 10.8], fov: 32, near: .1, far: 50 }}
    frameloop={!active ? 'never' : reduced ? 'demand' : 'always'}
    gl={{ alpha: true, antialias: !mobile, powerPreference: 'low-power', toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1 }}>
    <Suspense fallback={null}>
      <Monitor onReady={onReady} onFailure={onFailure} reduced={reduced} />
      <Environment resolution={mobile ? 128 : 256} frames={1}>
        <Lightformer form="rect" intensity={4} position={[-3, 1, 2]} target={[0, 0, 0]} scale={[.7, 5, 1]} />
        <Lightformer form="rect" intensity={3} position={[3, 1, 1]} target={[0, 0, 0]} scale={[.8, 5, 1]} />
        <Lightformer form="rect" intensity={7} position={[0, 4, 1]} target={[0, 0, 0]} scale={[4, .7, 1]} />
      </Environment>
      <ambientLight intensity={.7} />
      <directionalLight position={[2, 4, 5]} intensity={1.4} />
      <NotesLight motion={motion} reduced={reduced} />
      <HeroDetails motion={motion} mobile={mobile} reduced={reduced} />
      <Bottle motion={motion} mobile={mobile} reduced={reduced} />
    </Suspense>
  </Canvas>;
}
