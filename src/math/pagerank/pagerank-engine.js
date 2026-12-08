/**
 * PageRank engine: composition of the independent mathematical modules.
 *
 * This is the only module the service layer calls for a full run. It composes:
 * adjacency matrix -> raw transition matrix -> dangling policy -> uniform vector
 * -> iteration -> convergence -> ranking. It contains no formula of its own:
 * every mathematical rule lives in the module listed above, so each one can be
 * replaced without touching this file's callers.
 *
 * @module math/pagerank/pagerank-engine
 */

import { CONVERGENCE_MODE } from '../../config/pagerank-config.js';
import { createRanking } from './ranking.js';
import { hasConverged, reachedIterationLimit, vectorL1Distance } from './convergence.js';
import { createRunContext } from './run-context.js';
import { pagerankStep } from './iteration.js';

/**
 * Complete result of one PageRank run.
 *
 * `converged` is true only when the tolerance criterion was met. A run stopped
 * by a fixed iteration limit is a valid, finished run, but a fixed limit does
 * not establish convergence, so it reports `converged: false` with
 * `convergedBy: "iterations"`. The interface must use `convergedBy` to label the
 * outcome; it must not read `converged: false` as "the run failed".
 *
 * @typedef {object} PageRankResult
 * @property {string[]} nodeIds - Canonical node order used to interpret `scores`.
 * @property {number[]} scores - Final PageRank vector, one score per node.
 * @property {import('./ranking.js').RankingEntry[]} ranking - Pages ordered by score.
 * @property {number[][]} iterationHistory - Score vector after each iteration,
 *   starting with the initial uniform vector at index 0.
 * @property {number[]} distances - L1 distance between consecutive vectors;
 *   index 0 is `0`, index k describes the step from k-1 to k.
 * @property {number} iterationCount - Number of iterations performed.
 * @property {boolean} converged - True only when the L1 tolerance was met.
 * @property {string} convergedBy - Why the loop stopped:
 *   `"tolerance"` (criterion met), `"iterations"` (fixed-limit mode reached its
 *   configured limit), or `"max-iterations"` (tolerance mode hit the safety cap
 *   without meeting the tolerance).
 * @property {object} options - The resolved options used for the run.
 */

/**
 * Computes PageRank for a graph.
 *
 * Stopping precedence: after each iteration, check the configured criterion
 * first. Tolerance mode therefore reports `"tolerance"` when the tolerance and
 * the hard cap are reached on the same step. `converged` is true only for
 * `"tolerance"`.
 *
 * @param {import('../../domain/graph/graph-model.js').WebGraph} graph - Valid graph.
 * @param {object} [options] - Partial options; defaults come from
 *   `src/config/pagerank-config.js`.
 * @returns {PageRankResult} Final scores, ranking and iteration history.
 *
 * @throws {Error} `ERR_DANGLING_POLICY_UNDECIDED` when no policy is selected.
 * @throws {Error} `ERR_GRAPH_INVALID` when validation fails.
 * @throws {TypeError|RangeError} When an option is invalid.
 */
export function computePageRank(graph, options = {}) {
  const context = createRunContext(graph, options);
  const { nodeIds, options: resolvedOptions, resolvedTransition, teleportVector } = context;

  let vector = context.initialVector;
  /** @type {number[][]} */
  const iterationHistory = [vector];
  /** @type {number[]} */
  const distances = [0];
  let iterationCount = 0;
  let converged = false;
  let convergedBy = '';

  while (true) {
    const nextVector = pagerankStep(resolvedTransition, vector, {
      dampingFactor: resolvedOptions.dampingFactor,
      teleportVector,
    });
    const distance = vectorL1Distance(vector, nextVector);

    iterationHistory.push(nextVector);
    distances.push(distance);
    iterationCount += 1;

    const toleranceMet =
      resolvedOptions.convergenceMode === CONVERGENCE_MODE.TOLERANCE
        ? hasConverged(vector, nextVector, { tolerance: resolvedOptions.tolerance })
        : false;
    vector = nextVector;

    if (toleranceMet) {
      converged = true;
      convergedBy = 'tolerance';
      break;
    }

    if (reachedIterationLimit(iterationCount, resolvedOptions.maxIterations)) {
      convergedBy =
        resolvedOptions.convergenceMode === CONVERGENCE_MODE.ITERATIONS
          ? 'iterations'
          : 'max-iterations';
      break;
    }
  }

  return {
    nodeIds,
    scores: vector,
    ranking: createRanking(nodeIds, vector),
    iterationHistory,
    distances,
    iterationCount,
    converged,
    convergedBy,
    options: resolvedOptions,
  };
}
