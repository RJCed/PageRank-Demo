import { defineConfig } from 'vitest/config';

/**
 * Vitest runs the tests in a plain Node environment.
 *
 * The mathematical engine is deliberately free of DOM dependencies, so unit
 * tests need no browser emulation. Tests that do need a DOM (graph rendering,
 * animations) will opt in per file with `// @vitest-environment jsdom` once a
 * DOM test environment is added to the project.
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    exclude: ['node_modules/**', 'dist/**'],
  },
});
