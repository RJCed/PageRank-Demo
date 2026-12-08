/**
 * Shared preparation for a PageRank run.
 *
 * The engine and the step-wise driver both need the same matrices, teleport
 * vector and initial vector. Building them in one place guarantees that a
 * stepped run and a full run use identical mathematics.
 *
 * @module math/pagerank/run-context
 */

import { assertValidGraph } from '../../domain/graph/graph-validation.js';
import { getNodeIds } from '../../domain/graph/graph-model.js';
import { resolvePagerankOptions } from '../../config/pagerank-config.js';
import { buildAdjacencyMatrix } from '../matrices/adjacency-matrix.js';
import { buildTransitionMatrix } from '../matrices/transition-matrix.js';
import { createUniformVector } from '../vectors/probability-vector.js';
import { applyDanglingPolicy, assertDanglingPolicyDecided, findDanglingNodes } from './dangling-pages.js';

/**
 * Everything a PageRank run needs before the first iteration.
 *
 * @typedef {object} PageRankRunContext
 * @property {string[]} nodeIds - Canonical node order.
 * @property {object} options - Resolved, frozen PageRank options.
 * @property {number[][]} adjacency - Adjacency matrix.
 * @property {number[][]} transition - Raw transition matrix.
 * @property {number[][]} resolvedTransition - Transition matrix after the dangling policy.
 * @property {number[]} danglingIndices - Columns repaired in `resolvedTransition`.
 * @property {number[]} teleportVector - Uniform teleportation vector `v`.
 * @property {number[]} initialVector - Uniform initial vector `r(0)`.
 */

/**
 * Validates a graph and prepares every matrix and vector of a run.
 *
 * @param {import('../../domain/graph/graph-model.js').WebGraph} graph - Graph to prepare.
 * @param {object} [options] - Partial PageRank options.
 * @returns {PageRankRunContext} Prepared run.
 *
 * @throws {Error} `ERR_GRAPH_INVALID` when the graph is structurally invalid.
 * @throws {Error} `ERR_DANGLING_POLICY_UNDECIDED` when no policy is selected.
 * @throws {TypeError|RangeError} When an option is invalid.
 */
export function createRunContext(graph, options = {}) {
  assertValidGraph(graph);
  const resolvedOptions = resolvePagerankOptions(options);
  assertDanglingPolicyDecided(resolvedOptions);

  const nodeIds = getNodeIds(graph);
  const adjacency = buildAdjacencyMatrix(graph, nodeIds);
  const transition = buildTransitionMatrix(graph, nodeIds);
  const danglingIndices = findDanglingNodes(graph, nodeIds);
  const resolvedTransition = applyDanglingPolicy(transition, danglingIndices, resolvedOptions);
  const teleportVector = createUniformVector(nodeIds.length);
  const initialVector = createUniformVector(nodeIds.length);

  return {
    nodeIds,
    options: resolvedOptions,
    adjacency,
    transition,
    resolvedTransition,
    danglingIndices,
    teleportVector,
    initialVector,
  };
}
