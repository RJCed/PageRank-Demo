/**
 * Convergence checking.
 *
 * Two stopping criteria are supported so the interface can compare them:
 * a fixed iteration limit (`CONVERGENCE_MODE.ITERATIONS`) and an L1 tolerance on
 * consecutive vectors (`CONVERGENCE_MODE.TOLERANCE`). The engine applies the
 * configured criterion and still enforces `maxIterations` as a hard cap.
 *
 * @module math/pagerank/convergence
 */

import { notImplemented } from '../../utils/not-implemented.js';

/**
 * Computes the L1 (Manhattan) distance between two probability vectors.
 *
 * L1 distance is the sum of absolute entry-wise differences; for probability
 * vectors it lies in [0, 2] and is the value reported in the convergence chart.
 *
 * @param {number[]} previous - Vector at iteration `k`.
 * @param {number[]} next - Vector at iteration `k + 1`.
 * @returns {number} Non-negative distance; `0` for identical vectors.
 *
 * @throws {Error} With `code === 'ERR_DIMENSION_MISMATCH'` if lengths differ.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 6.
 */
export function vectorL1Distance(previous, next) {
  throw notImplemented('vectorL1Distance');
}

/**
 * Decides whether two consecutive vectors are close enough to stop.
 *
 * @param {number[]} previous - Vector at iteration `k`.
 * @param {number[]} next - Vector at iteration `k + 1`.
 * @param {object} options - Convergence options.
 * @param {number} options.tolerance - Maximum accepted L1 distance.
 * @returns {boolean} True when `vectorL1Distance(previous, next) <= tolerance`.
 *
 * @throws {RangeError} If `tolerance` is not a positive number.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 6.
 */
export function hasConverged(previous, next, options) {
  throw notImplemented('hasConverged');
}

/**
 * Decides whether the hard iteration cap has been reached.
 *
 * @param {number} iterationCount - Iterations already performed, counting from 1.
 * @param {number} maxIterations - Configured cap.
 * @returns {boolean} True when `iterationCount >= maxIterations`.
 *
 * @throws {RangeError} If either argument is not a positive integer.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 6.
 */
export function reachedIterationLimit(iterationCount, maxIterations) {
  throw notImplemented('reachedIterationLimit');
}
