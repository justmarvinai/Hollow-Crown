import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  // Built assets live in assets/ and are imported by URL, so Vite gives each one a content hash.
  assetsInclude: ['**/*.bin', '**/*.avif'],
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 2000, sourcemap: false },
  server: { host: true },
  // whole fights are played in some of them, and four files run side by side
  test: { testTimeout: 30000 },
});
