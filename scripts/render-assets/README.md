# ATMAN procedural concept still lifes

These are **procedural conceptual renders, not real product photos**. Bottles, botanical combinations, colors, and packaging are art direction only; they do not verify real ingredients, formulations, or actual manufactured packaging.

All geometry and surface maps were generated locally in `scene.js`: curved jasmine petals, buds, veined tea-like leaves, citrus peel/pulp, wood grain, rounded glass bottles, black caps, and canvas-drawn cream CONCEPT labels. No photographs, downloaded models, external textures, or remote services were used. Three.js and its RoomEnvironment/RoundedBoxGeometry helpers come from the project's existing installed dependency. No new JavaScript dependencies are required.

## Reproduce

From the project root, run:

```sh
python scripts/render-assets/serve.py
```

Open `http://127.0.0.1:8766/?export=all` in a WebGL-capable browser. The page renders all six scenes and POSTs PNG canvas captures to the local server; existing Pillow converts them to WebP at quality 95 (automatically reduced only if needed to meet 250,000 bytes). It writes exactly the six named assets under `public/images/renders/`. Inspect `window.exportResults` in the browser console for the output manifest. Stop the server with Ctrl+C when finished.

For individual scene inspection, use `?asset=flower`, `?asset=citrus`, `?asset=wood`, `?asset=atman`, `?asset=senja`, or `?asset=hening`. Browser-console `await window.exportAll()` regenerates all files without navigating.

The server binds only 127.0.0.1:8766 and serves only a prepared `atman-render` scratch directory, not the project or home directory. The save endpoint accepts only the six approved names and exactly 1200×1000 images. Existing localhost:3000 development servers are not touched.

## Rendering

Three.js WebGL, orthographic studio cameras, physically based matte botanical materials, transmissive tinted glass, procedural canvas maps, an environment-lit warm cream studio, and variance-shadow-map soft shadows. Fixed PRNG seed makes procedural textures and arrangement repeatable. Outputs are all 1200×1000, 6:5, RGB WebP. Labels explicitly say CONCEPT.

The generated WebPs were decoded and checked for dimensions/size, and visually inspected together as a contact sheet. Lighting, matte peel, flower curvature, cluster fullness, leaf veins, and shadow softness were refined after browser screenshot inspection. Illustrations intentionally retain a rendered/editorial character rather than asserting photographic authenticity.
