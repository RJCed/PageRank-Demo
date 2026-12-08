/**
 * Transition matrix construction and its invariant.
 *
 * @module math/matrices/transition-matrix
 */

import { notImplemented } from '../../utils/not-implemented.js';

/**
 * Builds the raw transition matrix `M` of a web graph.
 *
 * Convention, used everywhere in this project: `M[i][j]` is the probability of
 * moving from webpage `j` to webpage `i`. Outgoing links are therefore columns,
 * not rows. With `outdegree(j)` outgoing links on page `j`:
 *
 *     M[i][j] = 1 / outdegree(j)   if j links to i
 *     M[i][j] = 0                  otherwise
 *
 * This function deliberately does NOT handle dangling pages. A page with
 * `outdegree === 0` has no defined distribution, so its column is left as all
 * zeros. The result is therefore only column-stochastic when the graph has no
 * dangling pages. `applyDanglingPolicy` in `math/pagerank/dangling-pages.js` is
 * the single owner of that repair, and `computePageRank` calls it next.
 *
 * Keeping the raw matrix matters for the interface: the matrix panel can show
 * the zero column and explain why the policy exists, instead of hiding it.
 *
 * @param {import('../../domain/graph/graph-model.js').WebGraph} graph - Graph to convert.
 * @param {string[]} nodeIds - Canonical node order, identical to the order used
 *   for vectors and rankings.
 * @returns {number[][]} Square `n x n` matrix. Non-dangling columns sum to 1;
 *   dangling columns are all zeros.
 *
 * @throws {TypeError} If `nodeIds` is not an array of unique strings.
 * @throws {RangeError} If `nodeIds` does not describe exactly the graph's nodes.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 2. Leave dangling columns zero; do not read
 * `danglingPolicy` here.
 */
export function buildTransitionMatrix(graph, nodeIds) {
  throw notImplemented('buildTransitionMatrix');
}

/**
 * Checks the defining invariant of a transition matrix: every column sums to 1
 * and no entry is negative.
 *
 * A raw matrix from {@link buildTransitionMatrix} is not column-stochastic when
 * the graph contains dangling pages. That is expected: call this function after
 * the policy has been applied.
 *
 * @param {number[][]} matrix - Candidate transition matrix.
 * @param {number} [epsilon=1e-12] - Allowed absolute error per column.
 * @returns {boolean} True when the matrix is column-stochastic.
 *
 * @throws {TypeError} If `matrix` contains non-numeric entries.
 * @throws {Error} With `code === 'ERR_DIMENSION_MISMATCH'` if `matrix` is not
 *   square.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 2 and use it in the phase-2 tests.
 */
export function isColumnStochastic(matrix, epsilon = 1e-12) {
  throw notImplemented('isColumnStochastic');
}
