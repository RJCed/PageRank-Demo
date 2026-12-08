/**
 * Matrix-vector multiplication.
 *
 * This is the only place where a matrix is multiplied by a vector. The
 * PageRank iteration calls it; it knows nothing about PageRank, damping or
 * teleportation.
 *
 * @module math/operations/matrix-vector-multiplication
 */

import { notImplemented } from '../../utils/not-implemented.js';

/**
 * Multiplies a matrix by a column vector.
 *
 * For an `n x n` matrix and a vector of length `n`, the result `r` has one entry
 * per row: `r[i] = sum over j of matrix[i][j] * vector[j]`.
 *
 * @param {number[][]} matrix - Matrix represented as an array of rows.
 * @param {number[]} vector - Column vector represented as a one-dimensional array.
 * @returns {number[]} Resulting column vector of length `matrix.length`.
 *
 * @throws {TypeError} If `matrix` is not a rectangular array of numbers or
 *   `vector` is not an array of numbers.
 * @throws {Error} With `code === 'ERR_DIMENSION_MISMATCH'` if
 *   `vector.length !== matrix[0].length` or if the matrix is not square.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 2. Use plain nested loops; no library.
 */
export function multiplyMatrixVector(matrix, vector) {
  throw notImplemented('multiplyMatrixVector');
}
