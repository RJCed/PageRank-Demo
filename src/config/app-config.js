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
 * Static application metadata and DOM mount points.
 *
 * @type {Readonly<{
 *   name: string,
 *   version: string,
 *   tagline: string,
 *   status: string,
 *   statusMessage: string,
 *   mountId: string,
 *   documentation: Readonly<Record<string, string>>
 * }>}
 */
export const APP_CONFIG = Object.freeze({
  name: 'PageRank Explorer',
  version: '0.1.0',
  tagline: 'Interactive PageRank through linear algebra',
  status: 'boilerplate',
  statusMessage:
    'Boilerplate only — the PageRank engine, graph editor and visualisations are not implemented yet.',
  mountId: 'app',
  documentation: Object.freeze({
    architecture: 'docs/architecture.md',
    mathematicalConventions: 'docs/mathematical-conventions.md',
    moduleInterfaces: 'docs/module-interfaces.md',
    roadmap: 'docs/implementation-roadmap.md',
    testing: 'docs/testing-strategy.md',
  }),
});
