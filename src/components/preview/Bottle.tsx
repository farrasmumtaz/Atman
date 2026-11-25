import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MeshTransmissionMaterial } from '@react-three/drei';
import {
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  MathUtils,
  MeshStandardMaterial,
  SRGBColorSpace,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';

export type BottleMotion = { value: number; distance: number; heroStart: number; heroEnd: number; storyStart: number; storyEnd: number; notesStart: number; notesEnd: number; pointerX: number; pointerY: number };

type BottleProps = { motion: RefObject<BottleMotion>; mobile: boolean; reduced: boolean };

export function Bottle({ motion, mobile, reduced }: BottleProps) {
  const group = useRef<Group>(null);
  const initialized = useRef(false);
  const labelMaterial = useRef<MeshStandardMaterial>(null);
  const time = useRef(0);
  const gl = useThree(state => state.gl);
  const compact = useThree(state => state.size.width <= 480);

  const glass = useMemo(() => [
    [0, -1.42], [.67, -1.42], [.77, -1.39], [.82, -1.32], [.825, -1.22], [.825, .66],
    [.820, .75], [.805, .84], [.775, .92], [.725, .99], [.645, 1.05], [.530, 1.10],
    [.395, 1.15], [.295, 1.195], [.275, 1.235], [.275, 1.41],
    [.205, 1.41], [.205, 1.23], [.295, 1.18], [.415, 1.13], [.535, 1.08], [.625, 1.02],
    [.690, .95], [.735, .86], [.752, .75], [.755, .64],
    [.755, -1.04], [.715, -1.10], [.610, -1.135], [.350, -1.120], [0, -1.095],
  ].map(([x, y]) => new Vector2(x, y)), []);

  const liquid = useMemo(() => [
    [0, -1.075], [.59, -1.105], [.70, -1.075], [.735, -.99],
    ...Array.from({ length: 28 }, (_, i) => [.735, -.94 + i * (1.45 / 27)]),
    [.728, .565], [.680, .542], [.460, .530], [0, .526],
  ].map(([x, y]) => new Vector2(x, y)), []);

  const liquidGeometry = useMemo(() => {
    const geometry = new LatheGeometry(liquid, mobile ? 56 : 96);
    const position = geometry.getAttribute('position');
    const colors = new Float32Array(position.count * 3);
    const base = new Color('#ad6a28');
    const top = new Color('#ebd49b');
    const color = new Color();
    for (let i = 0; i < position.count; i++) {
      color.lerpColors(base, top, MathUtils.clamp((position.getY(i) + 1.10) / 1.67, 0, 1));
      color.toArray(colors, i * 3);
    }
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    return geometry;
  }, [liquid, mobile]);

  const dipTubeGeometry = useMemo(() => {
    const curve = new CatmullRomCurve3([
      new Vector3(0, 1.24, 0),
      new Vector3(.04, .55, .02),
      new Vector3(.16, -.25, .08),
      new Vector3(.34, -1.03, .14),
    ]);
    return new TubeGeometry(curve, mobile ? 18 : 28, .019, mobile ? 8 : 12, false);
  }, [mobile]);

  const collarGeometry = useMemo(() => {
    const profile = [
      [0, 1.22], [.305, 1.22], [.312, 1.24], [.312, 1.32],
      [.296, 1.335], [.296, 1.41], [.278, 1.428], [.278, 1.455], [0, 1.455],
    ].map(([x, y]) => new Vector2(x, y));
    return new LatheGeometry(profile, mobile ? 40 : 56);
  }, [mobile]);

  const crimpGeometry = useMemo(() => {
    const profile = [
      [0, 1.13], [.175, 1.13], [.190, 1.23], [0, 1.23],
    ].map(([x, y]) => new Vector2(x, y));
    return new LatheGeometry(profile, mobile ? 32 : 48);
  }, [mobile]);

  const capGeometry = useMemo(() => {
    const profile = [
      [0, 1.455], [.375, 1.455], [.402, 1.472], [.404, 1.962],
      [.390, 1.988], [.382, 2.002], [.354, 2.020], [0, 2.020],
    ].map(([x, y]) => new Vector2(x, y));
    return new LatheGeometry(profile, mobile ? 40 : 56);
  }, [mobile]);

  const capRingGeometry = useMemo(() => {
    const profile = [
      [.368, 1.442], [.405, 1.442], [.405, 1.460], [.368, 1.460],
    ].map(([x, y]) => new Vector2(x, y));
    return new LatheGeometry(profile, mobile ? 40 : 56);
  }, [mobile]);

  const background = useMemo(() => new Color('#f2e9de'), []);
  const label = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 2048;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = gl.capabilities.getMaxAnisotropy();
    const draw = () => {
      const context = canvas.getContext('2d');
      if (!context) return;
      context.fillStyle = '#f5eee3';
      context.fillRect(0, 0, 2048, 2048);
      context.fillStyle = 'rgba(0, 0, 0, 0.022)';
      for (let py = 0; py < 2048; py += 10) context.fillRect(0, py, 2048, 2);
      context.strokeStyle = 'rgba(0, 0, 0, 0.22)';
      context.lineWidth = 6;
      context.strokeRect(72, 72, 1904, 1904);
      context.fillStyle = '#000000';
      context.textAlign = 'center';
      const font = getComputedStyle(document.body).fontFamily;
      context.font = `500 248px ${font}`;
      context.fillText('ATMAN', 1024, 860);
      context.fillStyle = 'rgba(0, 0, 0, 0.35)';
      context.fillRect(884, 985, 280, 4);
      context.fillStyle = '#000000';
      context.font = `500 66px ${font}`;
      context.fillText('CITRUS · WOODY', 1024, 1140);
      context.fillStyle = 'rgba(0, 0, 0, 0.58)';
      context.font = `400 68px ${font}`;
      context.fillText('Preview • Concept', 1024, 1460);
      texture.needsUpdate = true;
    };
    draw();
    return { texture, draw };
  }, [gl]);

  useEffect(() => {
    let mounted = true;
    void document.fonts.ready.then(() => { if (mounted) label.draw(); });
    return () => { mounted = false; label.texture.dispose(); };
  }, [label]);

  useEffect(() => () => {
    liquidGeometry.dispose();
    dipTubeGeometry.dispose();
    collarGeometry.dispose();
    crimpGeometry.dispose();
    capGeometry.dispose();
    capRingGeometry.dispose();
  }, [liquidGeometry, dipTubeGeometry, collarGeometry, crimpGeometry, capGeometry, capRingGeometry]);

  useFrame((state, delta) => {
    if (!group.current) return;
    const dt = Math.max(.001, Math.min(delta, .05));
    if (!reduced) time.current += dt;
    const { value, heroStart, heroEnd, storyStart, storyEnd, notesStart, notesEnd } = motion.current;
    const progress = MathUtils.smoothstep(value, heroStart, heroEnd);
    const idle = reduced ? 0 : Math.sin(time.current * .48) * .025 * (1 - progress);
    const x = reduced || mobile ? 0 : motion.current.pointerX;
    const y = reduced || mobile ? 0 : motion.current.pointerY;
    const viewport = state.viewport.getCurrentViewport(state.camera, [0, 0, 0]);
    const heroFit = Math.min(1, state.size.height / (state.size.width * .4));
    const heroScale = heroFit * (compact ? .58 : 1);
    const heroOffsetY = compact ? -viewport.height * .12 : mobile ? -Math.min(.3, viewport.height * .045) : 0;
    let targetY = idle + (heroOffsetY - 1.42 * (1 - heroFit)) * (1 - progress) + (mobile ? -viewport.height * .20 : -viewport.height * .08) * progress;
    let targetScale = MathUtils.lerp(heroScale, mobile ? .40 : .66, progress);
    let targetX = (mobile ? .10 : .16) * (1 - progress);
    if (!reduced && storyEnd > storyStart && value >= storyStart && value <= storyEnd) {
      const story = MathUtils.clamp((value - storyStart) / (storyEnd - storyStart), 0, 1);
      const enter = MathUtils.smoothstep(story, 0, .28);
      const label = MathUtils.smoothstep(story, .35, .68);
      const leave = MathUtils.smoothstep(story, .72, 1);
      const baselineY = mobile ? -viewport.height * .20 : -viewport.height * .08;
      if (mobile) {
        targetScale = MathUtils.lerp(.40, .825, enter * (1 - leave));
        targetY = baselineY;
      } else {
        targetX = viewport.width * .20 * enter * (1 - leave);
        targetScale = MathUtils.lerp(MathUtils.lerp(.66, MathUtils.lerp(1.35, 1.15, label), enter), .66, leave);
        targetY = MathUtils.lerp(MathUtils.lerp(baselineY, MathUtils.lerp(-1.6, -.25, label), enter), baselineY, leave);
      }
    }
    if (compact && !reduced && value >= notesStart && value <= notesEnd) {
      targetScale = .52;
    }
    const lambda = reduced || !initialized.current ? 10000 : 5;
    group.current.position.x = MathUtils.damp(group.current.position.x, targetX, lambda, dt);
    group.current.position.y = MathUtils.damp(group.current.position.y, targetY, lambda, dt);
    group.current.rotation.x = MathUtils.damp(group.current.rotation.x, .02 + y * .07 * (1 - progress), lambda, dt);
    group.current.rotation.y = MathUtils.damp(group.current.rotation.y, -.18 * (1 - progress) + x * .12 * (1 - progress) + (reduced ? 0 : Math.sin(time.current * .23) * .06 * (1 - progress)), lambda, dt);
    group.current.rotation.z = MathUtils.damp(group.current.rotation.z, .025 * (1 - progress), lambda, dt);
    const scale = MathUtils.damp(group.current.scale.x, targetScale, lambda, dt);
    group.current.scale.setScalar(scale);
    initialized.current = true;
  });

  return <group ref={group} rotation={[.02, -.18, .025]}>
    <mesh castShadow>
      <latheGeometry args={[glass, mobile ? 44 : 72]} />
      <MeshTransmissionMaterial backside samples={compact ? 6 : mobile ? 4 : 8} resolution={compact ? 256 : mobile ? 128 : 512}
        backsideResolution={compact ? 128 : mobile ? 64 : 256} ior={1.5} thickness={.24}
        chromaticAberration={compact ? 0 : .0004} anisotropicBlur={0} roughness={.02} color="#faf4e9" background={background} />
    </mesh>
    <mesh geometry={liquidGeometry} dispose={null}>
      <meshPhysicalMaterial vertexColors color="#ffffff" transmission={.68} thickness={.8} ior={1.34} roughness={.10}
        emissive="#b36a26" emissiveIntensity={.06} />
    </mesh>
    <mesh geometry={dipTubeGeometry} dispose={null}>
      <meshPhysicalMaterial color="#f6efe3" transparent opacity={.38} roughness={.18} />
    </mesh>
    <mesh geometry={collarGeometry} castShadow dispose={null}>
      <meshStandardMaterial color="#c4ad7c" metalness={.92} roughness={.20} />
    </mesh>
    <mesh geometry={crimpGeometry} dispose={null}>
      <meshStandardMaterial color="#c4ad7c" metalness={.92} roughness={.22} />
    </mesh>
    <mesh geometry={capGeometry} castShadow dispose={null}>
      <meshStandardMaterial color="#171614" metalness={.42} roughness={.24} />
    </mesh>
    <mesh geometry={capRingGeometry} dispose={null}>
      <meshStandardMaterial color="#c4ad7c" metalness={.92} roughness={.20} />
    </mesh>
    <mesh position={[0, -.20, 0]} renderOrder={2}
      onBeforeRender={renderer => { if (labelMaterial.current) labelMaterial.current.colorWrite = labelMaterial.current.depthWrite = renderer.getRenderTarget() === null; }}
      onAfterRender={() => { if (labelMaterial.current) labelMaterial.current.colorWrite = labelMaterial.current.depthWrite = true; }}>
      <cylinderGeometry args={[.833, .833, .92, mobile ? 44 : 64, 1, true, -.67, 1.34]} />
      <meshStandardMaterial ref={labelMaterial} map={label.texture} roughness={.88} />
    </mesh>
  </group>;
}
