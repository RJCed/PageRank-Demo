/**
 * Data model for a PageRank experiment.
 *
 * An experiment is a named network plus the results computed for it. The model
 * is deliberately presentation-agnostic: it contains no DOM, no D3 and no
 * chart configuration, so experiments can be tested in Node and serialised to
 * `src/data/experiments/` without a browser.
 *
 * The project compares exactly one baseline network with two hyperlink
 * modifications; see `docs/experiment-specification.md`.
 *
 * @module domain/experiments/experiment-model
 */

import { cloneGraph } from '../graph/graph-model.js';

/**
 * One row of a stored ranking.
 *
 * Structurally identical to `RankingEntry` in
 * `src/math/pagerank/ranking.js`. It is redeclared here on purpose: the domain
 * layer must not depend on the mathematical layer, not even in a JSDoc type
 * import, because that would make the documented dependency direction cyclic.
 *
 * @typedef {object} ExperimentRankingEntry
 * @property {string} nodeId - Page identifier.
 * @property {number} index - Position in the canonical node order.
 * @property {number} score - PageRank score used for the ordering.
 * @property {number} rank - 1-based position, highest score first.
 */

/**
 * Machine-readable hyperlink diff for a modification.
 *
 * Optional: a human-readable `description` is always required, but this block
 * lets the interface highlight exactly which edges changed. Both arrays are
 * always present when the block exists, so consumers do not need `?? []`.
 *
 * @typedef {object} ExperimentChange
 * @property {import('../graph/graph-model.js').GraphEdge[]} add - Edges present
 *   in this experiment but not in the baseline.
 * @property {import('../graph/graph-model.js').GraphEdge[]} remove - Edges
 *   present in the baseline but not in this experiment.
 */

/**
 * A PageRank experiment.
 *
 * Every score-bearing field is `null` until the experiment has been run. This
 * keeps "not measured yet" distinguishable from "measured as zero".
 *
 * @typedef {object} Experiment
 * @property {string} id - Unique, stable identifier, for example `"baseline"`.
 * @property {string} name - Short display name.
 * @property {string} description - Plain-language description of the hyperlink
 *   modification relative to the baseline, or of the baseline itself.
 * @property {import('../graph/graph-model.js').WebGraph} graph - The network
 *   used by this experiment. Never shared by reference with another experiment.
 * @property {ExperimentChange|null} changes - Optional machine-readable diff
 *   against the baseline; `null` for the baseline or when only a description is
 *   recorded.
 * @property {string[]|null} nodeIds - Canonical index order used to interpret
 *   `scores`. Must equal the node order of `graph` once populated.
 * @property {number[]|null} scores - PageRank score per node, in `nodeIds` order.
 * @property {number[][]|null} iterationHistory - One score vector per iteration,
 *   starting with the initial vector.
 * @property {number[]|null} distances - L1 distance between consecutive vectors;
 *   index 0 is 0, matching the engine result.
 * @property {ExperimentRankingEntry[]|null} ranking - Pages ordered by score,
 *   highest first.
 * @property {number|null} iterationCount - Number of iterations performed.
 * @property {boolean|null} converged - True only when the L1 tolerance was met.
 * @property {string|null} convergedBy - Which criterion stopped the run:
 *   `"tolerance"`, `"iterations"`, or `"max-iterations"` when the safety cap was
 *   hit in tolerance mode.
 * @property {object|null} options - Resolved options actually used for the run.
 *   `null` until results exist. Stored with the experiment so a comparison can
 *   prove that all runs used the same damping factor and stopping criterion.
 * @property {boolean} resultsStale - True when the graph or options changed
 *   after the results were computed. The numbers stay visible, but they are labelled as
 *   out of date until the run is repeated.
 */

/**
 * Asserts that a value is a non-empty string.
 *
 * @param {unknown} value - Candidate.
 * @param {string} field - Field name for the error message.
 * @returns {string} The trimmed string.
 *
 * @throws {TypeError} If the value is not a non-empty string.
 */
function requireText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new TypeError(`An experiment needs a non-empty ${field}.`);
  }
  return value.trim();
}

/**
 * Copies a hyperlink diff.
 *
 * @param {ExperimentChange|null|undefined} changes - Diff to copy.
 * @returns {ExperimentChange|null} Copy, or null.
 */
function copyChanges(changes) {
  if (changes === null || changes === undefined) {
    return null;
  }
  return {
    add: (changes.add ?? []).map((edge) => ({ source: edge.source, target: edge.target })),
    remove: (changes.remove ?? []).map((edge) => ({ source: edge.source, target: edge.target })),
  };
}

/**
 * Creates an experiment with results explicitly unset.
 *
 * @param {object} spec - Experiment description.
 * @param {string} spec.id - Unique identifier.
 * @param {string} spec.name - Display name.
 * @param {string} spec.description - Description of the modification.
 * @param {import('../graph/graph-model.js').WebGraph} spec.graph - Network to use.
 * @param {ExperimentChange} [spec.changes] - Optional machine-readable diff.
 * @returns {Experiment} Experiment with all result fields, including `options`,
 *   set to `null`; `changes` is copied or `null`.
 *
 * @throws {TypeError} If required fields are missing or mistyped.
 */
export function createExperiment(spec) {
  if (spec === null || typeof spec !== 'object' || Array.isArray(spec)) {
    throw new TypeError('createExperiment expects an experiment specification object.');
  }
  if (spec.graph === null || typeof spec.graph !== 'object') {
    throw new TypeError('An experiment needs a graph.');
  }

  return {
    id: requireText(spec.id, 'id'),
    name: requireText(spec.name, 'name'),
    description: requireText(spec.description, 'description'),
    graph: cloneGraph(spec.graph),
    changes: copyChanges(spec.changes),
    nodeIds: null,
    scores: null,
    iterationHistory: null,
    distances: null,
    ranking: null,
    iterationCount: null,
    converged: null,
    convergedBy: null,
    options: null,
    resultsStale: false,
  };
}

/**
 * Returns a copy of an experiment with a result attached.
 *
 * Copying (instead of mutating) keeps previously rendered results stable while
 * the interface animates a new run.
 *
 * @param {Experiment} experiment - Experiment to update.
 * @param {object} result - Computed result.
 * @param {string[]} result.nodeIds - Canonical index order of the scores.
 * @param {number[]} result.scores - Final PageRank vector.
 * @param {number[][]} result.iterationHistory - Score vector per iteration.
 * @param {ExperimentRankingEntry[]} result.ranking - Pages ordered by score.
 * @param {number} result.iterationCount - Iterations performed.
 * @param {boolean} result.converged - True only when the tolerance was met.
 * @param {string} result.convergedBy - Criterion that stopped the run.
 * @param {object} result.options - Resolved options used for the run; stored on
 *   the experiment so comparisons can check that they match.
 * @returns {Experiment} New experiment object with results filled in.
 *
 * @throws {TypeError} If the result is missing a required field.
 * @throws {Error} With `code === 'ERR_DIMENSION_MISMATCH'` when a result vector
 *   length does not match the graph.
 */
export function withResults(experiment, result) {
  if (result === null || typeof result !== 'object') {
    throw new TypeError('withResults expects a result object.');
  }
  for (const field of ['nodeIds', 'scores', 'iterationHistory', 'distances', 'ranking']) {
    if (!Array.isArray(result[field])) {
      throw new TypeError(`The result is missing the ${field} array.`);
    }
  }
  if (result.options === null || typeof result.options !== 'object') {
    throw new TypeError('The result is missing the resolved options.');
  }

  const nodeCount = experiment.graph.nodes.length;
  if (result.scores.length !== nodeCount || result.nodeIds.length !== nodeCount) {
    const error = new RangeError(
      `The result has ${result.scores.length} scores for ${nodeCount} pages.`,
    );
    error.code = 'ERR_DIMENSION_MISMATCH';
    throw error;
  }

  return {
    ...experiment,
    nodeIds: [...result.nodeIds],
    scores: [...result.scores],
    iterationHistory: result.iterationHistory.map((vector) => [...vector]),
    distances: [...result.distances],
    ranking: result.ranking.map((entry) => ({ ...entry })),
    iterationCount: result.iterationCount,
    converged: result.converged,
    convergedBy: result.convergedBy,
    options: { ...result.options },
    resultsStale: false,
  };
}

/**
 * Returns a copy of an experiment marked stale.
 *
 * Used when a graph edit invalidates the scores without discarding them. The
 * interface keeps showing the last run and labels it out of date; only a new run
 * clears the flag.
 *
 * @param {Experiment} experiment - Experiment to mark.
 * @param {boolean} [stale=true] - New stale flag.
 * @returns {Experiment} Copy with the flag set.
 */
export function markResultsStale(experiment, stale = true) {
  return { ...experiment, resultsStale: Boolean(stale) };
}
