/**
 * Convergence chart: score or L1-distance change per iteration.
 *
 * @module visualization/charts/convergence-chart
 */

import { notImplemented } from '../../utils/not-implemented.js';

/**
 * Creates a chart of the iteration history.
 *
 * @param {HTMLElement} container - Element that receives the chart.
 * @param {object} [options] - Chart options.
 * @param {string[]} [options.nodeLabels] - Series labels, one per page.
 * @returns {{
 *   update: (iterationHistory: number[][]) => void,
 *   destroy: () => void
 * }} Chart handle.
 *
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 9. Values come from the engine's
 * `iterationHistory`; do not recompute them here.
 */
export function createConvergenceChart(container, options) {
  throw notImplemented('createConvergenceChart');
}
