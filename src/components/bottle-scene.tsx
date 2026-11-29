'use client';

import { useEffect, useRef, useState } from 'react';
import { BottleArt } from './bottle-art';
import { showPreviewLabel } from '@/lib/site-config';

export function BottleScene({ name = 'ATMAN', color = '#b8965b' }: { name?: string; color?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const rotation = useRef(0);
  const paused = useRef(false);
  const [isPaused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = host.current;
    if (!container) return;
    let cancelled = false;
    let dispose = () => {};
    async function setup() {
      const [THREE, { RoomEnvironment }, { gsap }, { ScrollTrigger }] = await Promise.all([
        import('three'),
        import('three/addons/environments/RoomEnvironment.js'),
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      if (cancelled || !container) return;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); }
      catch { setFailed(true); return; }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = .92;
      container.appendChild(renderer.domElement);
      renderer.domElement.setAttribute('aria-hidden', 'true');
      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#f2e9de');
      const camera = new THREE.PerspectiveCamera(32, 1, .1, 100);
      camera.position.set(0, .55, 7.6);
      camera.lookAt(0, .25, 0);
      const room = new RoomEnvironment();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const environment = pmrem.fromScene(room, .04);
      scene.environment = environment.texture;
      scene.environmentIntensity = .65;
      room.dispose();
      pmrem.dispose();
      scene.add(new THREE.AmbientLight(0xffffff, .55));
      const key = new THREE.DirectionalLight(0xfff4e2, 1.9);
      key.position.set(-3, 5, 4);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0xffffff, 1.35);
      rim.position.set(4, 2, -1.5);
      scene.add(rim);

      const bottle = new THREE.Group();
      bottle.rotation.set(.04, -.28, -.06);
      scene.add(bottle);

      // Luxury apothecary flacon glass with thick crystal punt base & curved shoulders
      const glassProfile = [
        [0, -1.42], [.67, -1.42], [.77, -1.39], [.82, -1.32], [.825, -1.22], [.825, .66],
        [.820, .75], [.805, .84], [.775, .92], [.725, .99], [.645, 1.05], [.530, 1.10],
        [.395, 1.15], [.295, 1.195], [.275, 1.235], [.275, 1.41],
        [.205, 1.41], [.205, 1.23], [.295, 1.18], [.415, 1.13], [.535, 1.08], [.625, 1.02],
        [.690, .95], [.735, .86], [.752, .75], [.755, .64],
        [.755, -1.04], [.715, -1.10], [.610, -1.135], [.350, -1.120], [0, -1.095],
      ].map(([x, y]) => new THREE.Vector2(x, y));
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: '#faf4e9',
        roughness: .06,
        transmission: .84,
        thickness: .35,
        ior: 1.50,
        clearcoat: .75,
        clearcoatRoughness: .06,
        envMapIntensity: .85,
      });
      bottle.add(new THREE.Mesh(new THREE.LatheGeometry(glassProfile, 64), glassMat));

      // Fragrance liquid with realistic concave meniscus & warm gradient
      const liquidProfile = [
        [0, -1.075], [.59, -1.105], [.70, -1.075], [.735, -.99],
        ...Array.from({ length: 24 }, (_, i) => [.735, -.94 + i * (1.45 / 23)]),
        [.728, .565], [.680, .542], [.460, .530], [0, .526],
      ].map(([x, y]) => new THREE.Vector2(x, y));
      const liquidGeo = new THREE.LatheGeometry(liquidProfile, 64);
      const lPos = liquidGeo.getAttribute('position');
      const lColors = new Float32Array(lPos.count * 3);
      const cBase = new THREE.Color(color).multiplyScalar(.82);
      const cTop = new THREE.Color(color).lerp(new THREE.Color('#f2ddb0'), .45);
      const tmp = new THREE.Color();
      for (let i = 0; i < lPos.count; i++) {
        tmp.lerpColors(cBase, cTop, THREE.MathUtils.clamp((lPos.getY(i) + 1.10) / 1.67, 0, 1));
        tmp.toArray(lColors, i * 3);
      }
      liquidGeo.setAttribute('color', new THREE.Float32BufferAttribute(lColors, 3));
      const liquidMat = new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        color: '#ffffff',
        roughness: .12,
        transmission: .45,
        thickness: .7,
        ior: 1.34,
        envMapIntensity: .5,
      });
      bottle.add(new THREE.Mesh(liquidGeo, liquidMat));

      // Curved translucent atomizer dip tube
      const dipCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 1.24, 0),
        new THREE.Vector3(.04, .55, .02),
        new THREE.Vector3(.16, -.25, .08),
        new THREE.Vector3(.34, -1.03, .14),
      ]);
      const dipTube = new THREE.Mesh(
        new THREE.TubeGeometry(dipCurve, 24, .019, 10, false),
        new THREE.MeshPhysicalMaterial({ color: '#f6efe3', transparent: true, opacity: .38, roughness: .18 }),
      );
      bottle.add(dipTube);

      // Machined stepped brushed-champagne-gold collar & inner crimp sleeve
      const gold = new THREE.MeshStandardMaterial({ color: '#c4ad7c', metalness: .92, roughness: .20 });
      const collarProfile = [
        [0, 1.22], [.305, 1.22], [.312, 1.24], [.312, 1.32],
        [.296, 1.335], [.296, 1.41], [.278, 1.428], [.278, 1.455], [0, 1.455],
      ].map(([x, y]) => new THREE.Vector2(x, y));
      bottle.add(new THREE.Mesh(new THREE.LatheGeometry(collarProfile, 56), gold));

      const crimpProfile = [[0, 1.13], [.175, 1.13], [.190, 1.23], [0, 1.23]].map(([x, y]) => new THREE.Vector2(x, y));
      bottle.add(new THREE.Mesh(new THREE.LatheGeometry(crimpProfile, 48), gold));

      // Weighted satin-obsidian architectural cap with double-stepped top chamfer & gold rim ring
      const capProfile = [
        [0, 1.455], [.375, 1.455], [.402, 1.472], [.404, 1.962],
        [.390, 1.988], [.382, 2.002], [.354, 2.020], [0, 2.020],
      ].map(([x, y]) => new THREE.Vector2(x, y));
      const capMat = new THREE.MeshStandardMaterial({ color: '#171614', metalness: .42, roughness: .24 });
      bottle.add(new THREE.Mesh(new THREE.LatheGeometry(capProfile, 56), capMat));

      const capRingProfile = [
        [.368, 1.442], [.405, 1.442], [.405, 1.460], [.368, 1.460],
      ].map(([x, y]) => new THREE.Vector2(x, y));
      bottle.add(new THREE.Mesh(new THREE.LatheGeometry(capRingProfile, 56), gold));

      // Curved laid cotton-paper front label & minimal back label
      const labelCanvas = document.createElement('canvas');
      labelCanvas.width = 1024; labelCanvas.height = 1024;
      const texture = new THREE.CanvasTexture(labelCanvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const drawLabel = () => {
        const ctx = labelCanvas.getContext('2d');
        if (!ctx) return;
        ctx.fillStyle = '#f5eee3'; ctx.fillRect(0, 0, 1024, 1024);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.022)';
        for (let py = 0; py < 1024; py += 6) ctx.fillRect(0, py, 1024, 1);
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)'; ctx.lineWidth = 4; ctx.strokeRect(44, 44, 936, 936);
        const font = getComputedStyle(document.body).fontFamily || 'Montserrat, sans-serif';
        ctx.fillStyle = '#000'; ctx.textAlign = 'center';
        ctx.font = `500 132px ${font}`; ctx.fillText(name, 512, 415);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)'; ctx.fillRect(432, 480, 160, 3);
        ctx.fillStyle = '#000';
        ctx.font = `500 40px ${font}`;
        ctx.fillText('Signature 01', 512, 575);
        if (showPreviewLabel) {
          ctx.font = `400 32px ${font}`;
          ctx.fillText('Visual konsep', 512, 660);
        }
        ctx.font = `500 46px ${font}`; ctx.fillText('ATMAN', 512, 815);
        texture.needsUpdate = true;
      };
      drawLabel();
      const label = new THREE.Mesh(
        new THREE.CylinderGeometry(.833, .833, .92, 56, 1, true, -.67, 1.34),
        new THREE.MeshStandardMaterial({ map: texture, roughness: .88 }),
      );
      label.position.y = -.20;
      bottle.add(label);

      const backLabel = new THREE.Mesh(
        new THREE.CylinderGeometry(.831, .831, .78, 40, 1, true, Math.PI - .52, 1.04),
        new THREE.MeshStandardMaterial({ color: '#eee4d3', roughness: .88 }),
      );
      backLabel.position.y = -.20;
      bottle.add(backLabel);

      const media = window.matchMedia('(prefers-reduced-motion: reduce)');
      let inView = true;
      let last = 0;
      let time = 0;
      let automaticAngle = 0;
      let automaticY = 0;
      let lastRotation = NaN;
      let lastY = NaN;
      const scroll = { angle: 0 };
      gsap.registerPlugin(ScrollTrigger);
      const motion = gsap.matchMedia();
      motion.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.to(scroll, { angle: .65, ease: 'none', scrollTrigger: { trigger: container, start: 'top top', end: 'bottom top', scrub: true } });
      });
      const render = () => renderer.render(scene, camera);
      void document.fonts.ready.then(() => { if (!cancelled) { drawLabel(); render(); } });
      const resize = new ResizeObserver(() => {
        const { width, height } = container.getBoundingClientRect();
        renderer.setSize(width, height);
        camera.aspect = width / Math.max(height, 1); camera.updateProjectionMatrix(); render();
      });
      resize.observe(container);
      const visibility = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; }, { threshold: .01 });
      visibility.observe(container);
      const drag = { x: 0, start: 0, active: false };
      const pointerDown = (event: PointerEvent) => {
        if (event.pointerType === 'touch') return;
        drag.active = true; drag.x = event.clientX; drag.start = rotation.current;
        container.setPointerCapture(event.pointerId);
      };
      const pointerMove = (event: PointerEvent) => { if (drag.active) rotation.current = drag.start + (event.clientX - drag.x) * .009; };
      const pointerUp = () => { drag.active = false; };
      container.addEventListener('pointerdown', pointerDown);
      container.addEventListener('pointermove', pointerMove);
      container.addEventListener('pointerup', pointerUp);
      container.addEventListener('pointercancel', pointerUp);
      const lost = (event: Event) => { event.preventDefault(); setFailed(true); renderer.setAnimationLoop(null); };
      renderer.domElement.addEventListener('webglcontextlost', lost);
      renderer.setAnimationLoop((now) => {
        const delta = Math.min((now - last) / 1000, .05); last = now;
        if (!inView || document.hidden) return;
        if (!media.matches && !paused.current && !drag.active) {
          time += delta;
          automaticAngle = scroll.angle + Math.sin(time * .35) * .18;
          automaticY = Math.sin(time * .8) * .06;
        }
        if (media.matches) { automaticAngle = 0; automaticY = 0; }
        bottle.rotation.y = -.28 + rotation.current + automaticAngle;
        bottle.position.y = automaticY;
        if (bottle.rotation.y !== lastRotation || bottle.position.y !== lastY) {
          render(); lastRotation = bottle.rotation.y; lastY = bottle.position.y;
        }
      });
      setReady(true);
      dispose = () => {
        renderer.setAnimationLoop(null); motion.revert(); resize.disconnect(); visibility.disconnect();
        container.removeEventListener('pointerdown', pointerDown); container.removeEventListener('pointermove', pointerMove);
        container.removeEventListener('pointerup', pointerUp); container.removeEventListener('pointercancel', pointerUp);
        renderer.domElement.removeEventListener('webglcontextlost', lost);
        bottle.traverse((object) => { if (object instanceof THREE.Mesh) { object.geometry.dispose(); const materials = Array.isArray(object.material) ? object.material : [object.material]; materials.forEach((material) => material.dispose()); } });
        texture.dispose(); environment.dispose(); renderer.dispose(); renderer.domElement.remove();
      };
    }
    setup().catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; dispose(); };
  }, [name, color]);

  return <figure className="bottle-viewer">
    <div className="bottle-stage" ref={host} role="img" aria-label={`Visual konsep botol 3D ${name}; bukan kemasan final`}>
      {(!ready || failed) && <BottleArt name={name} color={color} className="bottle-fallback" />}
    </div>
    <figcaption className="sr-only">Visual konsep botol 3D. {failed ? 'Tampilan ilustrasi sebagai pengganti 3D.' : 'Gunakan tombol kiri dan kanan untuk memutar model.'}</figcaption>
    {ready && !failed && <div className="viewer-controls" aria-label="Kontrol model botol">
      <button type="button" onClick={() => { rotation.current -= Math.PI / 4; }} aria-label="Putar botol ke kiri">←</button>
      <button type="button" onClick={() => { paused.current = !paused.current; setPaused(paused.current); }} aria-pressed={isPaused}>{isPaused ? 'Lanjutkan animasi' : 'Jeda animasi'}</button>
      <button type="button" onClick={() => { rotation.current += Math.PI / 4; }} aria-label="Putar botol ke kanan">→</button>
    </div>}
  </figure>;
}
