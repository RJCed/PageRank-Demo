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

import { multiplyMatrixVector } from '../operations/matrix-vector-multiplication.js';
import { assertProbabilityVector } from '../vectors/probability-vector.js';
import { assertSquareMatrix } from '../matrices/matrix-shape.js';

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
 * @throws {RangeError} If `dampingFactor` is outside [0, 1).
 * @throws {Error} With `code === 'ERR_DIMENSION_MISMATCH'` on incompatible sizes.
 * @throws {Error} With `code === 'ERR_INVALID_VECTOR'` when an input vector is
 *   not a probability vector.
 */
export function pagerankStep(transitionMatrix, probabilityVector, options) {
  const { columns } = assertSquareMatrix(transitionMatrix);
  if (!Array.isArray(probabilityVector)) {
    throw new TypeError('probabilityVector must be an array of numbers.');
  }
  if (probabilityVector.length !== columns) {
    const error = new RangeError(
      `The probability vector length (${probabilityVector.length}) must equal the matrix size (${columns}).`,
    );
    error.code = 'ERR_DIMENSION_MISMATCH';
    throw error;
  }
  assertProbabilityVector(probabilityVector);

  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError('pagerankStep expects an options object.');
  }
  const { dampingFactor, teleportVector } = options;

  if (typeof dampingFactor !== 'number') {
    throw new TypeError('dampingFactor must be a number.');
  }
  if (!(dampingFactor >= 0 && dampingFactor < 1)) {
    throw new RangeError('dampingFactor must be in the interval [0, 1).');
  }
  if (!Array.isArray(teleportVector) || teleportVector.length !== columns) {
    const error = new RangeError(
      `teleportVector must have ${columns} entries; received ${String(teleportVector?.length)}.`,
    );
    error.code = 'ERR_DIMENSION_MISMATCH';
    throw error;
  }
  assertProbabilityVector(teleportVector);

  const linkProbability = multiplyMatrixVector(transitionMatrix, probabilityVector);
  const teleportProbability = 1 - dampingFactor;

  return linkProbability.map(
    (value, index) => dampingFactor * value + teleportProbability * teleportVector[index],
  );
}
