/**
 * Application-level configuration.
 *
 * Only presentation-independent values live here. Mathematical constants belong
 * to `pagerank-config.js`; colours, spacing and motion belong to the CSS custom
 * properties in `src/styles/variables.css`.
 *
 * @module config/app-config
 */

/**
 * Static application metadata and limits.
 *
 * @type {Readonly<{
 *   name: string,
 *   version: string,
 *   tagline: string,
 *   status: string,
 *   statusMessage: string,
 *   mountId: string,
 *   maxPages: number,
 *   minPages: number,
 *   playbackFrameMs: number,
 *   documentation: Readonly<Record<string, string>>
 * }>}
 */
export const APP_CONFIG = Object.freeze({
  name: 'PageRank Studio',
  version: '1.0.0',
  tagline: 'Explore how links shape webpage importance.',
  status: 'ready',
  statusMessage: '',
  mountId: 'app',
  maxPages: 8,
  minPages: 1,
  playbackFrameMs: 520,
  documentation: Object.freeze({
    architecture: 'docs/architecture.md',
    mathematicalConventions: 'docs/mathematical-conventions.md',
    moduleInterfaces: 'docs/module-interfaces.md',
    roadmap: 'docs/implementation-roadmap.md',
    testing: 'docs/testing-strategy.md',
  }),
});
