/**
 * Ranking chart: ordered bars of PageRank scores.
 *
 * @module visualization/charts/ranking-chart
 */

import { notImplemented } from '../../utils/not-implemented.js';

/**
 * One ranking row consumed by the chart.
 *
 * Structurally mirrors `RankingEntry` from `math/pagerank/ranking.js`.
 * Redeclared here because the visualization layer must not import math, not even
 * through a JSDoc type reference.
 *
 * @typedef {object} RankingRow
 * @property {string} nodeId
 * @property {number} index
 * @property {number} score
 * @property {number} rank
 */

/**
 * Creates a ranking bar chart.
 *
 * @param {HTMLElement} container - Element that receives the chart.
 * @param {object} [options] - Chart options.
 * @returns {{
 *   update: (ranking: RankingRow[]) => void,
 *   destroy: () => void
 * }} Chart handle.
 *
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 9. The chart displays a ranking; it never
 * creates one.
 */
export function createRankingChart(container, options) {
  throw notImplemented('createRankingChart');
}
