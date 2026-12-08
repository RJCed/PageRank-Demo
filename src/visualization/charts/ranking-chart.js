/**
 * Ranking chart: ordered bars of PageRank scores.
 *
 * @module visualization/charts/ranking-chart
 */

import { notImplemented } from '../../utils/not-implemented.js';

/**
 * Creates a ranking bar chart.
 *
 * @param {HTMLElement} container - Element that receives the chart.
 * @param {object} [options] - Chart options.
 * @returns {{
 *   update: (ranking: import('../../math/pagerank/ranking.js').RankingEntry[]) => void,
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
