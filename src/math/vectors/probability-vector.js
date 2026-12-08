/**
 * Probability-vector construction and normalisation.
 *
 * Vectors are column vectors stored as one-dimensional arrays; `vector[i]` is
 * the entry for the page at index `i` of the canonical node order.
 *
 * @module math/vectors/probability-vector
 */

import { notImplemented } from '../../utils/not-implemented.js';

/**
 * Creates the uniform probability vector used as the starting point of the
 * iteration and, in this project, as the teleportation vector `v`.
 *
 * Every entry is `1 / size`, so the entries sum to 1.
 *
 * @param {number} size - Number of webpages. Must be a positive integer.
 * @returns {number[]} Column vector of `size` equal entries summing to 1.
 *
 * @throws {RangeError} If `size` is not a positive integer.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 3.
 */
export function createUniformVector(size) {
  throw notImplemented('createUniformVector');
}

/**
 * Rescales a vector so its entries sum to 1.
 *
 * @param {number[]} vector - Non-negative entries with a positive sum.
 * @returns {number[]} New normalised vector; the input is not mutated.
 *
 * @throws {RangeError} If the entries sum to 0 or contain negative values.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 3.
 */
export function normalizeVector(vector) {
  throw notImplemented('normalizeVector');
}

/**
 * Asserts the probability-vector invariant: all entries are non-negative and
 * the entries sum to 1 within tolerance.
 *
 * @param {number[]} vector - Vector to check.
 * @param {number} [epsilon=1e-12] - Allowed absolute error on the sum.
 * @returns {true} True when the invariant holds.
 *
 * @throws {TypeError} If `vector` is not an array of finite numbers.
 * @throws {Error} With `code === 'ERR_INVALID_VECTOR'` when the invariant fails.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 3.
 */
export function assertProbabilityVector(vector, epsilon = 1e-12) {
  throw notImplemented('assertProbabilityVector');
}
