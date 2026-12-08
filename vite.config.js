import { defineConfig } from 'vite';

/**
 * Vite configuration for local development and the static production build.
 *
 * `base: './'` keeps the build portable: the generated `dist/` folder can be
 * served from a domain root or from any sub-path without editing this file.
 */
export default defineConfig({
  base: './',
  server: {
    port: 5173,
    open: false,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: true,
  },
});
