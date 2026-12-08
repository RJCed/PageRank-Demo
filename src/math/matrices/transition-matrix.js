/**
 * Column-stochastic transition matrix construction and its invariant.
 *
 * @module math/matrices/transition-matrix
 */

import { notImplemented } from '../../utils/not-implemented.js';

/**
 * Builds the column-stochastic transition matrix `M` of a web graph.
 *
 * Convention, used everywhere in this project: `M[i][j]` is the probability of
 * moving from webpage `j` to webpage `i`. Outgoing links are therefore columns,
 * not rows. With `outdegree(j)` outgoing links on page `j`:
 *
 *     M[i][j] = 1 / outdegree(j)   if j links to i
 *     M[i][j] = 0                  otherwise
 *
 * Every column sums to 1. Dangling pages (outdegree 0) have an undefined column
 * under this definition, which is why the dangling-page policy must be supplied
 * explicitly.
 *
 * @param {import('../../domain/graph/graph-model.js').WebGraph} graph - Graph to convert.
 * @param {string[]} nodeIds - Canonical node order, identical to the order used
 *   for vectors and rankings.
 * @param {object} options - Required construction options.
 * @param {string} options.danglingPolicy - Strategy id from
 *   `DANGLING_POLICY_OPTIONS` in `src/config/pagerank-config.js`. Must not be
 *   `null`; the policy is an undecided design decision.
 * @returns {number[][]} Square `n x n` matrix whose columns each sum to 1 within
 *   floating-point tolerance.
 *
 * @throws {Error} `ERR_DANGLING_POLICY_UNDECIDED` when no policy is supplied.
 * @throws {RangeError} If a page index falls outside `nodeIds`.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 2, after the dangling-page policy is decided.
 */
export function buildTransitionMatrix(graph, nodeIds, options) {
  throw notImplemented('buildTransitionMatrix');
}

/**
 * Checks the defining invariant of a transition matrix: every column sums to 1
 * and no entry is negative.
 *
 * Intended for tests and for the debugging view, not for the iteration loop.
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
