/**
 * Graph service: the application's entry point to the graph domain.
 *
 * Services translate between the interface's data (plain objects from
 * `src/data/`) and the validated domain models. They never touch the DOM.
 *
 * @module services/graph-service
 */

import { notImplemented } from '../utils/not-implemented.js';

/**
 * @typedef {import('../domain/graph/graph-model.js').WebGraph} WebGraph
 * @typedef {import('../domain/graph/graph-model.js').GraphEdge} GraphEdge
 */

/**
 * Creates a structurally validated graph from a plain data specification.
 *
 * Intended for loading a JSON experiment file from `src/data/experiments/`
 * without spreading validation logic into the UI. The 6-8 page project scope is
 * checked by `validateProjectScope` when the graph becomes an experiment, not
 * here, so documentation and unit-test graphs can stay small.
 *
 * @param {object} spec - Raw data.
 * @param {Array<{id: string, label: string, url?: string}>} spec.nodes - Pages.
 * @param {Array<{source: string, target: string}>} spec.edges - Hyperlinks.
 * @returns {WebGraph} Validated, structurally independent graph.
 *
 * @throws {Error} `ERR_GRAPH_INVALID` with a list of issues when validation fails.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 1 (delegating to `graph-model` and
 * `graph-validation`).
 */
export function createGraphFromSpec(spec) {
  throw notImplemented('createGraphFromSpec');
}

/**
 * Returns a copy of the graph with one hyperlink added.
 *
 * The input graph is not mutated: experiments hold independent copies so the
 * baseline cannot be changed by editing a modification.
 *
 * @param {WebGraph} graph - Graph to copy and extend.
 * @param {GraphEdge} edge - Hyperlink to add.
 * @returns {WebGraph} New graph containing the hyperlink.
 *
 * @throws {Error} `ERR_DUPLICATE_EDGE` when the hyperlink already exists.
 * @throws {Error} `ERR_UNKNOWN_NODE` when `source` or `target` is not in the graph.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 1.
 */
export function addHyperlink(graph, edge) {
  throw notImplemented('addHyperlink');
}

/**
 * Returns a copy of the graph with one hyperlink removed.
 *
 * @param {WebGraph} graph - Graph to copy and reduce.
 * @param {GraphEdge} edge - Hyperlink to remove.
 * @returns {WebGraph} New graph without the hyperlink.
 *
 * @throws {Error} `ERR_EDGE_NOT_FOUND` when the hyperlink does not exist.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 1.
 */
export function removeHyperlink(graph, edge) {
  throw notImplemented('removeHyperlink');
}

/**
 * Applies a set of hyperlink additions and removals in one copy operation.
 *
 * This is the operation behind "modification 1" and "modification 2" in the
 * experiment comparison.
 *
 * @param {WebGraph} graph - Baseline graph to copy.
 * @param {object} modification - Hyperlink changes.
 * @param {GraphEdge[]} [modification.add] - Hyperlinks to add.
 * @param {GraphEdge[]} [modification.remove] - Hyperlinks to remove.
 * @returns {WebGraph} New graph with the modification applied.
 *
 * @throws {Error} `ERR_EDGE_NOT_FOUND` / `ERR_DUPLICATE_EDGE` as above.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 1.
 */
export function applyNetworkModification(graph, modification) {
  throw notImplemented('applyNetworkModification');
}
