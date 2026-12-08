/**
 * Validation rules for the graph data model.
 *
 * Validation reports problems instead of throwing, so the interface can show
 * every problem at once when a user edits the network. Callers that need to
 * stop on invalid input use `assertValidGraph` and receive one error carrying
 * all issues.
 *
 * The rules are split in two:
 *
 * - {@link validateGraph} checks structure only (ids, labels, edge endpoints,
 *   duplicates). Unit tests and small documentation examples use two- or
 *   three-page graphs.
 * - {@link validateProjectScope} adds the assignment's 6-8 page requirement.
 *   The three shipped experiments pass it through `validateExperimentSet`;
 *   an interactive graph does not need to, because the editor allows the user
 *   to delete a page.
 *
 * @module domain/graph/graph-validation
 */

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
 * Creates a validation issue.
 *
 * @param {string} code - Stable machine-readable code.
 * @param {string} message - Human-readable explanation.
 * @param {string} [field] - Offending field or path.
 * @returns {ValidationIssue} Issue object.
 */
function issue(code, message, field) {
  return field === undefined ? { code, message } : { code, message, field };
}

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
 *   is a dangling page and is valid at this layer.
 *
 * @param {import('./graph-model.js').WebGraph} graph - Graph to validate.
 * @returns {ValidationResult} All issues found; never throws for invalid input.
 *
 * @throws {TypeError} If `graph` is not an object.
 */
export function validateGraph(graph) {
  if (graph === null || typeof graph !== 'object' || Array.isArray(graph)) {
    throw new TypeError('validateGraph expects a graph object.');
  }

  /** @type {ValidationIssue[]} */
  const issues = [];
  const nodes = Array.isArray(graph.nodes) ? graph.nodes : null;
  const edges = Array.isArray(graph.edges) ? graph.edges : null;

  if (!nodes) {
    issues.push(issue('MISSING_NODES', 'The graph must contain a nodes array.'));
  } else if (nodes.length === 0) {
    issues.push(issue('MISSING_NODES', 'The graph must contain at least one page.'));
  }

  const knownIds = new Set();
  if (nodes) {
    nodes.forEach((node, index) => {
      const path = `nodes[${index}]`;
      if (node === null || typeof node !== 'object' || Array.isArray(node)) {
        issues.push(issue('INVALID_NODE', 'Each page must be an object.', path));
        return;
      }
      if (typeof node.id !== 'string' || node.id.trim() === '') {
        issues.push(issue('INVALID_NODE_ID', 'Each page needs a non-empty string id.', `${path}.id`));
      } else if (knownIds.has(node.id)) {
        issues.push(
          issue('DUPLICATE_NODE_ID', `The page id "${node.id}" is used more than once.`, `${path}.id`),
        );
      } else {
        knownIds.add(node.id);
      }
      if (typeof node.label !== 'string' || node.label.trim() === '') {
        issues.push(issue('INVALID_LABEL', 'Each page needs a non-empty label.', `${path}.label`));
      }
    });
  }

  if (!edges) {
    issues.push(issue('MISSING_EDGES', 'The graph must contain an edges array.'));
  } else {
    const seenEdges = new Set();
    edges.forEach((edge, index) => {
      const path = `edges[${index}]`;
      if (edge === null || typeof edge !== 'object' || Array.isArray(edge)) {
        issues.push(issue('INVALID_EDGE', 'Each hyperlink must be an object.', path));
        return;
      }
      const sourceKnown = typeof edge.source === 'string' && knownIds.has(edge.source);
      const targetKnown = typeof edge.target === 'string' && knownIds.has(edge.target);
      if (!sourceKnown) {
        issues.push(
          issue('UNKNOWN_NODE', `The hyperlink source "${String(edge.source)}" is not a page.`, `${path}.source`),
        );
      }
      if (!targetKnown) {
        issues.push(
          issue('UNKNOWN_NODE', `The hyperlink target "${String(edge.target)}" is not a page.`, `${path}.target`),
        );
      }
      if (typeof edge.source === 'string' && typeof edge.target === 'string') {
        const key = `${edge.source}\u0000${edge.target}`;
        if (seenEdges.has(key)) {
          issues.push(
            issue(
              'DUPLICATE_EDGE',
              `The hyperlink ${edge.source} → ${edge.target} appears more than once.`,
              path,
            ),
          );
        } else {
          seenEdges.add(key);
        }
      }
    });
  }

  return { valid: issues.length === 0, issues };
}

/**
 * Validates the assignment's 6-8 page scope.
 *
 * This is a project rule, not a graph rule: a two-page graph is structurally
 * valid and is used in documentation and unit tests, but it is not a valid
 * published experiment. `validateExperimentSet` calls this function in addition
 * to {@link validateGraph} for the shipped experiment data. The interactive
 * editor deliberately uses structural validation only, so a visitor can delete
 * a page below six without the application becoming unusable.
 *
 * @param {import('./graph-model.js').WebGraph} graph - Graph to check.
 * @returns {ValidationResult} One issue when the node count is outside 6-8.
 *
 * @throws {TypeError} If `graph` is not an object.
 */
export function validateProjectScope(graph) {
  if (graph === null || typeof graph !== 'object' || Array.isArray(graph)) {
    throw new TypeError('validateProjectScope expects a graph object.');
  }

  const count = Array.isArray(graph.nodes) ? graph.nodes.length : 0;
  if (count >= 6 && count <= 8) {
    return { valid: true, issues: [] };
  }

  return {
    valid: false,
    issues: [
      issue(
        'NODE_COUNT_OUT_OF_SCOPE',
        `The project requires 6 to 8 pages; this graph has ${count}.`,
        'nodes',
      ),
    ],
  };
}

/**
 * Throws when a graph is structurally invalid.
 *
 * This is the single conversion point from a validation result to an exception.
 * The error carries `issues` so a caller can show every problem, not only the
 * first.
 *
 * @param {import('./graph-model.js').WebGraph} graph - Graph to validate.
 * @returns {true} True when the graph is valid.
 *
 * @throws {TypeError} If `graph` is not an object.
 * @throws {Error} With `code === 'ERR_GRAPH_INVALID'` and an `issues` array when
 *   the graph violates a structural rule.
 */
export function assertValidGraph(graph) {
  const result = validateGraph(graph);
  if (!result.valid) {
    const error = new Error(
      `The graph is invalid: ${result.issues.map((entry) => entry.message).join(' ')}`,
    );
    error.code = 'ERR_GRAPH_INVALID';
    error.issues = result.issues;
    throw error;
  }
  return true;
}
