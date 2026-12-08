/**
 * Ranking generation and ranking comparison.
 *
 * @module math/pagerank/ranking
 */

import { notImplemented } from '../../utils/not-implemented.js';

/**
 * One page's position in a ranking.
 *
 * @typedef {object} RankingEntry
 * @property {string} nodeId - Page identifier.
 * @property {number} index - Position in the canonical node order.
 * @property {number} score - PageRank score used for the ordering.
 * @property {number} rank - 1-based position, highest score first.
 */

/**
 * One page's change of position between two rankings.
 *
 * @typedef {object} RankChange
 * @property {string} nodeId - Page identifier.
 * @property {number} previousRank - Rank in the earlier ranking.
 * @property {number} currentRank - Rank in the later ranking.
 * @property {number} rankDelta - `previousRank - currentRank`; positive means the
 *   page moved up (a smaller rank number is better).
 * @property {number} scoreDelta - `currentScore - previousScore`.
 */

/**
 * Orders pages by PageRank score.
 *
 * Ties are broken deterministically by node id (ascending) so repeated runs and
 * screenshots are reproducible. Ranking is presentation-independent: the
 * renderer decides how to display it.
 *
 * @param {string[]} nodeIds - Canonical node order matching `scores`.
 * @param {number[]} scores - PageRank vector.
 * @returns {RankingEntry[]} One entry per node, highest score first, ranks 1..n.
 *
 * @throws {Error} With `code === 'ERR_DIMENSION_MISMATCH'` when lengths differ.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 6.
 */
export function createRanking(nodeIds, scores) {
  throw notImplemented('createRanking');
}

/**
 * Compares two rankings of the same pages.
 *
 * This is the mathematical half of experiment comparison: it reports score and
 * rank movement. Grouping experiments and formatting the comparison belongs to
 * `src/services/experiment-service.js` and the UI.
 *
 * @param {RankingEntry[]} before - Ranking of the baseline experiment.
 * @param {RankingEntry[]} after - Ranking of the modified experiment.
 * @returns {RankChange[]} Changes in the order of `after`.
 *
 * @throws {Error} `ERR_NODE_SET_MISMATCH` when the rankings cover different pages.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 7.
 */
export function compareRankings(before, after) {
  throw notImplemented('compareRankings');
}
