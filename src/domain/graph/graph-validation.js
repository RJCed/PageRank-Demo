/**
 * Validation rules for the graph data model.
 *
 * Validation reports problems instead of throwing, so the interface can show
 * every problem at once when a user edits the network. Callers that need to
 * stop on invalid input use `validateGraph` and throw themselves.
 *
 * @module domain/graph/graph-validation
 */

import { notImplemented } from '../../utils/not-implemented.js';

/**
 * Describes one rule violation found in a graph.
 *
 * @typedef {object} ValidationIssue
 * @property {string} code - Stable machine-readable code, for example `DUPLICATE_NODE_ID`.
 * @property {string} message - Human-readable explanation.
 * @property {string} [field] - Offending field or path, for example `edges[3].target`.
 */

/**
 * Result of validating a graph.
 *
 * @typedef {object} ValidationResult
 * @property {boolean} valid - True only when `issues` is empty.
 * @property {ValidationIssue[]} issues - All rule violations found.
 */

/**
 * Validates a web graph against the project's structural rules.
 *
 * Rules that must hold for the required scope:
 * - `nodes` is an array of 6 to 8 pages.
 * - Every `node.id` is a non-empty string, unique within the graph.
 * - Every `node.label` is a non-empty string.
 * - Every edge references an existing node id in both `source` and `target`.
 * - No two edges share the same `(source, target)` pair.
 * - Outgoing links are represented only by edges; a page with no outgoing edge
 *   is a dangling page and is valid at this layer (handling happens later).
 *
 * @param {import('./graph-model.js').WebGraph} graph - Graph to validate.
 * @returns {ValidationResult} All issues found; never throws for invalid input.
 *
 * @throws {TypeError} If `graph` is not an object.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 1.
 */
export function validateGraph(graph) {
  throw notImplemented('validateGraph');
}
