/**
 * Validation rules for the graph data model.
 *
 * Validation reports problems instead of throwing, so the interface can show
 * every problem at once when a user edits the network. Callers that need to
 * stop on invalid input use `validateGraph` and throw themselves.
 *
 * The rules are split in two:
 *
 * - {@link validateGraph} checks structure only (ids, labels, edge endpoints,
 *   duplicates). Unit tests and small documentation examples use two- or
 *   three-page graphs.
 * - {@link validateProjectScope} adds the assignment's 6-8 page requirement.
 *   The three shipped experiments must pass it through `validateExperimentSet`;
 *   a toy graph does not need to.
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
 * Validates a web graph against the structural rules.
 *
 * Rules that must hold:
 * - `nodes` is an array with at least one page.
 * - Every `node.id` is a non-empty string, unique within the graph.
 * - Every `node.label` is a non-empty string.
 * - Every edge references an existing node id in both `source` and `target`.
 * - No two edges share the same `(source, target)` pair.
 * - Outgoing links are represented only by edges; a page with no outgoing edge
 *   is a dangling page and is valid at this layer (handling happens later).
 *
 * The 6-8 page scope is deliberately not checked here; see
 * {@link validateProjectScope}.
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

/**
 * Validates the assignment's 6-8 page scope.
 *
 * This is a project rule, not a graph rule: a two-page graph is structurally
 * valid and is used in documentation and unit tests, but it is not a valid
 * published experiment. `validateExperiment` and `validateExperimentSet` call this
 * function in addition to {@link validateGraph}.
 *
 * @param {import('./graph-model.js').WebGraph} graph - Graph to check.
 * @returns {ValidationResult} One issue when the node count is outside 6-8.
 *
 * @throws {TypeError} If `graph` is not an object.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 1.
 */
export function validateProjectScope(graph) {
  throw notImplemented('validateProjectScope');
}
