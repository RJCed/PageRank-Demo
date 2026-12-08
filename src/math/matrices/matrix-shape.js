/**
 * Shape checks shared by matrix and vector operations.
 *
 * Every check raises a typed error instead of returning a sentinel, so a
 * dimension bug cannot silently produce a plausible-looking vector.
 *
 * @module math/matrices/matrix-shape
 */

/**
 * Asserts that a value is a rectangular array of finite numbers.
 *
 * @param {number[][]} matrix - Candidate matrix.
 * @returns {{ rows: number, columns: number }} Matrix dimensions.
 *
 * @throws {TypeError} If `matrix` is not an array of arrays of finite numbers,
 *   or if its rows have different lengths.
 * @throws {RangeError} If the matrix has no rows or columns.
 */
export function assertNumericMatrix(matrix) {
  if (!Array.isArray(matrix) || matrix.length === 0) {
    throw new TypeError('A matrix must be a non-empty array of rows.');
  }
  if (!Array.isArray(matrix[0]) || matrix[0].length === 0) {
    throw new RangeError('A matrix must have at least one row and one column.');
  }

  const columns = matrix[0].length;
  for (const [rowIndex, row] of matrix.entries()) {
    if (!Array.isArray(row) || row.length !== columns) {
      throw new TypeError(`Matrix row ${rowIndex} is not an array of length ${columns}.`);
    }
    for (const value of row) {
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new TypeError('Every matrix entry must be a finite number.');
      }
    }
  }

  return { rows: matrix.length, columns };
}

/**
 * Asserts that a value is a square matrix of finite numbers.
 *
 * @param {number[][]} matrix - Candidate matrix.
 * @returns {{ rows: number, columns: number }} Matrix dimensions, which are equal.
 *
 * @throws {TypeError} If the entries are not finite numbers.
 * @throws {RangeError} If the matrix is empty or not square.
 * @throws {Error} With `code === 'ERR_DIMENSION_MISMATCH'` when it is not square.
 */
export function assertSquareMatrix(matrix) {
  const dimensions = assertNumericMatrix(matrix);
  if (dimensions.rows !== dimensions.columns) {
    const error = new RangeError(
      `A square matrix is required; received ${dimensions.rows} x ${dimensions.columns}.`,
    );
    error.code = 'ERR_DIMENSION_MISMATCH';
    throw error;
  }
  return dimensions;
}

/**
 * Asserts that a value is a non-empty array of finite numbers.
 *
 * @param {number[]} vector - Candidate vector.
 * @returns {number} Vector length.
 *
 * @throws {TypeError} If `vector` is not an array of finite numbers.
 * @throws {RangeError} If the vector is empty.
 */
export function assertNumericVector(vector) {
  if (!Array.isArray(vector) || vector.length === 0) {
    throw new TypeError('A vector must be a non-empty array of numbers.');
  }
  for (const value of vector) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new TypeError('Every vector entry must be a finite number.');
    }
  }
  return vector.length;
}
