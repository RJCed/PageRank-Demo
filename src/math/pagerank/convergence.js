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
 * @throws {TypeError} If an argument is not an array of finite numbers.
 * @throws {Error} With `code === 'ERR_DIMENSION_MISMATCH'` if lengths differ.
 */
export function vectorL1Distance(previous, next) {
  if (!Array.isArray(previous) || !Array.isArray(next)) {
    throw new TypeError('vectorL1Distance expects two arrays.');
  }
  if (previous.length !== next.length) {
    const error = new RangeError(
      `Vector lengths differ: ${previous.length} and ${next.length}.`,
    );
    error.code = 'ERR_DIMENSION_MISMATCH';
    throw error;
  }

  let distance = 0;
  for (let index = 0; index < previous.length; index += 1) {
    const left = previous[index];
    const right = next[index];
    if (
      typeof left !== 'number' ||
      typeof right !== 'number' ||
      !Number.isFinite(left) ||
      !Number.isFinite(right)
    ) {
      throw new TypeError(`Vector entry ${index} must be a finite number.`);
    }
    distance += Math.abs(right - left);
  }

  return distance;
}

/**
 * Decides whether two consecutive vectors are close enough to stop.
 *
 * The comparison is inclusive: a distance exactly equal to the tolerance counts
 * as converged.
 *
 * @param {number[]} previous - Vector at iteration `k`.
 * @param {number[]} next - Vector at iteration `k + 1`.
 * @param {object} options - Convergence options.
 * @param {number} options.tolerance - Maximum accepted L1 distance, in (0, 1).
 * @returns {boolean} True when `vectorL1Distance(previous, next) <= tolerance`.
 *
 * @throws {TypeError} If `tolerance` is not a number or the vectors are invalid.
 * @throws {RangeError} If `tolerance` is outside (0, 1).
 * @throws {Error} With `code === 'ERR_DIMENSION_MISMATCH'` if lengths differ.
 */
export function hasConverged(previous, next, options) {
  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError('hasConverged expects an options object.');
  }
  const { tolerance } = options;
  if (typeof tolerance !== 'number') {
    throw new TypeError('tolerance must be a number.');
  }
  if (!(tolerance > 0 && tolerance < 1)) {
    throw new RangeError('tolerance must be in the interval (0, 1).');
  }

  return vectorL1Distance(previous, next) <= tolerance;
}

/**
 * Decides whether the hard iteration cap has been reached.
 *
 * The first check of every run happens before any iteration has been performed,
 * so `iterationCount === 0` is valid and returns `false` for any cap of at
 * least 1.
 *
 * @param {number} iterationCount - Iterations already completed, starting at 0
 *   for the initial vector.
 * @param {number} maxIterations - Configured cap, a positive integer.
 * @returns {boolean} True when `iterationCount >= maxIterations`.
 *
 * @throws {RangeError} If `iterationCount` is not a non-negative integer, or
 *   `maxIterations` is not a positive integer.
 */
export function reachedIterationLimit(iterationCount, maxIterations) {
  if (!Number.isInteger(iterationCount) || iterationCount < 0) {
    throw new RangeError('iterationCount must be a non-negative integer.');
  }
  if (!Number.isInteger(maxIterations) || maxIterations < 1) {
    throw new RangeError('maxIterations must be a positive integer.');
  }
  return iterationCount >= maxIterations;
}
