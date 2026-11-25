import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypeScript from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTypeScript,
  // R3F updates Three.js objects and refs imperatively inside its render loop.
  { files: ['src/components/story/ParticleScene.tsx', 'src/components/story/Particles.tsx', 'src/components/story/story-scene.jsx'], rules: { 'react-hooks/immutability': 'off' } },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts']),
]);
