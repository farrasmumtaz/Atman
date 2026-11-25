'use client';

import { useEffect, useRef, useState } from 'react';
import type * as THREE from 'three';

type Props = {
  model: string;
  onReady: () => void;
  onFailure: () => void;
};

type Engine = {
  THREE: typeof import('three');
  GLTFLoader: typeof import('three/addons/loaders/GLTFLoader.js').GLTFLoader;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  slot: THREE.Group;
  cache: Map<string, THREE.Group>;
  render: () => void;
};

function normalizeModel(THREEModule: typeof import('three'), root: THREE.Group) {
  const wrapper = new THREEModule.Group();
  root.updateMatrixWorld(true);
  const box = new THREEModule.Box3().setFromObject(root);
  if (!box.isEmpty()) {
    const size = box.getSize(new THREEModule.Vector3());
    const center = box.getCenter(new THREEModule.Vector3());
    const scale = 2.05 / Math.max(size.x, size.y, size.z, 0.001);
    root.position.sub(center).multiplyScalar(scale);
    root.scale.setScalar(scale);
  }
  wrapper.add(root);
  return wrapper;
}

export function PreviewNotes3D({ model, onReady, onFailure }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const readyRef = useRef(onReady);
  const failureRef = useRef(onFailure);
  const entryScale = useRef(1);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    readyRef.current = onReady;
    failureRef.current = onFailure;
  }, [onReady, onFailure]);

  useEffect(() => {
    const container = host.current;
    if (!container) return;
    let cancelled = false;
    let dispose = () => {};

    async function setup() {
      const [THREEModule, { RoomEnvironment }, { GLTFLoader }] = await Promise.all([
        import('three'),
        import('three/addons/environments/RoomEnvironment.js'),
        import('three/addons/loaders/GLTFLoader.js'),
      ]);
      if (cancelled || !container) return;

      let renderer: InstanceType<typeof THREEModule.WebGLRenderer>;
      try {
        renderer = new THREEModule.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
      } catch {
        failureRef.current();
        return;
      }

      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
      renderer.setClearColor(0x000000, 0);
      renderer.toneMapping = THREEModule.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.02;
      renderer.domElement.setAttribute('aria-hidden', 'true');
      container.appendChild(renderer.domElement);

      const scene = new THREEModule.Scene();
      const camera = new THREEModule.PerspectiveCamera(32, 1, 0.1, 100);
      camera.position.set(0, 1.2, 4.35);
      camera.lookAt(0, -0.02, 0);

      const room = new RoomEnvironment();
      const pmrem = new THREEModule.PMREMGenerator(renderer);
      const environment = pmrem.fromScene(room, 0.04);
      scene.environment = environment.texture;
      scene.environmentIntensity = 0.78;
      room.dispose();
      pmrem.dispose();

      scene.add(new THREEModule.AmbientLight(0xfffaf0, 0.6));
      const key = new THREEModule.DirectionalLight(0xfff4df, 1.9);
      key.position.set(-2.8, 4.6, 3.6);
      scene.add(key);
      const rim = new THREEModule.DirectionalLight(0xffffff, 1.25);
      rim.position.set(3.4, 2.2, -2.6);
      scene.add(rim);
      const fill = new THREEModule.DirectionalLight(0xfff5e4, 0.75);
      fill.position.set(1.8, -1.6, 3.2);
      scene.add(fill);

      const slot = new THREEModule.Group();
      slot.rotation.set(0.08, -0.35, 0);
      scene.add(slot);

      const render = () => renderer.render(scene, camera);
      const cache = new Map<string, THREE.Group>();
      engineRef.current = { THREE: THREEModule, GLTFLoader, scene, camera, renderer, slot, cache, render };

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

      const lost = (event: Event) => {
        event.preventDefault();
        renderer.setAnimationLoop(null);
        failureRef.current();
      };
      renderer.domElement.addEventListener('webglcontextlost', lost);

      const media = window.matchMedia('(prefers-reduced-motion: reduce)');
      let last = 0;
      let time = 0;
      let lastRotY = NaN;
      let lastPosY = NaN;
      let lastScale = NaN;

      renderer.setAnimationLoop((now) => {
        const delta = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
        last = now;
        if (!inView || document.hidden) return;
        if (!media.matches) time += delta;
        entryScale.current = media.matches ? 1 : THREEModule.MathUtils.damp(entryScale.current, 1, 9, delta);
        slot.rotation.y = media.matches ? -0.35 : -0.35 + time * 0.28;
        slot.position.y = media.matches ? 0 : Math.sin(time * 0.9) * 0.04;
        slot.scale.setScalar(entryScale.current);

        if (slot.rotation.y !== lastRotY || slot.position.y !== lastPosY || slot.scale.x !== lastScale) {
          render();
          lastRotY = slot.rotation.y;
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
        environment.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    }

    setup().catch(() => {
      if (!cancelled) failureRef.current();
    });

    return () => {
      cancelled = true;
      dispose();
    };
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!ready || !engine) return;
    let active = true;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const mountModel = (group: THREE.Group) => {
      if (!active) return;
      engine.slot.clear();
      engine.slot.add(group);
      entryScale.current = reduced ? 1 : 0.9;
      engine.slot.scale.setScalar(entryScale.current);
      engine.render();
      readyRef.current();
    };

    const cached = engine.cache.get(model);
    if (cached) {
      mountModel(cached);
      return () => {
        active = false;
      };
    }

    const loader = new engine.GLTFLoader();
    loader.load(
      model,
      (gltf) => {
        const normalized = normalizeModel(engine.THREE, gltf.scene);
        engine.cache.set(model, normalized);
        mountModel(normalized);
      },
      undefined,
      () => {
        if (active) failureRef.current();
      },
    );

    return () => {
      active = false;
    };
  }, [model, ready]);

  return <div ref={host} className="preview-notes-canvas" />;
}
