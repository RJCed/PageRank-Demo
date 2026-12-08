/**
 * Shared error factory for boilerplate module interfaces.
 *
 * Every function in this repository that represents future work throws the
 * error produced here instead of returning a plausible-looking placeholder
 * value. The application therefore fails loudly and cannot be mistaken for a
 * working PageRank implementation.
 *
 * @module utils/not-implemented
 */

/**
 * Builds a descriptive "not implemented" error for a named function.
 *
 * @param {string} functionName - Name of the interface that is not implemented.
 * @returns {Error} Error whose `code` is `ERR_NOT_IMPLEMENTED`.
 *
 * @example
 * export function multiplyMatrixVector(matrix, vector) {
 *   throw notImplemented('multiplyMatrixVector');
 * }
 */
export function notImplemented(functionName) {
  const error = new Error(
    `Not implemented: ${functionName}(). ` +
      'This is a boilerplate interface; see docs/implementation-roadmap.md for the phase that implements it.',
  );
  error.code = 'ERR_NOT_IMPLEMENTED';
  error.functionName = functionName;
  return error;
}

/**
 * Returns true when an error came from a boilerplate interface.
 *
 * @param {unknown} error - Value caught from a `try`/`catch` block.
 * @returns {boolean} True for errors created by {@link notImplemented}.
 */
export function isNotImplementedError(error) {
  return Boolean(error) && error.code === 'ERR_NOT_IMPLEMENTED';
}
