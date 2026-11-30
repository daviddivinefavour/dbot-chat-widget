import { defineConfig } from 'tsup';

export default defineConfig({
  entry: { index: 'src/index.ts', style: 'src/styles.css' },
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  platform: 'browser',
  target: 'es2020',
  // @deckforgeltd/chat-sdk is a real published dependency (see package.json) now
  // that both packages ship through the npm registry — left external so it
  // resolves via npm like any other dependency, not bundled in. (Previously this
  // was bundled via noExternal + dts.resolve while this package only shipped
  // through a `file:` path that couldn't resolve a sibling workspace dependency
  // once copied out of the monorepo — no longer applicable once it's a real
  // published semver dependency.)
  external: ['react', 'react-dom', '@deckforgeltd/chat-sdk'],
  injectStyle: false,
  banner: { js: '"use client";' },
});
