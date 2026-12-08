/**
 * Directed graph renderer (D3).
 *
 * Presentation only: it receives a validated graph and draws it. It must not
 * import from `src/math` and must not compute scores, matrices or rankings.
 *
 * The graph arrives deeply frozen from application state. D3 mutates its
 * simulation data (x, y, vx, vy), so the renderer must copy nodes and edges into
 * simulation-owned objects and must never write layout fields onto the state
 * graph.
 *
 * @module visualization/graph/graph-renderer
 */

import { notImplemented } from '../../utils/not-implemented.js';

/**
 * Handle returned by {@link createGraphRenderer}.
 *
 * @typedef {object} GraphRenderer
 * @property {(graph: import('../../domain/graph/graph-model.js').WebGraph) => void} render
 *   Draws (or redraws) the network.
 * @property {(scores: Map<string, number>) => void} setScores - Updates visual
 *   emphasis from externally computed scores; never computes them.
 * @property {() => void} destroy - Removes the SVG and stops simulations.
 */

/**
 * Creates a D3 force-directed renderer inside a container.
 *
 * @param {HTMLElement} container - Element that receives the SVG canvas.
 * @param {object} [options] - Rendering options.
 * @param {number} [options.width] - Initial width in pixels.
 * @param {number} [options.height] - Initial height in pixels.
 * @returns {GraphRenderer} Renderer handle.
 *
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 8. Use `d3` only in this folder.
 */
export function createGraphRenderer(container, options) {
  throw notImplemented('createGraphRenderer');
}
