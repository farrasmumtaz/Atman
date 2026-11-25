# ATMAN fragrance effect layer

One fixed full-screen R3F Canvas lives in `ParticleScene.tsx`; the existing dynamically loaded client scene supplies its bottle, studio and camera choreography. `ParticleScene` joins the bottle group; `Particles.tsx` uploads one Points geometry and ShaderMaterial. No page sections, layout or product copy were added. The existing note illustrations remain.

States: `hero`/`signature` = mist; `notes-citrus` = citrus eddies; `notes-floral`/`notes-flower` = floral flow; `notes-wood` = amber wood-grain ribbons; `bottle`/`detail` = sampled bottle surface with silhouette emphasis; collection returns to mist. Real section offsets drive the scroll controller. Hash aliases also work when no corresponding DOM ID exists. Manual wheel/touch/keyboard input returns control to scroll.

ScrollTrigger scrub is 1.2. A single state float is tweened for 1.6 seconds with power3.inOut, then damped in useFrame. Geometry positions, per-particle random attributes and GLB samples are allocated once. The vertex shader combines two curl fields and a third simplex frequency, analytic noise gradients, center-based stagger and smootherstep morph easing. Palettes mix in the fragment shader. Soft sprites use additive blending with depthWrite disabled.

Desktop: 20,000 points. Mobile: 6,000. DPR range: 1–2. Lenis uses GSAP's ticker and lagSmoothing(0); cleanup removes only this layer's ticker callback, tween/ScrollTrigger and Lenis instance. Geometries/materials and temporary sampled mesh clones are disposed. Cached GLTF resources are not disposed by the sampler.

Hidden tabs pause time, morph tween, Lenis and the renderer. The existing reduced-motion/static mode uses the static SVG fallback and unmounts WebGL. Browser verification covers this integration; hidden-tab handling is tested via a simulated visibility event because headless tabs remain visible. No claim of real-device FPS, Safari coverage or native background-tab verification.

## Bottle asset

`public/models/atman-concept.glb` is a procedural placeholder made from the current bottle dimensions, not approved ATMAN packaging. It is loaded using useGLTF and sampled with MeshSurfaceSampler across all meshes, respecting world transforms and surface areas. `scripts/create-concept-bottle.mjs` regenerates it without installing dependencies.

For an approved GLB, replace the modelUrl supplied to Particles and the rendered bottle source together. Sampling normalizes height to 3.55 units and aligns the concept bottle's center at y=0.445; recheck alignment if the real asset has a different origin. The material must remain inside the same transformed bottle group so the sampled outline follows its camera/motion.

Checks: `npm run typecheck`, `npm test`, `npm run build`; browser regression: `node .taste-skill/check-particles.mjs` using the already-installed ndemo Playwright. Screenshots/results are in `.taste-skill/particles/`. The Dala reference was retrieved as page content; this is an original effect implementation, not a copied shader or a verified visual recreation of that site.
