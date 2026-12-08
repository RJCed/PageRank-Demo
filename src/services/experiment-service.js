/**
 * Experiment service: creating, running and comparing experiments.
 *
 * This service is the boundary between the mathematical engine and the
 * comparison view. It depends on the domain models and on
 * `src/services/pagerank-service.js`; it never imports from `src/ui` or
 * `src/visualization`.
 *
 * @module services/experiment-service
 */

import { notImplemented } from '../utils/not-implemented.js';

/**
 * @typedef {import('../domain/experiments/experiment-model.js').Experiment} Experiment
 * @typedef {import('../math/pagerank/ranking.js').RankingEntry} RankingEntry
 * @typedef {import('../math/pagerank/ranking.js').RankChange} RankChange
 */

/**
 * Comparison of all experiments against the baseline.
 *
 * `options` is stored once because every valid comparison uses one resolved
 * option set for all runs. The per-experiment rows repeat `convergedBy` so the
 * interface can distinguish a tolerance stop from a fixed-limit stop.
 *
 * @typedef {object} ExperimentComparison
 * @property {string} baselineId - Id of the baseline experiment.
 * @property {object} options - Resolved options shared by every run.
 * @property {Array<{
 *   experimentId: string,
 *   scores: number[],
 *   ranking: RankingEntry[],
 *   scoreDeltas: number[],
 *   rankChanges: RankChange[],
 *   iterationCount: number,
 *   converged: boolean,
 *   convergedBy: string
 * }>} experiments - One row per experiment, baseline included (deltas are zero).
 */

/**
 * Creates the three experiments required by the project scope.
 *
 * @param {Array<{
 *   id: string,
 *   name: string,
 *   description: string,
 *   graph: import('../domain/graph/graph-model.js').WebGraph,
 *   changes?: import('../domain/experiments/experiment-model.js').ExperimentChange
 * }>} specs - One baseline and two hyperlink modifications. Each graph must
 *   pass the 6-8 page project scope; `changes` is optional metadata.
 * @returns {Experiment[]} Experiments with all result fields set to `null`.
 *
 * @throws {Error} `ERR_EXPERIMENT_SET_INVALID` when the set does not match the
 *   required shape (one baseline plus two modifications, shared node order).
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 7.
 */
export function createExperimentSet(specs) {
  throw notImplemented('createExperimentSet');
}

/**
 * Runs one experiment and returns a copy with results attached.
 *
 * @param {Experiment} experiment - Experiment to run.
 * @param {object} [options] - Partial PageRank options.
 * @returns {Experiment} Copy with scores, ranking, history, options and status
 *   filled in.
 *
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 7.
 */
export function runExperiment(experiment, options) {
  throw notImplemented('runExperiment');
}

/**
 * Runs every experiment with the same resolved options.
 *
 * Identical options are essential: comparing runs with different damping
 * factors or iteration limits would not isolate the effect of the hyperlink
 * modification. The options are resolved once and reused, not resolved
 * separately inside each run.
 *
 * @param {Experiment[]} experiments - Experiments to run.
 * @param {object} [options] - Partial PageRank options.
 * @returns {Experiment[]} Copies with results.
 *
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 7.
 */
export function runExperimentSet(experiments, options) {
  throw notImplemented('runExperimentSet');
}

/**
 * Compares every experiment with the baseline.
 *
 * @param {Experiment[]} experiments - Experiments that all have results and the
 *   same recorded options.
 * @returns {ExperimentComparison} Score and rank movement per experiment.
 *
 * @throws {Error} `ERR_EXPERIMENTS_NOT_RUN` when a result is missing.
 * @throws {Error} `ERR_NODE_SET_MISMATCH` when node orders differ.
 * @throws {Error} `ERR_OPTIONS_MISMATCH` when the recorded options differ.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 7 using `compareRankings`.
 */
export function compareExperiments(experiments) {
  throw notImplemented('compareExperiments');
}
