/**
 * One damped PageRank iteration.
 *
 * Formula (column-vector convention):
 *
 *     r_(k+1) = d * M * r_k + (1 - d) * v
 *
 * where `r_k` is the PageRank column vector at iteration `k`, `M` is the
 * column-stochastic transition matrix, `d` is the damping factor and `v` is the
 * teleportation probability vector.
 *
 * @module math/pagerank/iteration
 */

import { notImplemented } from '../../utils/not-implemented.js';

/**
 * Performs one damped PageRank step.
 *
 * This module owns the formula and nothing else: it does not decide when to
 * stop, does not record history and does not build the matrix.
 *
 * @param {number[][]} transitionMatrix - Column-stochastic `n x n` matrix.
 * @param {number[]} probabilityVector - Current PageRank vector `r_k`, length `n`.
 * @param {object} options - Step options.
 * @param {number} options.dampingFactor - `d`, in the interval [0, 1).
 * @param {number[]} options.teleportVector - `v`, length `n`, entries sum to 1.
 * @returns {number[]} New PageRank vector `r_(k+1)`, length `n`, entries sum to 1
 *   within floating-point tolerance.
 *
 * @throws {TypeError} If any argument has the wrong shape.
 * @throws {Error} With `code === 'ERR_DIMENSION_MISMATCH'` on incompatible sizes.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 5 using `multiplyMatrixVector` and plain loops.
 */
export function pagerankStep(transitionMatrix, probabilityVector, options) {
  throw notImplemented('pagerankStep');
}
