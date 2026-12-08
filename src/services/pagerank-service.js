/**
 * PageRank service: the application's entry point to the mathematical engine.
 *
 * The interface and the controller talk to this service, never to
 * `src/math/**` directly. That indirection is what lets a mathematical module
 * be replaced without editing UI code.
 *
 * @module services/pagerank-service
 */

import { computePageRank } from '../math/pagerank/pagerank-engine.js';
import { createRunContext } from '../math/pagerank/run-context.js';
import { pagerankStep } from '../math/pagerank/iteration.js';
import { hasConverged, reachedIterationLimit, vectorL1Distance } from '../math/pagerank/convergence.js';
import { createRanking } from '../math/pagerank/ranking.js';
import { columnSums } from '../math/matrices/transition-matrix.js';
import { CONVERGENCE_MODE } from '../config/pagerank-config.js';

/**
 * @typedef {import('../domain/graph/graph-model.js').WebGraph} WebGraph
 * @typedef {import('../math/pagerank/pagerank-engine.js').PageRankResult} PageRankResult
 */

/**
 * Everything the matrix panel needs, produced once by the service.
 *
 * The two transition matrices are deliberately both present: the raw one shows
 * the all-zero dangling column, the patched one shows the repair. Rendering both
 * is what lets the interface explain the policy instead of hiding it. The
 * controller stores this object in `state.matrixView`; the matrix panel reads it
 * and passes individual matrices to the renderer. Neither of those modules
 * imports services or math.
 *
 * @typedef {object} MatrixView
 * @property {string[]} nodeIds - Canonical node order for rows and columns.
 * @property {number[][]} adjacency - `0/1` matrix, `A[i][j] = 1` iff `j` links to `i`.
 * @property {number[][]} transition - Raw matrix; dangling columns are all zeros.
 * @property {number[][]} resolvedTransition - Matrix after the dangling policy,
 *   every column sums to 1.
 * @property {number[]} danglingIndices - Columns repaired in `resolvedTransition`.
 * @property {number[]} outdegrees - Outgoing link count per page, in node order.
 * @property {number[]} rawColumnSums - One sum per column of `transition`.
 * @property {number[]} resolvedColumnSums - One sum per column of `resolvedTransition`.
 * @property {object} options - Resolved options used for the view.
 */

/**
 * Step-wise driver for the interface's "next iteration" control.
 *
 * Each call to `next()` performs exactly one iteration. The UI can therefore
 * animate one step at a time without duplicating the loop.
 *
 * @typedef {object} IterationRun
 * @property {string[]} nodeIds - Canonical node order of every vector.
 * @property {object} options - Resolved options used by the driver.
 * @property {() => number[]} current - Most recent score vector.
 * @property {() => number[][]} history - All vectors, starting with the initial one.
 * @property {() => number[]} distances - L1 distance per step; index 0 is 0.
 * @property {() => boolean} isFinished - True once the stopping criterion is met.
 * @property {() => {vector: number[], iterationCount: number, converged: boolean, convergedBy: string|null, finished: boolean, distance: number}} next
 *   Performs one iteration and returns the new vector and status.
 * @property {() => void} reset - Returns to the initial uniform vector.
 */

/**
 * Computes PageRank scores for a graph.
 *
 * @param {WebGraph} graph - Valid graph.
 * @param {object} [options] - Partial PageRank options; resolved centrally in
 *   `src/config/pagerank-config.js`.
 * @returns {PageRankResult} Final scores, ranking and iteration history.
 *
 * @throws {Error} `ERR_DANGLING_POLICY_UNDECIDED` when no policy is selected.
 * @throws {Error} `ERR_GRAPH_INVALID` when validation fails.
 */
export function computeScores(graph, options = {}) {
  return computePageRank(graph, options);
}

/**
 * Creates a step-wise PageRank run for interactive exploration.
 *
 * The driver prepares the matrices once and then performs one real iteration
 * per `next()` call. It uses the same `pagerankStep`, convergence predicate and
 * stopping precedence as the full engine.
 *
 * @param {WebGraph} graph - Valid graph.
 * @param {object} [options] - Partial PageRank options.
 * @returns {IterationRun} Driver exposing one iteration at a time.
 *
 * @throws {Error} `ERR_DANGLING_POLICY_UNDECIDED` when no policy is selected.
 * @throws {Error} `ERR_GRAPH_INVALID` when validation fails.
 */
export function createIterationRun(graph, options = {}) {
  const context = createRunContext(graph, options);
  const { nodeIds, options: resolvedOptions, resolvedTransition, teleportVector } = context;

  let vector = context.initialVector;
  let history = [vector];
  let distances = [0];
  let iterationCount = 0;
  let converged = false;
  /** @type {string|null} */
  let convergedBy = null;
  let finished = false;

  function copyVector(value) {
    return [...value];
  }

  function stepOnce() {
    if (finished) {
      return {
        vector: copyVector(vector),
        iterationCount,
        converged,
        convergedBy,
        finished,
        distance: 0,
      };
    }

    const previous = vector;
    const nextVector = pagerankStep(resolvedTransition, previous, {
      dampingFactor: resolvedOptions.dampingFactor,
      teleportVector,
    });
    const distance = vectorL1Distance(previous, nextVector);

    vector = nextVector;
    history = [...history, nextVector];
    distances = [...distances, distance];
    iterationCount += 1;

    if (
      resolvedOptions.convergenceMode === CONVERGENCE_MODE.TOLERANCE &&
      hasConverged(previous, nextVector, { tolerance: resolvedOptions.tolerance })
    ) {
      converged = true;
      convergedBy = 'tolerance';
      finished = true;
    } else if (reachedIterationLimit(iterationCount, resolvedOptions.maxIterations)) {
      convergedBy =
        resolvedOptions.convergenceMode === CONVERGENCE_MODE.ITERATIONS
          ? 'iterations'
          : 'max-iterations';
      finished = true;
    }

    return {
      vector: copyVector(vector),
      iterationCount,
      converged,
      convergedBy,
      finished,
      distance,
    };
  }

  return {
    nodeIds: [...nodeIds],
    options: resolvedOptions,
    current: () => copyVector(vector),
    history: () => history.map(copyVector),
    distances: () => [...distances],
    isFinished: () => finished,
    next: stepOnce,
    reset() {
      vector = context.initialVector;
      history = [vector];
      distances = [0];
      iterationCount = 0;
      converged = false;
      convergedBy = null;
      finished = false;
    },
  };
}

/**
 * Builds the matrices shown by the mathematical details section.
 *
 * This is the data path between the mathematical engine and the matrix
 * renderer: the controller calls this function and passes the result to the
 * panel, which passes it to `visualization/matrices/matrix-renderer.js`. Neither
 * the panel nor the renderer may import `src/math/**` or `src/services/**`.
 *
 * @param {WebGraph} graph - Valid graph.
 * @param {object} [options] - Partial PageRank options; the dangling policy
 *   must be decided.
 * @returns {MatrixView} Adjacency, raw transition, resolved transition and the
 *   indices that were repaired.
 *
 * @throws {Error} `ERR_DANGLING_POLICY_UNDECIDED` when no policy is selected.
 * @throws {Error} `ERR_GRAPH_INVALID` when validation fails.
 */
export function buildMatrixView(graph, options = {}) {
  const context = createRunContext(graph, options);
  const indexById = new Map(context.nodeIds.map((id, index) => [id, index]));
  const outdegrees = new Array(context.nodeIds.length).fill(0);
  for (const edge of graph.edges) {
    const sourceIndex = indexById.get(edge.source);
    if (sourceIndex !== undefined) {
      outdegrees[sourceIndex] += 1;
    }
  }

  return {
    nodeIds: [...context.nodeIds],
    adjacency: context.adjacency,
    transition: context.transition,
    resolvedTransition: context.resolvedTransition,
    danglingIndices: [...context.danglingIndices],
    outdegrees,
    rawColumnSums: columnSums(context.transition),
    resolvedColumnSums: columnSums(context.resolvedTransition),
    options: context.options,
  };
}

/**
 * Orders a score vector without recomputing PageRank.
 *
 * The simulation panel needs a ranking for every intermediate vector it shows.
 * This wrapper keeps the ranking module out of the controller and the UI while
 * guaranteeing that intermediate and final rankings use the same tie-break.
 *
 * @param {string[]} nodeIds - Canonical order matching `scores`.
 * @param {number[]} scores - Current PageRank vector.
 * @returns {import('../math/pagerank/ranking.js').RankingEntry[]} Ranking.
 *
 * @throws {Error} With `code === 'ERR_DIMENSION_MISMATCH'` when lengths differ.
 */
export function rankScores(nodeIds, scores) {
  return createRanking(nodeIds, scores);
}
