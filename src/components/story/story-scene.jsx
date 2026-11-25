'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import { MathUtils, PMREMGenerator, Vector3 } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BottleModel } from './bottle-model';
import { createStoryPose, sampleStory } from '@/lib/story-motion';
import ParticleCanvas, { ParticleScene } from './ParticleScene';

function Studio({ onReady, onFailure }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const room = new RoomEnvironment();
    const generator = new PMREMGenerator(gl);
    const target = generator.fromScene(room, .04);
    scene.environment = target.texture;
    room.dispose(); generator.dispose();
    const lost = (event) => { event.preventDefault(); onFailure(); };
    gl.domElement.addEventListener('webglcontextlost', lost);
    onReady();
    return () => { scene.environment = null; target.dispose(); gl.domElement.removeEventListener('webglcontextlost', lost); };
  }, [gl, scene, onReady, onFailure]);
  return <>
    <ambientLight intensity={.5} />
    <directionalLight position={[-4, 6, 5]} intensity={2} color="#fff1db" />
    <directionalLight position={[5, 3, -2]} intensity={1.4} />
  </>;
}

function Choreography({ eventSource, motion, mobile, onReady, onFailure }) {
  const bottle = useRef(null);
  const hovered = useRef(false);
  const time = useRef(0);
  const pose = useMemo(() => createStoryPose(), []);
  const look = useMemo(() => new Vector3(0, .3, 0), []);
  useFrame(({ camera, pointer }, delta) => {
    const dt = Math.min(delta, .05);
    const target = sampleStory(motion.current.progress, mobile, pose);
    if (mobile) { target.scale *= .32; target.y = 1.05; }
    if (!mobile && camera.aspect < 1.25) { target.x *= .6; target.scale *= .75; }
    if (!motion.current.paused) time.current += dt;
    const parallaxX = mobile || motion.current.paused ? 0 : pointer.x * .07;
    const parallaxY = mobile || motion.current.paused ? 0 : pointer.y * .045;
    const idle = motion.current.paused ? 0 : Math.sin(time.current * .35) * .12;
    const group = bottle.current;
    if (group) {
      group.position.x = MathUtils.damp(group.position.x, target.x, 8, dt);
      group.position.y = MathUtils.damp(group.position.y, target.y, 8, dt);
      group.rotation.x = MathUtils.damp(group.rotation.x, target.rx + parallaxY, 8, dt);
      group.rotation.y = MathUtils.damp(group.rotation.y, target.ry + parallaxX + idle, 8, dt);
      group.rotation.z = MathUtils.damp(group.rotation.z, target.rz, 8, dt);
      const scale = MathUtils.damp(group.scale.x, target.scale * (hovered.current && !mobile ? 1.035 : 1), 8, dt);
      group.scale.setScalar(scale);
    }
    camera.position.x = MathUtils.damp(camera.position.x, target.cameraX, 8, dt);
    camera.position.y = MathUtils.damp(camera.position.y, target.cameraY, 8, dt);
    camera.position.z = MathUtils.damp(camera.position.z, target.cameraZ, 8, dt);
    look.y = MathUtils.damp(look.y, target.lookY, 8, dt);
    camera.lookAt(look);
  });
  return <>
    <Studio onReady={onReady} onFailure={onFailure} />
    <group ref={bottle} name="signature-bottle" onPointerOver={() => { hovered.current = true; }} onPointerOut={() => { hovered.current = false; }}>
      <Suspense fallback={null}><BottleModel mobile={mobile} /></Suspense>
      <Suspense fallback={null}><ParticleScene eventSource={eventSource} motion={motion} mobile={mobile} /></Suspense>
    </group>

    {!mobile && <ContactShadows position={[0, -2.25, 0]} opacity={.19} scale={20} blur={3.2} far={7} resolution={128} frames={Infinity} color="#5b4a34" />}
  </>;
}

export default function StoryScene({ eventSource, motion, mobile, onReady, onFailure }) {
  return <ParticleCanvas eventSource={eventSource} mobile={mobile}>
    <Choreography eventSource={eventSource} motion={motion} mobile={mobile} onReady={onReady} onFailure={onFailure} />
  </ParticleCanvas>;
}
