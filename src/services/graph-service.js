/**
 * Graph service: the application's entry point to the graph domain.
 *
 * Services translate between the interface's data (plain objects from
 * `src/data/`) and the validated domain models. Every operation is immutable:
 * the input graph is copied, never edited. They never touch the DOM.
 *
 * @module services/graph-service
 */

import { APP_CONFIG } from '../config/app-config.js';
import { cloneGraph, createGraph, getNodeIds } from '../domain/graph/graph-model.js';
import { assertValidGraph } from '../domain/graph/graph-validation.js';

/**
 * @typedef {import('../domain/graph/graph-model.js').WebGraph} WebGraph
 * @typedef {import('../domain/graph/graph-model.js').GraphEdge} GraphEdge
 * @typedef {import('../domain/graph/graph-model.js').GraphNode} GraphNode
 */

/**
 * Creates an error with a stable machine-readable code.
 *
 * @param {string} code - Error code consumed by the controller.
 * @param {string} message - Human-readable explanation.
 * @returns {Error} Error with `code`.
 */
function serviceError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

/**
 * Asserts that an edge is a pair of strings.
 *
 * @param {GraphEdge} edge - Candidate hyperlink.
 * @returns {void}
 * @throws {TypeError} If the edge is malformed.
 */
function assertEdgeShape(edge) {
  if (edge === null || typeof edge !== 'object' || Array.isArray(edge)) {
    throw new TypeError('A hyperlink must be an object with source and target.');
  }
  if (typeof edge.source !== 'string' || typeof edge.target !== 'string') {
    throw new TypeError('A hyperlink needs a string source and a string target.');
  }
}

/**
 * Creates a structurally validated graph from a plain data specification.
 *
 * Intended for loading a JSON experiment file from `src/data/experiments/`
 * without spreading validation logic into the UI.
 *
 * @param {object} spec - Raw data.
 * @param {Array<{id: string, label: string, url?: string}>} spec.nodes - Pages.
 * @param {Array<{source: string, target: string}>} spec.edges - Hyperlinks.
 * @returns {WebGraph} Validated, structurally independent graph.
 *
 * @throws {TypeError} If the spec is not an object with two arrays.
 * @throws {Error} `ERR_GRAPH_INVALID` with a list of issues when validation fails.
 */
export function createGraphFromSpec(spec) {
  if (spec === null || typeof spec !== 'object' || Array.isArray(spec)) {
    throw new TypeError('createGraphFromSpec expects a graph specification object.');
  }
  return createGraph(spec.nodes ?? [], spec.edges ?? []);
}

/**
 * Returns a copy of the graph with one hyperlink added.
 *
 * The input graph is not mutated: experiments hold independent copies so the
 * baseline cannot be changed by editing a modification. Self-links are valid at
 * this layer; the editor refuses them as a user-interface rule.
 *
 * @param {WebGraph} graph - Graph to copy and extend.
 * @param {GraphEdge} edge - Hyperlink to add.
 * @returns {WebGraph} New graph containing the hyperlink.
 *
 * @throws {Error} `ERR_DUPLICATE_EDGE` when the hyperlink already exists.
 * @throws {Error} `ERR_UNKNOWN_NODE` when `source` or `target` is not in the graph.
 */
export function addHyperlink(graph, edge) {
  assertEdgeShape(edge);
  const ids = new Set(getNodeIds(graph));
  if (!ids.has(edge.source) || !ids.has(edge.target)) {
    throw serviceError(
      'ERR_UNKNOWN_NODE',
      `Cannot link ${edge.source} → ${edge.target}: one of the pages does not exist.`,
    );
  }
  if (graph.edges.some((item) => item.source === edge.source && item.target === edge.target)) {
    throw serviceError(
      'ERR_DUPLICATE_EDGE',
      `The hyperlink ${edge.source} → ${edge.target} already exists.`,
    );
  }

  const copy = cloneGraph(graph);
  copy.edges.push({ source: edge.source, target: edge.target });
  assertValidGraph(copy);
  return copy;
}

/**
 * Returns a copy of the graph with one hyperlink removed.
 *
 * @param {WebGraph} graph - Graph to copy and reduce.
 * @param {GraphEdge} edge - Hyperlink to remove.
 * @returns {WebGraph} New graph without the hyperlink.
 *
 * @throws {Error} `ERR_EDGE_NOT_FOUND` when the hyperlink does not exist.
 */
export function removeHyperlink(graph, edge) {
  assertEdgeShape(edge);
  const exists = graph.edges.some(
    (item) => item.source === edge.source && item.target === edge.target,
  );
  if (!exists) {
    throw serviceError(
      'ERR_EDGE_NOT_FOUND',
      `The hyperlink ${edge.source} → ${edge.target} does not exist.`,
    );
  }

  const copy = cloneGraph(graph);
  copy.edges = copy.edges.filter(
    (item) => !(item.source === edge.source && item.target === edge.target),
  );
  return copy;
}

/**
 * Applies a set of hyperlink additions and removals in one copy operation.
 *
 * This is the operation behind "modification 1" and "modification 2" in the
 * experiment comparison. Removals are applied before additions, so a
 * modification may replace an edge atomically.
 *
 * @param {WebGraph} graph - Baseline graph to copy.
 * @param {object} modification - Hyperlink changes.
 * @param {GraphEdge[]} [modification.add] - Hyperlinks to add.
 * @param {GraphEdge[]} [modification.remove] - Hyperlinks to remove.
 * @returns {WebGraph} New graph with the modification applied.
 *
 * @throws {TypeError} If the modification block is malformed.
 * @throws {Error} `ERR_EDGE_NOT_FOUND` / `ERR_DUPLICATE_EDGE` / `ERR_UNKNOWN_NODE`.
 */
export function applyNetworkModification(graph, modification) {
  if (modification === null || typeof modification !== 'object' || Array.isArray(modification)) {
    throw new TypeError('A network modification must be an object.');
  }
  const additions = modification.add ?? [];
  const removals = modification.remove ?? [];
  if (!Array.isArray(additions) || !Array.isArray(removals)) {
    throw new TypeError('modification.add and modification.remove must be arrays.');
  }

  let next = cloneGraph(graph);
  for (const edge of removals) {
    next = removeHyperlink(next, edge);
  }
  for (const edge of additions) {
    next = addHyperlink(next, edge);
  }
  return next;
}

/**
 * Appends a page to a graph.
 *
 * The eight-page project limit is enforced here so no UI path can bypass it.
 * The node is appended, which makes it the last index in every derived matrix
 * and vector; existing indices do not change.
 *
 * @param {WebGraph} graph - Graph to copy and extend.
 * @param {GraphNode} node - Page to add.
 * @returns {WebGraph} New graph with the page appended.
 *
 * @throws {Error} `ERR_NODE_LIMIT` when the graph already has the maximum.
 * @throws {Error} `ERR_DUPLICATE_NODE_ID` when the id is already used.
 * @throws {Error} `ERR_INVALID_LABEL` when the label is empty.
 */
export function addNode(graph, node) {
  if (node === null || typeof node !== 'object' || Array.isArray(node)) {
    throw new TypeError('addNode expects a page object.');
  }
  if (graph.nodes.length >= APP_CONFIG.maxPages) {
    throw serviceError(
      'ERR_NODE_LIMIT',
      `This project supports a maximum of ${APP_CONFIG.maxPages} pages.`,
    );
  }
  if (typeof node.id !== 'string' || node.id.trim() === '') {
    throw serviceError('ERR_INVALID_NODE_ID', 'A page needs a non-empty id.');
  }
  if (graph.nodes.some((item) => item.id === node.id)) {
    throw serviceError('ERR_DUPLICATE_NODE_ID', `The page id "${node.id}" is already used.`);
  }
  if (typeof node.label !== 'string' || node.label.trim() === '') {
    throw serviceError('ERR_INVALID_LABEL', 'A page needs a non-empty label.');
  }

  const copy = cloneGraph(graph);
  const created = { id: node.id, label: node.label.trim() };
  if (typeof node.url === 'string') {
    created.url = node.url;
  }
  copy.nodes.push(created);
  assertValidGraph(copy);
  return copy;
}

/**
 * Renames a page without changing its id or its position in the node order.
 *
 * Labels never influence the mathematics, so renaming does not invalidate
 * computed scores.
 *
 * @param {WebGraph} graph - Graph to copy and edit.
 * @param {string} nodeId - Page to rename.
 * @param {string} label - New non-empty label.
 * @returns {WebGraph} New graph with the label replaced.
 *
 * @throws {Error} `ERR_UNKNOWN_NODE` when the page does not exist.
 * @throws {Error} `ERR_INVALID_LABEL` when the label is empty.
 */
export function renameNode(graph, nodeId, label) {
  if (typeof label !== 'string' || label.trim() === '') {
    throw serviceError('ERR_INVALID_LABEL', 'A page needs a non-empty label.');
  }
  if (!graph.nodes.some((node) => node.id === nodeId)) {
    throw serviceError('ERR_UNKNOWN_NODE', `The page "${nodeId}" does not exist.`);
  }

  const copy = cloneGraph(graph);
  copy.nodes = copy.nodes.map((node) =>
    node.id === nodeId ? { ...node, label: label.trim() } : node,
  );
  return copy;
}

/**
 * Removes a page and every hyperlink that touches it.
 *
 * The remaining pages keep their relative order, so their indices are stable.
 *
 * @param {WebGraph} graph - Graph to copy and reduce.
 * @param {string} nodeId - Page to remove.
 * @returns {WebGraph} New graph without the page or its incident links.
 *
 * @throws {Error} `ERR_UNKNOWN_NODE` when the page does not exist.
 * @throws {Error} `ERR_LAST_NODE` when removing it would leave no pages.
 */
export function removeNode(graph, nodeId) {
  if (!graph.nodes.some((node) => node.id === nodeId)) {
    throw serviceError('ERR_UNKNOWN_NODE', `The page "${nodeId}" does not exist.`);
  }
  if (graph.nodes.length <= 1) {
    throw serviceError('ERR_LAST_NODE', 'A network needs at least one page.');
  }

  const copy = cloneGraph(graph);
  copy.nodes = copy.nodes.filter((node) => node.id !== nodeId);
  copy.edges = copy.edges.filter(
    (edge) => edge.source !== nodeId && edge.target !== nodeId,
  );
  assertValidGraph(copy);
  return copy;
}

/**
 * Reports which hyperlinks differ between two graphs with the same pages.
 *
 * The comparison is edge-only: page additions, removals and renames belong to
 * the shared page set, not to a hyperlink modification.
 *
 * @param {WebGraph} before - Reference graph.
 * @param {WebGraph} after - Changed graph.
 * @returns {{ add: GraphEdge[], remove: GraphEdge[] }} Added and removed edges.
 */
export function diffGraphEdges(before, after) {
  const beforeKeys = new Set(before.edges.map((edge) => `${edge.source}\u0000${edge.target}`));
  const afterKeys = new Set(after.edges.map((edge) => `${edge.source}\u0000${edge.target}`));

  return {
    add: after.edges
      .filter((edge) => !beforeKeys.has(`${edge.source}\u0000${edge.target}`))
      .map((edge) => ({ source: edge.source, target: edge.target })),
    remove: before.edges
      .filter((edge) => !afterKeys.has(`${edge.source}\u0000${edge.target}`))
      .map((edge) => ({ source: edge.source, target: edge.target })),
  };
}
