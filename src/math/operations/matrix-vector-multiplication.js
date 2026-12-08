/**
 * Matrix-vector multiplication.
 *
 * This is the only place where a matrix is multiplied by a vector. The
 * PageRank iteration calls it; it knows nothing about PageRank, damping or
 * teleportation.
 *
 * @module math/operations/matrix-vector-multiplication
 */

import { assertNumericMatrix, assertNumericVector } from '../matrices/matrix-shape.js';

/**
 * Multiplies a square matrix by a column vector.
 *
 * For an `n x n` matrix and a vector of length `n`, the result `r` has one entry
 * per row: `r[i] = sum over j of matrix[i][j] * vector[j]`.
 *
 * The matrix is always the first argument, and the result is a new array. No
 * input is mutated.
 *
 * @param {number[][]} matrix - Matrix represented as an array of rows.
 * @param {number[]} vector - Column vector represented as a one-dimensional array.
 * @returns {number[]} Resulting column vector of length `matrix.length`.
 *
 * @throws {TypeError} If `matrix` is not a rectangular array of numbers or
 *   `vector` is not an array of numbers.
 * @throws {Error} With `code === 'ERR_DIMENSION_MISMATCH'` if the matrix is not
 *   square or `vector.length !== matrix[0].length`.
 */
export function multiplyMatrixVector(matrix, vector) {
  const { rows, columns } = assertNumericMatrix(matrix);
  const vectorLength = assertNumericVector(vector);

  if (rows !== columns) {
    const error = new RangeError(
      `A square matrix is required; received ${rows} x ${columns}.`,
    );
    error.code = 'ERR_DIMENSION_MISMATCH';
    throw error;
  }
  if (vectorLength !== columns) {
    const error = new RangeError(
      `The vector length (${vectorLength}) must equal the matrix size (${columns}).`,
    );
    error.code = 'ERR_DIMENSION_MISMATCH';
    throw error;
  }

  const result = new Array(rows).fill(0);
  for (let row = 0; row < rows; row += 1) {
    let sum = 0;
    const matrixRow = matrix[row];
    for (let column = 0; column < columns; column += 1) {
      sum += matrixRow[column] * vector[column];
    }
    result[row] = sum;
  }

  return result;
}
