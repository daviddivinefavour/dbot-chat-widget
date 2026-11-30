import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  // Browser-targeted, not Node — no __dirname/require shims, no Node built-ins bundled.
  platform: 'browser',
  target: 'es2020',
});
