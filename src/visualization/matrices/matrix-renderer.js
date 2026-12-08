/**
 * Matrix renderer.
 *
 * Turns a numeric matrix into an accessible table. The controller obtains the
 * matrix through `services/pagerank-service.js` and passes it down through the
 * matrix panel; this module never imports the service or the math layer.
 *
 * @module visualization/matrices/matrix-renderer
 */

import { notImplemented } from '../../utils/not-implemented.js';

/**
 * Creates a table for a matrix, read-only.
 *
 * @param {HTMLElement} container - Element that receives the table.
 * @param {object} [options] - Rendering options.
 * @param {string[]} [options.rowLabels] - Labels for rows (target pages).
 * @param {string[]} [options.columnLabels] - Labels for columns (source pages).
 * @param {number} [options.precision] - Decimal places for display.
 * @returns {{
 *   update: (matrix: number[][]) => void,
 *   destroy: () => void
 * }} Renderer handle.
 *
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 9.
 */
export function createMatrixRenderer(container, options) {
  throw notImplemented('createMatrixRenderer');
}
