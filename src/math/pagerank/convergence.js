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
 * @param {number} options.tolerance - Maximum accepted L1 distance, in (0, 1).
 * @returns {boolean} True when `vectorL1Distance(previous, next) <= tolerance`.
 *
 * @throws {TypeError} If `tolerance` is not a number.
 * @throws {RangeError} If `tolerance` is outside (0, 1).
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
 * The first check of every run happens before any iteration has been performed,
 * so `iterationCount === 0` is valid and must return `false` (for any cap of at
 * least 1) instead of throwing.
 *
 * @param {number} iterationCount - Iterations already completed, starting at 0
 *   for the initial vector.
 * @param {number} maxIterations - Configured cap, a positive integer.
 * @returns {boolean} True when `iterationCount >= maxIterations`.
 *
 * @throws {RangeError} If `iterationCount` is not a non-negative integer, or
 *   `maxIterations` is not a positive integer.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 6.
 */
export function reachedIterationLimit(iterationCount, maxIterations) {
  throw notImplemented('reachedIterationLimit');
}
