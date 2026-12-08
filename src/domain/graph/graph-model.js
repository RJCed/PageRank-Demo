/**
 * Graph data model for the network of webpages and hyperlinks.
 *
 * Data-only module: it describes the shape of a web graph and the structural
 * accessors every other layer relies on. It contains no matrix or PageRank
 * logic and must not import from `src/math`, `src/ui` or `src/visualization`.
 *
 * @module domain/graph/graph-model
 */

import { notImplemented } from '../../utils/not-implemented.js';

/**
 * A single webpage in the network.
 *
 * @typedef {object} GraphNode
 * @property {string} id - Unique, stable, URL-safe identifier (for example `"page-a"`).
 *   The id is the join key between the graph, matrices, vectors and rankings.
 * @property {string} label - Human-readable name shown in the interface.
 * @property {string} [url] - Optional display URL. Never used mathematically.
 */

/**
 * A directed hyperlink from one webpage to another.
 *
 * @typedef {object} GraphEdge
 * @property {string} source - `id` of the page that contains the link.
 * @property {string} target - `id` of the page the link points to.
 */

/**
 * A directed network of webpages and hyperlinks.
 *
 * `nodes` defines the canonical index order used by every matrix, vector and
 * ranking in the application. Never sort, filter or reorder `nodes` implicitly.
 *
 * @typedef {object} WebGraph
 * @property {GraphNode[]} nodes - Pages in canonical index order. Structurally
 *   any number from 1 upwards; the assignment's 6-8 page scope is checked
 *   separately by `validateProjectScope`.
 * @property {GraphEdge[]} edges - Directed hyperlinks. Self-links are allowed;
 *   duplicate edges with the same source and target are not.
 */

/**
 * Creates a validated web graph.
 *
 * @param {GraphNode[]} nodes - Pages in canonical index order.
 * @param {GraphEdge[]} edges - Directed hyperlinks referencing those pages.
 * @returns {WebGraph} A new graph object in canonical order.
 *
 * @throws {TypeError} If `nodes` or `edges` are not arrays.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 1. Delegate the structural rules to
 * `validateGraph`; do not enforce the 6-8 page project scope here, because
 * documentation and unit tests use smaller graphs.
 */
export function createGraph(nodes, edges) {
  throw notImplemented('createGraph');
}

/**
 * Returns the canonical node id order of a graph.
 *
 * Every matrix builder, vector builder and ranking function takes this array so
 * that the index order is always explicit instead of implied.
 *
 * @param {WebGraph} graph - Graph to read.
 * @returns {string[]} Node ids in the order of `graph.nodes`.
 *
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Return `graph.nodes.map((node) => node.id)` in roadmap phase 1.
 */
export function getNodeIds(graph) {
  throw notImplemented('getNodeIds');
}

/**
 * Returns the outgoing hyperlinks of one page, i.e. the links whose `source`
 * equals `nodeId`.
 *
 * An empty result is meaningful: the page is a dangling page. Whether that is
 * allowed, and how it is handled, is decided in `math/pagerank/dangling-pages.js`.
 *
 * @param {WebGraph} graph - Graph to inspect.
 * @param {string} nodeId - Id of the page that contains the links.
 * @returns {GraphEdge[]} Outgoing edges, in the order they appear in `graph.edges`.
 *
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 1.
 */
export function getOutgoingEdges(graph, nodeId) {
  throw notImplemented('getOutgoingEdges');
}

/**
 * Creates a structurally independent copy of a graph.
 *
 * Experiments modify a baseline network, so each experiment must own its copy;
 * otherwise a hyperlink edit would silently change the baseline results.
 *
 * @param {WebGraph} graph - Graph to copy.
 * @returns {WebGraph} Deep copy of nodes and edges, same order.
 *
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 1.
 */
export function cloneGraph(graph) {
  throw notImplemented('cloneGraph');
}
