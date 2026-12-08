/**
 * Transition matrix construction and its invariant.
 *
 * @module math/matrices/transition-matrix
 */

import { assertNodeOrder, createZeroMatrix } from './node-order.js';
import { assertSquareMatrix } from './matrix-shape.js';

/**
 * Builds the raw transition matrix `M` of a web graph.
 *
 * Convention, used everywhere in this project: `M[i][j]` is the probability of
 * moving from webpage `j` to webpage `i`. Outgoing links are therefore columns,
 * not rows. With `outdegree(j)` outgoing links on page `j`:
 *
 *     M[i][j] = 1 / outdegree(j)   if j links to i
 *     M[i][j] = 0                  otherwise
 *
 * This function deliberately does NOT handle dangling pages. A page with
 * `outdegree === 0` has no defined distribution, so its column is left as all
 * zeros. The result is therefore only column-stochastic when the graph has no
 * dangling pages. `applyDanglingPolicy` in `math/pagerank/dangling-pages.js` is
 * the single owner of that repair.
 *
 * Keeping the raw matrix matters for the interface: the matrix view can show
 * the zero column and explain why the policy exists, instead of hiding it.
 *
 * @param {import('../../domain/graph/graph-model.js').WebGraph} graph - Graph to convert.
 * @param {string[]} nodeIds - Canonical node order, identical to the order used
 *   for vectors and rankings.
 * @returns {number[][]} Square `n x n` matrix. Non-dangling columns sum to 1;
 *   dangling columns are all zeros.
 *
 * @throws {TypeError} If `nodeIds` is not an array of unique strings.
 * @throws {RangeError} If `nodeIds` does not describe exactly the graph's nodes.
 * @throws {Error} With `code === 'ERR_UNKNOWN_NODE'` if an edge references an
 *   unknown page.
 */
export function buildTransitionMatrix(graph, nodeIds) {
  assertNodeOrder(graph, nodeIds);
  const indexById = new Map(nodeIds.map((id, index) => [id, index]));
  const matrix = createZeroMatrix(nodeIds.length);
  const outdegree = new Array(nodeIds.length).fill(0);

  for (const edge of graph.edges) {
    const sourceIndex = indexById.get(edge.source);
    outdegree[sourceIndex] += 1;
  }

  for (const edge of graph.edges) {
    const sourceIndex = indexById.get(edge.source);
    const targetIndex = indexById.get(edge.target);
    matrix[targetIndex][sourceIndex] = 1 / outdegree[sourceIndex];
  }

  return matrix;
}

/**
 * Checks the defining invariant of a transition matrix: every column sums to 1
 * and no entry is negative.
 *
 * A raw matrix from {@link buildTransitionMatrix} is not column-stochastic when
 * the graph contains dangling pages. That is expected: call this function after
 * the policy has been applied.
 *
 * @param {number[][]} matrix - Candidate transition matrix.
 * @param {number} [epsilon=1e-12] - Allowed absolute error per column.
 * @returns {boolean} True when the matrix is column-stochastic.
 *
 * @throws {TypeError} If `matrix` contains non-numeric entries or is not a
 *   rectangular array.
 * @throws {Error} With `code === 'ERR_DIMENSION_MISMATCH'` if `matrix` is not
 *   square.
 */
export function isColumnStochastic(matrix, epsilon = 1e-12) {
  if (typeof epsilon !== 'number' || !Number.isFinite(epsilon) || epsilon < 0) {
    throw new RangeError('epsilon must be a non-negative finite number.');
  }
  const { rows, columns } = assertSquareMatrix(matrix);

  for (let column = 0; column < columns; column += 1) {
    let sum = 0;
    for (let row = 0; row < rows; row += 1) {
      const value = matrix[row][column];
      if (value < 0) {
        return false;
      }
      sum += value;
    }
    if (Math.abs(sum - 1) > epsilon) {
      return false;
    }
  }

  return true;
}

/**
 * Computes the sum of every column of a matrix.
 *
 * The interface displays these sums so the column-stochastic invariant can be
 * checked by eye. This is a measurement, not a repair: it never changes the
 * matrix.
 *
 * @param {number[][]} matrix - Matrix to measure.
 * @returns {number[]} One sum per column.
 *
 * @throws {TypeError} If `matrix` is not a rectangular array of finite numbers.
 */
export function columnSums(matrix) {
  const { rows, columns } = assertSquareMatrix(matrix);
  const sums = new Array(columns).fill(0);
  for (let column = 0; column < columns; column += 1) {
    for (let row = 0; row < rows; row += 1) {
      sums[column] += matrix[row][column];
    }
  }
  return sums;
}
