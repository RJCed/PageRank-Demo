/**
 * PageRank engine: composition of the independent mathematical modules.
 *
 * This is the only module the service layer calls for a full run. It composes:
 * adjacency matrix -> transition matrix -> dangling policy -> uniform vector ->
 * iteration -> convergence -> ranking. It contains no formula of its own: every
 * mathematical rule lives in the module listed above, so each one can be
 * replaced without touching this file's callers.
 *
 * @module math/pagerank/pagerank-engine
 */

import { notImplemented } from '../../utils/not-implemented.js';

/**
 * Complete result of one PageRank run.
 *
 * @typedef {object} PageRankResult
 * @property {string[]} nodeIds - Canonical node order used to interpret `scores`.
 * @property {number[]} scores - Final PageRank vector, one score per node.
 * @property {import('./ranking.js').RankingEntry[]} ranking - Pages ordered by score.
 * @property {number[][]} iterationHistory - Score vector after each iteration,
 *   starting with the initial uniform vector at index 0.
 * @property {number} iterationCount - Number of iterations performed.
 * @property {boolean} converged - Whether the stopping criterion was met.
 * @property {string} convergedBy - `"tolerance"`, `"iterations"`, or
 *   `"max-iterations"` when the hard cap stopped the run.
 * @property {object} options - The resolved options used for the run.
 */

/**
 * Computes PageRank for a graph.
 *
 * Preconditions: the graph is valid (see `validateGraph`), `options` is resolved
 * through `resolvePagerankOptions`, and `options.danglingPolicy` is decided.
 *
 * @param {import('../../domain/graph/graph-model.js').WebGraph} graph - Valid graph.
 * @param {object} [options] - Partial options; defaults come from
 *   `src/config/pagerank-config.js`.
 * @returns {PageRankResult} Final scores, ranking and iteration history.
 *
 * @throws {Error} `ERR_DANGLING_POLICY_UNDECIDED` when no policy is selected.
 * @throws {Error} `ERR_GRAPH_INVALID` when validation fails.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 5-6. Keep this function as orchestration only.
 */
export function computePageRank(graph, options) {
  throw notImplemented('computePageRank');
}
