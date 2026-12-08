/**
 * Probability-vector construction and normalisation.
 *
 * Vectors are column vectors stored as one-dimensional arrays; `vector[i]` is
 * the entry for the page at index `i` of the canonical node order.
 *
 * @module math/vectors/probability-vector
 */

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
 */
export function createUniformVector(size) {
  if (!Number.isInteger(size) || size < 1) {
    throw new RangeError('createUniformVector needs a positive integer size.');
  }
  return new Array(size).fill(1 / size);
}

/**
 * Rescales a vector so its entries sum to 1.
 *
 * Normalisation is a measurement tool, not a step of the PageRank iteration:
 * the iteration must conserve probability by construction, so re-normalising
 * every step would hide a bug. The input is never mutated.
 *
 * @param {number[]} vector - Non-negative entries with a positive sum.
 * @returns {number[]} New normalised vector.
 *
 * @throws {TypeError} If `vector` is not a non-empty array of finite numbers.
 * @throws {RangeError} If the entries sum to 0 or contain negative values.
 */
export function normalizeVector(vector) {
  if (!Array.isArray(vector) || vector.length === 0) {
    throw new TypeError('normalizeVector needs a non-empty array.');
  }

  let sum = 0;
  for (const value of vector) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new TypeError('Every vector entry must be a finite number.');
    }
    if (value < 0) {
      throw new RangeError('A probability vector cannot contain negative entries.');
    }
    sum += value;
  }
  if (sum === 0) {
    throw new RangeError('Cannot normalise a vector whose entries sum to 0.');
  }

  return vector.map((value) => value / sum);
}

/**
 * Asserts the probability-vector invariant: all entries are non-negative and
 * the entries sum to 1 within tolerance.
 *
 * @param {number[]} vector - Vector to check.
 * @param {number} [epsilon=1e-12] - Allowed absolute error on the sum.
 * @returns {true} True when the invariant holds.
 *
 * @throws {TypeError} If `vector` is not an array of finite numbers, or if
 *   `epsilon` is not a non-negative finite number.
 * @throws {Error} With `code === 'ERR_INVALID_VECTOR'` when the invariant fails.
 */
export function assertProbabilityVector(vector, epsilon = 1e-12) {
  if (!Array.isArray(vector) || vector.length === 0) {
    throw new TypeError('A probability vector must be a non-empty array.');
  }
  if (typeof epsilon !== 'number' || !Number.isFinite(epsilon) || epsilon < 0) {
    throw new RangeError('epsilon must be a non-negative finite number.');
  }

  let sum = 0;
  for (const [index, value] of vector.entries()) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new TypeError(`Entry ${index} of a probability vector must be a finite number.`);
    }
    if (value < 0) {
      const error = new RangeError(`Entry ${index} of a probability vector is negative.`);
      error.code = 'ERR_INVALID_VECTOR';
      throw error;
    }
    sum += value;
  }

  if (Math.abs(sum - 1) > epsilon) {
    const error = new RangeError(
      `A probability vector must sum to 1 within ${epsilon}; it sums to ${sum}.`,
    );
    error.code = 'ERR_INVALID_VECTOR';
    throw error;
  }

  return true;
}
