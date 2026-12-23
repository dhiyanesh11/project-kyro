import { defineConfig } from 'tsup';

export default defineConfig({
  entry: { main: 'src/main.ts', admin: 'src/scripts/admin.ts' },
  format: 'esm',
  platform: 'node',
  target: 'node20',
  outDir: 'dist',
  clean: true,
  sourcemap: true,
  // Bundle the workspace package; keep native/runtime deps external.
  noExternal: ['@ark/shared'],
});
