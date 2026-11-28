'use client';

import { useEffect, useRef, useState } from 'react';
import type * as THREE from 'three';
import { BotanicalArt } from './botanical-art';

type NotesSceneProps = {
  model: string;
  label: string;
  ingredients: string;
  fallbackArt: 'citrus' | 'flower' | 'wood';
};

type EngineState = {
  THREE: typeof import('three');
  GLTFLoader: typeof import('three/addons/loaders/GLTFLoader.js').GLTFLoader;
  DRACOLoader: typeof import('three/addons/loaders/DRACOLoader.js').DRACOLoader;
  MeshoptDecoder: typeof import('three/addons/libs/meshopt_decoder.module.js').MeshoptDecoder;
  draco: InstanceType<typeof import('three/addons/loaders/DRACOLoader.js').DRACOLoader>;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  slot: THREE.Group;
  cache: Map<string, THREE.Group>;
  render: () => void;
};

function normalizeLoadedModel(THREEModule: typeof import('three'), root: THREE.Group) {
  const wrapper = new THREEModule.Group();
  root.updateMatrixWorld(true);
  const box = new THREEModule.Box3().setFromObject(root);
  if (!box.isEmpty()) {
    const size = box.getSize(new THREEModule.Vector3());
    const center = box.getCenter(new THREEModule.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const scale = 2.05 / maxDim;
    root.position.sub(center).multiplyScalar(scale);
    root.scale.setScalar(scale);
  }
  wrapper.add(root);
  return wrapper;
}

export function NotesScene({ model, label, ingredients, fallbackArt }: NotesSceneProps) {
  const host = useRef<HTMLDivElement>(null);
  const engineRef = useRef<EngineState | null>(null);
  const rotationY = useRef(0);
  const rotationX = useRef(0);
  const entryScale = useRef(1);
  const paused = useRef(false);
  const resetView = useRef(false);
  const [isPaused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = host.current;
    if (!container) return;
    let cancelled = false;
    let dispose = () => {};

    async function setup() {
      const [THREEModule, { RoomEnvironment }, { GLTFLoader }, { DRACOLoader }, { MeshoptDecoder }] = await Promise.all([
        import('three'),
        import('three/addons/environments/RoomEnvironment.js'),
        import('three/addons/loaders/GLTFLoader.js'),
        import('three/addons/loaders/DRACOLoader.js'),
        import('three/addons/libs/meshopt_decoder.module.js'),
      ]);
      if (cancelled || !container) return;
      const draco = new DRACOLoader();
      draco.setDecoderPath('/draco/');

      let renderer: InstanceType<typeof THREEModule.WebGLRenderer>;
      try {
        renderer = new THREEModule.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
      } catch {
        setFailed(true);
        return;
      }

      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
      renderer.toneMapping = THREEModule.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.02;
      renderer.domElement.setAttribute('aria-hidden', 'true');
      container.appendChild(renderer.domElement);

      const scene = new THREEModule.Scene();
      scene.background = new THREEModule.Color('#dad8c8');
      const camera = new THREEModule.PerspectiveCamera(32, 1, 0.1, 100);
      camera.position.set(0, 1.25, 4.35);
      camera.lookAt(0, -0.04, 0);

      const room = new RoomEnvironment();
      const pmrem = new THREEModule.PMREMGenerator(renderer);
      const environment = pmrem.fromScene(room, 0.04);
      scene.environment = environment.texture;
      scene.environmentIntensity = 0.78;
      room.dispose();
      pmrem.dispose();

      scene.add(new THREEModule.AmbientLight(0xfffaf0, 0.58));
      const key = new THREEModule.DirectionalLight(0xfff4df, 1.95);
      key.position.set(-2.8, 4.6, 3.6);
      scene.add(key);
      const rim = new THREEModule.DirectionalLight(0xffffff, 1.2);
      rim.position.set(3.4, 2.2, -2.6);
      scene.add(rim);
      const fill = new THREEModule.DirectionalLight(0xfff5e4, 0.72);
      fill.position.set(1.8, -1.6, 3.2);
      scene.add(fill);

      const slot = new THREEModule.Group();
      slot.rotation.set(0.08, -0.35, 0);
      scene.add(slot);

      const render = () => renderer.render(scene, camera);
      const cache = new Map<string, THREE.Group>();
      engineRef.current = { THREE: THREEModule, GLTFLoader, DRACOLoader, MeshoptDecoder, draco, scene, camera, renderer, slot, cache, render };

      const resize = new ResizeObserver(() => {
        const { width, height } = container.getBoundingClientRect();
        if (width <= 0 || height <= 0) return;
        renderer.setSize(width, height);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        render();
      });
      resize.observe(container);

      let inView = true;
      const visibility = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
      }, { threshold: 0.01 });
      visibility.observe(container);

      const drag = { active: false, x: 0, y: 0, startYRot: 0, startXRot: 0 };
      const pointerDown = (event: PointerEvent) => {
        if (event.pointerType === 'touch') return;
        drag.active = true;
        drag.x = event.clientX;
        drag.y = event.clientY;
        drag.startYRot = rotationY.current;
        drag.startXRot = rotationX.current;
        container.setPointerCapture(event.pointerId);
      };
      const pointerMove = (event: PointerEvent) => {
        if (!drag.active) return;
        rotationY.current = drag.startYRot + (event.clientX - drag.x) * 0.009;
        rotationX.current = Math.max(-0.48, Math.min(0.48, drag.startXRot + (event.clientY - drag.y) * 0.006));
      };
      const pointerUp = () => {
        drag.active = false;
      };
      container.addEventListener('pointerdown', pointerDown);
      container.addEventListener('pointermove', pointerMove);
      container.addEventListener('pointerup', pointerUp);
      container.addEventListener('pointercancel', pointerUp);

      const lost = (event: Event) => {
        event.preventDefault();
        setFailed(true);
        renderer.setAnimationLoop(null);
      };
      renderer.domElement.addEventListener('webglcontextlost', lost);

      const media = window.matchMedia('(prefers-reduced-motion: reduce)');
      let last = 0;
      let time = 0;
      let lastRotY = NaN;
      let lastRotX = NaN;
      let lastPosY = NaN;
      let lastScale = NaN;

      renderer.setAnimationLoop((now) => {
        const delta = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
        last = now;
        if (!inView || document.hidden) return;
        if (!media.matches && !paused.current && !drag.active) {
          time += delta;
        }
        entryScale.current = media.matches ? 1 : THREEModule.MathUtils.damp(entryScale.current, 1, 9, delta);
        const autoY = media.matches ? 0 : time * 0.28;
        const floatY = media.matches ? 0 : Math.sin(time * 0.9) * 0.04;
        slot.rotation.y = -0.35 + rotationY.current + autoY;
        slot.rotation.x = 0.08 + rotationX.current;
        slot.position.y = floatY;
        slot.scale.setScalar(entryScale.current);

        if (resetView.current || slot.rotation.y !== lastRotY || slot.rotation.x !== lastRotX || slot.position.y !== lastPosY || slot.scale.x !== lastScale) {
          resetView.current = false;
          render();
          lastRotY = slot.rotation.y;
          lastRotX = slot.rotation.x;
          lastPosY = slot.position.y;
          lastScale = slot.scale.x;
        }
      });

      setReady(true);

      dispose = () => {
        engineRef.current = null;
        renderer.setAnimationLoop(null);
        resize.disconnect();
        visibility.disconnect();
        container.removeEventListener('pointerdown', pointerDown);
        container.removeEventListener('pointermove', pointerMove);
        container.removeEventListener('pointerup', pointerUp);
        container.removeEventListener('pointercancel', pointerUp);
        renderer.domElement.removeEventListener('webglcontextlost', lost);
        cache.forEach((cached) => {
          cached.traverse((object) => {
            if (object instanceof THREEModule.Mesh) {
              object.geometry.dispose();
              const mats = Array.isArray(object.material) ? object.material : [object.material];
              mats.forEach((mat) => mat.dispose());
            }
          });
        });
        cache.clear();
        draco.dispose();
        environment.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    }

    setup().catch(() => {
      if (!cancelled) setFailed(true);
    });

    return () => {
      cancelled = true;
      dispose();
    };
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!ready || failed || !engine) return;
    let active = true;

    const mountModel = (group: THREE.Group) => {
      if (!active) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      engine.slot.clear();
      engine.slot.add(group);
      rotationY.current = 0;
      rotationX.current = 0;
      entryScale.current = reduced ? 1 : 0.9;
      engine.slot.scale.setScalar(entryScale.current);
      resetView.current = true;
      engine.render();
    };

    const cached = engine.cache.get(model);
    if (cached) {
      mountModel(cached);
      return () => {
        active = false;
      };
    }

    const loader = new engine.GLTFLoader();
    loader.setDRACOLoader(engine.draco);
    loader.setMeshoptDecoder(engine.MeshoptDecoder);
    loader.load(
      model,
      (gltf) => {
        const normalized = normalizeLoadedModel(engine.THREE, gltf.scene);
        engine.cache.set(model, normalized);
        mountModel(normalized);
      },
      undefined,
      () => {
        if (active) setFailed(true);
      },
    );

    return () => {
      active = false;
    };
  }, [model, ready, failed]);

  return (
    <figure className="note-viewer">
      <div className="note-stage" ref={host} role="img" aria-label={`3D ingredient model for ${label}: ${ingredients}`}>
        {(!ready || failed) && <BotanicalArt kind={fallbackArt} />}
      </div>
      <figcaption className="sr-only">
        3D composition model for {label}: {ingredients}.{' '}
        {failed ? 'Illustrated view shown as a fallback for 3D.' : 'Drag or use left and right controls to rotate the model.'}
      </figcaption>
      {ready && !failed && (
        <div className="note-viewer-controls" aria-label={`3D model controls for ${label}`}>
          <button type="button" onClick={() => { rotationY.current -= Math.PI / 4; resetView.current = true; }} aria-label="Rotate notes model left">←</button>
          <button type="button" onClick={() => { paused.current = !paused.current; setPaused(paused.current); }} aria-pressed={isPaused}>
            {isPaused ? 'Resume' : 'Pause'}
          </button>
          <button type="button" onClick={() => { rotationY.current += Math.PI / 4; resetView.current = true; }} aria-label="Rotate notes model right">→</button>
        </div>
      )}
    </figure>
  );
}
