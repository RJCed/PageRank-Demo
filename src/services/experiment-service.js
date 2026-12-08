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

import { createExperiment, withResults } from '../domain/experiments/experiment-model.js';
import { validateExperimentSet } from '../domain/experiments/experiment-validation.js';
import { resolvePagerankOptions } from '../config/pagerank-config.js';
import { compareRankings } from '../math/pagerank/ranking.js';
import { computeScores } from './pagerank-service.js';
import { diffGraphEdges } from './graph-service.js';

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
 *   name: string,
 *   description: string,
 *   changes: { add: import('../domain/graph/graph-model.js').GraphEdge[], remove: import('../domain/graph/graph-model.js').GraphEdge[] },
 *   scores: number[],
 *   ranking: RankingEntry[],
 *   scoreDeltas: number[],
 *   rankChanges: RankChange[],
 *   iterationCount: number,
 *   converged: boolean,
 *   convergedBy: string,
 *   resultsStale: boolean
 * }>} experiments - One row per experiment, baseline included (deltas are zero).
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
 * Creates the three experiments required by the project scope.
 *
 * The set is validated as a whole: one baseline plus two modifications, unique
 * ids, a shared page order, and `changes` blocks that agree with the edge
 * difference from the baseline.
 *
 * @param {Array<{
 *   id: string,
 *   name: string,
 *   description: string,
 *   graph: import('../domain/graph/graph-model.js').WebGraph,
 *   changes?: import('../domain/experiments/experiment-model.js').ExperimentChange
 * }>} specs - One baseline and two hyperlink modifications.
 * @returns {Experiment[]} Experiments with all result fields set to `null`.
 *
 * @throws {TypeError} If `specs` is not an array.
 * @throws {Error} `ERR_EXPERIMENT_SET_INVALID` when the set does not match the
 *   required shape.
 */
export function createExperimentSet(specs) {
  if (!Array.isArray(specs)) {
    throw new TypeError('createExperimentSet expects an array of specifications.');
  }

  const experiments = specs.map((spec) => createExperiment(spec));
  const validation = validateExperimentSet(experiments);
  if (!validation.valid) {
    const error = serviceError(
      'ERR_EXPERIMENT_SET_INVALID',
      `The experiment set is invalid: ${validation.issues.map((entry) => entry.message).join(' ')}`,
    );
    error.issues = validation.issues;
    throw error;
  }

  return experiments;
}

/**
 * Runs one experiment and returns a copy with results attached.
 *
 * @param {Experiment} experiment - Experiment to run.
 * @param {object} [options] - Partial PageRank options.
 * @returns {Experiment} Copy with scores, ranking, history, options and status
 *   filled in.
 *
 * @throws {Error} With the engine's error when the graph or options are invalid.
 */
export function runExperiment(experiment, options = {}) {
  const result = computeScores(experiment.graph, options);
  return withResults(experiment, result);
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
 * @throws {TypeError} If `experiments` is not an array.
 * @throws {Error} With the engine's error when a graph or option is invalid.
 */
export function runExperimentSet(experiments, options = {}) {
  if (!Array.isArray(experiments)) {
    throw new TypeError('runExperimentSet expects an array of experiments.');
  }
  const resolvedOptions = resolvePagerankOptions(options);

  return experiments.map((experiment) => runExperiment(experiment, resolvedOptions));
}

/**
 * Compares every experiment with the baseline.
 *
 * The baseline row is included with zero deltas. The machine-readable `changes`
 * block is recomputed from the current graphs, not copied from the experiment
 * metadata, so a user edit cannot leave a stale highlight behind.
 *
 * @param {Experiment[]} experiments - Experiments that all have results and the
 *   same recorded options.
 * @returns {ExperimentComparison} Score and rank movement per experiment.
 *
 * @throws {TypeError} If `experiments` is not an array.
 * @throws {Error} `ERR_EXPERIMENTS_NOT_RUN` when a result is missing.
 * @throws {Error} `ERR_NODE_SET_MISMATCH` when node orders differ.
 * @throws {Error} `ERR_OPTIONS_MISMATCH` when the recorded options differ.
 */
export function compareExperiments(experiments) {
  if (!Array.isArray(experiments)) {
    throw new TypeError('compareExperiments expects an array of experiments.');
  }

  const baseline = experiments.find((experiment) => experiment.id === 'baseline');
  if (!baseline) {
    throw serviceError('ERR_BASELINE_MISSING', 'The comparison needs a baseline experiment.');
  }
  for (const experiment of experiments) {
    if (
      !Array.isArray(experiment.scores) ||
      !Array.isArray(experiment.ranking) ||
      experiment.options === null
    ) {
      throw serviceError(
        'ERR_EXPERIMENTS_NOT_RUN',
        `The experiment "${experiment.id}" has no results to compare.`,
      );
    }
  }

  const referenceOrder = baseline.graph.nodes.map((node) => node.id);
  for (const experiment of experiments) {
    const order = experiment.graph.nodes.map((node) => node.id);
    if (
      order.length !== referenceOrder.length ||
      order.some((id, index) => id !== referenceOrder[index])
    ) {
      throw serviceError(
        'ERR_NODE_SET_MISMATCH',
        `The experiment "${experiment.id}" does not use the baseline page order.`,
      );
    }
    if (
      ['dampingFactor', 'maxIterations', 'tolerance', 'convergenceMode', 'danglingPolicy'].some(
        (key) => experiment.options[key] !== baseline.options[key],
      )
    ) {
      throw serviceError(
        'ERR_OPTIONS_MISMATCH',
        `The experiment "${experiment.id}" used different mathematical options.`,
      );
    }
  }

  return {
    baselineId: baseline.id,
    options: { ...baseline.options },
    experiments: experiments.map((experiment) => {
      const scoreDeltas = experiment.scores.map(
        (score, index) => score - baseline.scores[index],
      );
      const rankChanges =
        experiment.id === baseline.id
          ? baseline.ranking.map((entry) => ({
              nodeId: entry.nodeId,
              previousRank: entry.rank,
              currentRank: entry.rank,
              rankDelta: 0,
              scoreDelta: 0,
            }))
          : compareRankings(baseline.ranking, experiment.ranking);
      const changes =
        experiment.id === baseline.id
          ? { add: [], remove: [] }
          : diffGraphEdges(baseline.graph, experiment.graph)

      return {
        experimentId: experiment.id,
        name: experiment.name,
        description: experiment.description,
        changes,
        scores: [...experiment.scores],
        ranking: experiment.ranking.map((entry) => ({ ...entry })),
        scoreDeltas,
        rankChanges,
        iterationCount: experiment.iterationCount,
        converged: experiment.converged,
        convergedBy: experiment.convergedBy,
        resultsStale: experiment.resultsStale,
      };
    }),
  };
}
