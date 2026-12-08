/**
 * Shared validation and helpers for matrix construction.
 *
 * The canonical node order is the order of `graph.nodes`. Every matrix builder
 * receives it explicitly, so an accidental reordering cannot silently produce
 * a matrix whose indices no longer match the vectors and rankings.
 *
 * @module math/matrices/node-order
 */

/**
 * Asserts that an explicit node order describes exactly the graph's pages in
 * canonical order.
 *
 * @param {import('../../domain/graph/graph-model.js').WebGraph} graph - Graph
 *   whose nodes define the canonical order.
 * @param {string[]} nodeIds - Candidate node order.
 * @returns {string[]} The validated order.
 *
 * @throws {TypeError} If `graph` lacks nodes/edges arrays, if `nodeIds` is not
 *   an array of non-empty strings, or if the ids are not unique.
 * @throws {RangeError} If `nodeIds` differs from the graph's canonical order,
 *   or if an edge endpoint is not part of the order.
 */
export function assertNodeOrder(graph, nodeIds) {
  if (graph === null || typeof graph !== 'object') {
    throw new TypeError('A graph object is required.');
  }
  if (!Array.isArray(graph.nodes) || !Array.isArray(graph.edges)) {
    throw new TypeError('A graph with nodes and edges arrays is required.');
  }
  if (!Array.isArray(nodeIds)) {
    throw new TypeError('nodeIds must be an array of strings.');
  }
  if (nodeIds.some((id) => typeof id !== 'string' || id.trim() === '')) {
    throw new TypeError('Every node id must be a non-empty string.');
  }
  if (new Set(nodeIds).size !== nodeIds.length) {
    throw new TypeError('nodeIds must not contain duplicates.');
  }
  if (nodeIds.length !== graph.nodes.length) {
    throw new RangeError('nodeIds must contain exactly one entry per graph node.');
  }

  const canonical = graph.nodes.map((node) => node.id);
  for (let index = 0; index < canonical.length; index += 1) {
    if (canonical[index] !== nodeIds[index]) {
      throw new RangeError(
        `nodeIds must follow the canonical graph node order; index ${index} is ` +
          `"${nodeIds[index]}" but the graph has "${canonical[index]}".`,
      );
    }
  }

  const known = new Set(nodeIds);
  for (const edge of graph.edges) {
    if (!known.has(edge.source) || !known.has(edge.target)) {
      const error = new RangeError(
        `The hyperlink ${String(edge.source)} → ${String(edge.target)} references a page ` +
          'outside nodeIds.',
      );
      error.code = 'ERR_UNKNOWN_NODE';
      throw error;
    }
  }

  return nodeIds;
}

/**
 * Creates a square matrix filled with zeros.
 *
 * @param {number} size - Number of rows and columns.
 * @returns {number[][]} `size x size` matrix.
 *
 * @throws {RangeError} If `size` is not a positive integer.
 */
export function createZeroMatrix(size) {
  if (!Number.isInteger(size) || size < 1) {
    throw new RangeError('A matrix needs a positive integer size.');
  }
  return Array.from({ length: size }, () => Array.from({ length: size }, () => 0));
}
