/**
 * Adjacency matrix construction.
 *
 * @module math/matrices/adjacency-matrix
 */

import { notImplemented } from '../../utils/not-implemented.js';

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
 * @param {import('../../domain/graph/graph-model.js').WebGraph} graph - Graph to convert.
 * @param {string[]} nodeIds - Canonical node order. Its index positions define
 *   the matrix indices; every id must exist in `graph`.
 * @returns {number[][]} Square `n x n` matrix of `0` and `1`, where
 *   `n === nodeIds.length`.
 *
 * @throws {TypeError} If `nodeIds` is not an array of unique strings.
 * @throws {RangeError} If `nodeIds` does not describe exactly the graph's nodes.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 2. Do not add normalisation here; that is
 * the transition-matrix module's job.
 */
export function buildAdjacencyMatrix(graph, nodeIds) {
  throw notImplemented('buildAdjacencyMatrix');
}
