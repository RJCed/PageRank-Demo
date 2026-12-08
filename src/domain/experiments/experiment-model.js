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

import { notImplemented } from '../../utils/not-implemented.js';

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
 */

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
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 7.
 */
export function createExperiment(spec) {
  throw notImplemented('createExperiment');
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
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 7.
 */
export function withResults(experiment, result) {
  throw notImplemented('withResults');
}
