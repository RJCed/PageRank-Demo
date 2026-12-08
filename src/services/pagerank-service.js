/**
 * PageRank service: the application's entry point to the mathematical engine.
 *
 * The interface and the controller talk to this service, never to
 * `src/math/**` directly. That indirection is what lets a mathematical module
 * be replaced without editing UI code.
 *
 * @module services/pagerank-service
 */

import { notImplemented } from '../utils/not-implemented.js';

/**
 * @typedef {import('../domain/graph/graph-model.js').WebGraph} WebGraph
 * @typedef {import('../math/pagerank/pagerank-engine.js').PageRankResult} PageRankResult
 */

/**
 * Step-wise driver for the interface's "next iteration" control.
 *
 * Each call to `next()` performs exactly one iteration. The UI can therefore
 * animate one step at a time without duplicating the loop.
 *
 * @typedef {object} IterationRun
 * @property {string[]} nodeIds - Canonical node order of every vector.
 * @property {() => number[]} current - Most recent score vector.
 * @property {() => number[][]} history - All vectors, starting with the initial one.
 * @property {() => boolean} isFinished - True once the stopping criterion is met.
 * @property {() => {vector: number[], iterationCount: number, converged: boolean, convergedBy: string}} next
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
 * @throws {Error} `ERR_DANGLING_POLICY_UNDECIDED` while the policy decision is open.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 5-6 by delegating to `computePageRank`.
 */
export function computeScores(graph, options) {
  throw notImplemented('computeScores');
}

/**
 * Creates a step-wise PageRank run for interactive exploration.
 *
 * @param {WebGraph} graph - Valid graph.
 * @param {object} [options] - Partial PageRank options.
 * @returns {IterationRun} Driver exposing one iteration at a time.
 *
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 6.
 */
export function createIterationRun(graph, options) {
  throw notImplemented('createIterationRun');
}
