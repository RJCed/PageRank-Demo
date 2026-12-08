/**
 * Adjacency matrix construction.
 *
 * @module math/matrices/adjacency-matrix
 */

import { assertNodeOrder, createZeroMatrix } from './node-order.js';

/**
 * Builds the adjacency matrix of a web graph.
 *
 * Convention: the matrix is an array of rows, and entry `A[i][j] === 1` means
 * "there is a hyperlink from the page at index `j` to the page at index `i`".
 * Row index = link target, column index = link source, matching the
 * column-stochastic transition matrix built from it.
 *
 * Example for nodes `[a, b]` with a single link `a -> b`:
 *
 *     A = [[0, 0],   // row 0 (a): nobody links to a
 *          [1, 0]]   // row 1 (b): a links to b
 *
 * The matrix is not normalised: entries are only 0 or 1. The input graph is
 * not mutated.
 *
 * @param {import('../../domain/graph/graph-model.js').WebGraph} graph - Graph to convert.
 * @param {string[]} nodeIds - Canonical node order. Its index positions define
 *   the matrix indices and must match `graph.nodes` exactly.
 * @returns {number[][]} Square `n x n` matrix of `0` and `1`, where
 *   `n === nodeIds.length`.
 *
 * @throws {TypeError} If `nodeIds` is not an array of unique strings.
 * @throws {RangeError} If `nodeIds` does not describe exactly the graph's nodes.
 * @throws {Error} With `code === 'ERR_UNKNOWN_NODE'` if an edge references an
 *   unknown page.
 */
export function buildAdjacencyMatrix(graph, nodeIds) {
  assertNodeOrder(graph, nodeIds);
  const indexById = new Map(nodeIds.map((id, index) => [id, index]));
  const matrix = createZeroMatrix(nodeIds.length);

  for (const edge of graph.edges) {
    const sourceIndex = indexById.get(edge.source);
    const targetIndex = indexById.get(edge.target);
    matrix[targetIndex][sourceIndex] = 1;
  }

  return matrix;
}
