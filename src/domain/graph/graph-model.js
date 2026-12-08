/**
 * Graph data model for the network of webpages and hyperlinks.
 *
 * Data-only module: it describes the shape of a web graph and the structural
 * accessors every other layer relies on. It contains no matrix or PageRank
 * logic and must not import from `src/math`, `src/ui` or `src/visualization`.
 *
 * @module domain/graph/graph-model
 */

import { assertValidGraph } from './graph-validation.js';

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
 * Copies one node, keeping only the fields of the documented data model.
 *
 * @param {GraphNode} node - Node to copy.
 * @returns {GraphNode} Plain copy.
 */
function copyNode(node) {
  const copy = { id: node.id, label: node.label };
  if (typeof node.url === 'string') {
    copy.url = node.url;
  }
  return copy;
}

/**
 * Copies one edge.
 *
 * @param {GraphEdge} edge - Edge to copy.
 * @returns {GraphEdge} Plain copy.
 */
function copyEdge(edge) {
  return { source: edge.source, target: edge.target };
}

/**
 * Creates a validated web graph.
 *
 * The returned graph owns its nodes and edges: mutating the input arrays later
 * does not change the result. Callers that keep the graph in application state
 * get a second, deep-frozen copy from the state store.
 *
 * @param {GraphNode[]} nodes - Pages in canonical index order.
 * @param {GraphEdge[]} edges - Directed hyperlinks referencing those pages.
 * @returns {WebGraph} A new graph object in canonical order.
 *
 * @throws {TypeError} If `nodes` or `edges` are not arrays.
 * @throws {Error} With `code === 'ERR_GRAPH_INVALID'` and an `issues` array when
 *   a structural rule is violated.
 */
export function createGraph(nodes, edges) {
  if (!Array.isArray(nodes) || !Array.isArray(edges)) {
    throw new TypeError('createGraph expects a nodes array and an edges array.');
  }

  const graph = {
    nodes: nodes.map(copyNode),
    edges: edges.map(copyEdge),
  };
  assertValidGraph(graph);
  return graph;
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
 * @throws {TypeError} If `graph` does not have a nodes array.
 */
export function getNodeIds(graph) {
  if (graph === null || typeof graph !== 'object' || !Array.isArray(graph.nodes)) {
    throw new TypeError('getNodeIds expects a graph with a nodes array.');
  }
  return graph.nodes.map((node) => node.id);
}

/**
 * Returns the outgoing hyperlinks of one page, i.e. the links whose `source`
 * equals `nodeId`.
 *
 * An empty result is meaningful: the page is a dangling page.
 *
 * @param {WebGraph} graph - Graph to inspect.
 * @param {string} nodeId - Id of the page that contains the links.
 * @returns {GraphEdge[]} Outgoing edges, in the order they appear in `graph.edges`.
 *
 * @throws {TypeError} If `graph` does not have an edges array or `nodeId` is not
 *   a string.
 */
export function getOutgoingEdges(graph, nodeId) {
  if (graph === null || typeof graph !== 'object' || !Array.isArray(graph.edges)) {
    throw new TypeError('getOutgoingEdges expects a graph with an edges array.');
  }
  if (typeof nodeId !== 'string') {
    throw new TypeError('getOutgoingEdges expects a node id string.');
  }
  return graph.edges.filter((edge) => edge.source === nodeId);
}

/**
 * Returns the incoming hyperlinks of one page, i.e. the links whose `target`
 * equals `nodeId`.
 *
 * @param {WebGraph} graph - Graph to inspect.
 * @param {string} nodeId - Id of the page that receives the links.
 * @returns {GraphEdge[]} Incoming edges, in the order they appear in `graph.edges`.
 *
 * @throws {TypeError} If `graph` does not have an edges array or `nodeId` is not
 *   a string.
 */
export function getIncomingEdges(graph, nodeId) {
  if (graph === null || typeof graph !== 'object' || !Array.isArray(graph.edges)) {
    throw new TypeError('getIncomingEdges expects a graph with an edges array.');
  }
  if (typeof nodeId !== 'string') {
    throw new TypeError('getIncomingEdges expects a node id string.');
  }
  return graph.edges.filter((edge) => edge.target === nodeId);
}

/**
 * Finds a page by id.
 *
 * @param {WebGraph} graph - Graph to search.
 * @param {string} nodeId - Id to find.
 * @returns {GraphNode|null} The page, or `null` when it does not exist.
 *
 * @throws {TypeError} If `graph` does not have a nodes array.
 */
export function findNode(graph, nodeId) {
  if (graph === null || typeof graph !== 'object' || !Array.isArray(graph.nodes)) {
    throw new TypeError('findNode expects a graph with a nodes array.');
  }
  return graph.nodes.find((node) => node.id === nodeId) ?? null;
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
 * @throws {Error} With `code === 'ERR_GRAPH_INVALID'` when the input is invalid.
 */
export function cloneGraph(graph) {
  if (graph === null || typeof graph !== 'object') {
    throw new TypeError('cloneGraph expects a graph object.');
  }
  return createGraph(graph.nodes ?? [], graph.edges ?? []);
}
