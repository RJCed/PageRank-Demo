/**
 * PageRank service: the application's entry point to the mathematical engine.
 *
 * The interface and the controller talk to this service, never to
 * `src/math/**` directly. That indirection is what lets a mathematical module
 * be replaced without editing UI code.
 *
 * @module services/pagerank-service
 */

import { notImplemented } from '../utils/not-implemented.js';

/**
 * @typedef {import('../domain/graph/graph-model.js').WebGraph} WebGraph
 * @typedef {import('../math/pagerank/pagerank-engine.js').PageRankResult} PageRankResult
 */

/**
 * Everything the matrix panel needs, produced once by the service.
 *
 * The two transition matrices are deliberately both present: the raw one shows
 * the all-zero dangling column, the patched one shows the repair. Rendering both
 * is what lets the interface explain the policy instead of hiding it. The
 * controller stores this object in `state.matrixView`; the matrix panel reads it
 * and passes individual matrices to the renderer. Neither of those modules
 * imports services or math.
 *
 * @typedef {object} MatrixView
 * @property {string[]} nodeIds - Canonical node order for rows and columns.
 * @property {number[][]} adjacency - `0/1` matrix, `A[i][j] = 1` iff `j` links to `i`.
 * @property {number[][]} transition - Raw matrix; dangling columns are all zeros.
 * @property {number[][]} resolvedTransition - Matrix after the dangling policy,
 *   every column sums to 1.
 * @property {number[]} danglingIndices - Columns repaired in `resolvedTransition`.
 * @property {object} options - Resolved options used for the view.
 */

/**
 * Step-wise driver for the interface's "next iteration" control.
 *
 * Each call to `next()` performs exactly one iteration. The UI can therefore
 * animate one step at a time without duplicating the loop.
 *
 * @typedef {object} IterationRun
 * @property {string[]} nodeIds - Canonical node order of every vector.
 * @property {() => number[]} current - Most recent score vector.
 * @property {() => number[][]} history - All vectors, starting with the initial one.
 * @property {() => boolean} isFinished - True once the stopping criterion is met.
 * @property {() => {vector: number[], iterationCount: number, converged: boolean, convergedBy: string}} next
 *   Performs one iteration and returns the new vector and status.
 * @property {() => void} reset - Returns to the initial uniform vector.
 */

/**
 * Computes PageRank scores for a graph.
 *
 * @param {WebGraph} graph - Valid graph.
 * @param {object} [options] - Partial PageRank options; resolved centrally in
 *   `src/config/pagerank-config.js`.
 * @returns {PageRankResult} Final scores, ranking and iteration history.
 *
 * @throws {Error} `ERR_DANGLING_POLICY_UNDECIDED` while the policy decision is open.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 5-6 by delegating to `computePageRank`.
 */
export function computeScores(graph, options) {
  throw notImplemented('computeScores');
}

/**
 * Creates a step-wise PageRank run for interactive exploration.
 *
 * @param {WebGraph} graph - Valid graph.
 * @param {object} [options] - Partial PageRank options.
 * @returns {IterationRun} Driver exposing one iteration at a time.
 *
 * @throws {Error} `ERR_DANGLING_POLICY_UNDECIDED` while the policy decision is open.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 6.
 */
export function createIterationRun(graph, options) {
  throw notImplemented('createIterationRun');
}

/**
 * Builds the matrices shown by the matrix panel.
 *
 * This is the data path between the mathematical engine and the matrix
 * renderer: the controller calls this function and passes the result to the
 * panel, which passes it to `visualization/matrices/matrix-renderer.js`. Neither
 * the panel nor the renderer may import `src/math/**` or `src/services/**`.
 *
 * @param {WebGraph} graph - Valid graph.
 * @param {object} [options] - Partial PageRank options; the dangling policy
 *   must be decided.
 * @returns {MatrixView} Adjacency, raw transition, resolved transition and the
 *   indices that were repaired.
 *
 * @throws {Error} `ERR_DANGLING_POLICY_UNDECIDED` while the policy decision is open.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 4, after the policy decision. Phase 2 can
 * already produce `adjacency` and `transition`.
 */
export function buildMatrixView(graph, options) {
  throw notImplemented('buildMatrixView');
}
