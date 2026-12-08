import { describe, expect, it } from 'vitest';

import { createGraph, getNodeIds } from '../../../src/domain/graph/graph-model.js';
import { buildTransitionMatrix, isColumnStochastic } from '../../../src/math/matrices/transition-matrix.js';
import { applyDanglingPolicy, findDanglingNodes } from '../../../src/math/pagerank/dangling-pages.js';
import { pagerankStep } from '../../../src/math/pagerank/iteration.js';
import {
  hasConverged,
  reachedIterationLimit,
  vectorL1Distance,
} from '../../../src/math/pagerank/convergence.js';
import { computePageRank } from '../../../src/math/pagerank/pagerank-engine.js';
import { createRanking, compareRankings } from '../../../src/math/pagerank/ranking.js';
import { createUniformVector } from '../../../src/math/vectors/probability-vector.js';
import { createIterationRun, rankScores } from '../../../src/services/pagerank-service.js';

/**
 * The three-page example from docs/mathematical-foundations.md.
 *
 * @returns {import('../../../src/domain/graph/graph-model.js').WebGraph} Graph.
 */
function threePageExample() {
  return createGraph(
    [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' },
      { id: 'c', label: 'C' },
    ],
    [
      { source: 'a', target: 'b' },
      { source: 'a', target: 'c' },
      { source: 'b', target: 'c' },
      { source: 'c', target: 'a' },
    ],
  );
}

/**
 * Prepares the three-page example for a single step.
 *
 * @returns {{matrix: number[][], teleport: number[]}} Prepared inputs.
 */
function preparedThreePage() {
  const graph = threePageExample();
  const ids = getNodeIds(graph);
  const raw = buildTransitionMatrix(graph, ids);
  const dangling = findDanglingNodes(graph, ids);
  const matrix = applyDanglingPolicy(raw, dangling, { danglingPolicy: 'uniform' });
  return { matrix, teleport: createUniformVector(3) };
}

describe('one damped iteration', () => {
  it('matches the worked first and second iterations', () => {
    const { matrix, teleport } = preparedThreePage();
    const initial = createUniformVector(3);
    const first = pagerankStep(matrix, initial, { dampingFactor: 0.85, teleportVector: teleport });
    const second = pagerankStep(matrix, first, { dampingFactor: 0.85, teleportVector: teleport });

    expect(first[0]).toBeCloseTo(1 / 3, 12);
    expect(first[1]).toBeCloseTo(0.19166666666666668, 12);
    expect(first[2]).toBeCloseTo(0.475, 12);
    expect(second[0]).toBeCloseTo(0.45375, 12);
    expect(second[1]).toBeCloseTo(0.19166666666666668, 12);
    expect(second[2]).toBeCloseTo(0.3545833333333333, 12);
  });

  it('returns the teleport vector when the damping factor is zero', () => {
    const { matrix, teleport } = preparedThreePage();
    const result = pagerankStep(matrix, createUniformVector(3), {
      dampingFactor: 0,
      teleportVector: teleport,
    });
    expect(result).toEqual(teleport);
  });

  it('keeps the probability vector valid for 100 steps', () => {
    const { matrix, teleport } = preparedThreePage();
    let vector = createUniformVector(3);
    for (let index = 0; index < 100; index += 1) {
      vector = pagerankStep(matrix, vector, { dampingFactor: 0.85, teleportVector: teleport });
    }
    const sum = vector.reduce((total, value) => total + value, 0);
    expect(sum).toBeCloseTo(1, 12);
    expect(vector.every((value) => value >= 0)).toBe(true);
  });

  it('rejects incompatible sizes and invalid damping factors', () => {
    const { matrix, teleport } = preparedThreePage();
    expect(() =>
      pagerankStep(matrix, [0.5, 0.5], { dampingFactor: 0.85, teleportVector: teleport }),
    ).toThrowError(/must equal the matrix size/);
    expect(() =>
      pagerankStep(matrix, createUniformVector(3), { dampingFactor: 1, teleportVector: teleport }),
    ).toThrowError(RangeError);
    expect(() =>
      pagerankStep(matrix, createUniformVector(3), { dampingFactor: 0.85, teleportVector: [1, 0] }),
    ).toThrowError(/teleportVector/);
  });
});

describe('convergence primitives', () => {
  it('computes L1 distance', () => {
    expect(vectorL1Distance([0.5, 0.5], [0.5, 0.5])).toBe(0);
    expect(vectorL1Distance([0.2, 0.8], [0.5, 0.5])).toBeCloseTo(0.6, 12);
    expect(() => vectorL1Distance([1], [1, 2])).toThrowError(/lengths differ/);
    expect(() => vectorL1Distance([1, 'x'], [1, 2])).toThrowError(TypeError);
  });

  it('uses an inclusive tolerance boundary', () => {
    expect(hasConverged([0.5, 0.5], [0.5, 0.5], { tolerance: 1e-9 })).toBe(true);
    expect(hasConverged([0.5, 0.5], [0.5, 0.5 + 1e-9], { tolerance: 1e-9 })).toBe(true);
    expect(hasConverged([0.5, 0.5], [0.5, 0.51], { tolerance: 1e-3 })).toBe(false);
    expect(() => hasConverged([0.5, 0.5], [0.5, 0.5], { tolerance: 0 })).toThrowError(RangeError);
  });

  it('checks the iteration cap including the initial state', () => {
    expect(reachedIterationLimit(0, 1)).toBe(false);
    expect(reachedIterationLimit(1, 1)).toBe(true);
    expect(reachedIterationLimit(5, 10)).toBe(false);
    expect(() => reachedIterationLimit(-1, 10)).toThrowError(RangeError);
    expect(() => reachedIterationLimit(0, 0)).toThrowError(RangeError);
  });
});

describe('dangling pages', () => {
  it('finds dead ends and treats a self-link as outgoing', () => {
    const graph = createGraph(
      [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
        { id: 'c', label: 'C' },
      ],
      [
        { source: 'a', target: 'b' },
        { source: 'c', target: 'c' },
      ],
    );
    expect(findDanglingNodes(graph, getNodeIds(graph))).toEqual([1]);
  });

  it('repairs every dangling column and leaves other columns untouched', () => {
    const graph = createGraph(
      [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
        { id: 'c', label: 'C' },
      ],
      [
        { source: 'a', target: 'b' },
        { source: 'a', target: 'c' },
      ],
    );
    const ids = getNodeIds(graph);
    const raw = buildTransitionMatrix(graph, ids);
    const resolved = applyDanglingPolicy(raw, findDanglingNodes(graph, ids), {
      danglingPolicy: 'uniform',
    });

    expect(resolved[0][0]).toBe(raw[0][0]);
    expect(resolved[1][0]).toBeCloseTo(0.5, 12);
    expect(resolved[2][0]).toBeCloseTo(0.5, 12);
    expect(resolved[0].slice(1)).toEqual([1 / 3, 1 / 3]);
    expect(raw[0].slice(1)).toEqual([0, 0]);
    expect(isColumnStochastic(resolved)).toBe(true);
  });

  it('supports the self-link policy for comparison', () => {
    const raw = [
      [0, 0],
      [0, 0],
    ];
    const resolved = applyDanglingPolicy(raw, [0, 1], { danglingPolicy: 'self-link' });
    expect(resolved).toEqual([
      [1, 0],
      [0, 1],
    ]);
    expect(isColumnStochastic(resolved)).toBe(true);
  });

  it('refuses an undecided policy, a non-dangling column and bad indices', () => {
    expect(() => applyDanglingPolicy([[0]], [0], { danglingPolicy: null })).toThrowError(
      /not decided/,
    );
    expect(() => applyDanglingPolicy([[1]], [0], { danglingPolicy: 'uniform' })).toThrowError(
      /not dangling/,
    );
    expect(() => applyDanglingPolicy([[0]], [3], { danglingPolicy: 'uniform' })).toThrowError(
      /outside the matrix/,
    );
    expect(() => applyDanglingPolicy([[0]], [0, 0], { danglingPolicy: 'uniform' })).toThrowError(
      /duplicates/,
    );
  });

  it('turns a network with no links at all into a uniform distribution', () => {
    const graph = createGraph(
      [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
        { id: 'c', label: 'C' },
      ],
      [],
    );
    const result = computePageRank(graph);
    expect(result.scores).toEqual([1 / 3, 1 / 3, 1 / 3]);
    expect(result.iterationCount).toBe(1);
    expect(result.converged).toBe(true);
    expect(result.convergedBy).toBe('tolerance');
  });
});

describe('PageRank engine', () => {
  it('matches the documented three-page fixed point', () => {
    const result = computePageRank(threePageExample());
    expect(result.nodeIds).toEqual(['a', 'b', 'c']);
    expect(result.scores[0]).toBeCloseTo(0.387789, 5);
    expect(result.scores[1]).toBeCloseTo(0.214811, 5);
    expect(result.scores[2]).toBeCloseTo(0.397400, 5);
    expect(result.scores.reduce((sum, value) => sum + value, 0)).toBeCloseTo(1, 12);
    expect(result.converged).toBe(true);
    expect(result.convergedBy).toBe('tolerance');
    expect(result.iterationHistory).toHaveLength(result.iterationCount + 1);
    expect(result.distances).toHaveLength(result.iterationCount + 1);
    expect(result.ranking.map((entry) => entry.nodeId)).toEqual(['c', 'a', 'b']);
  });

  it('supports the fixed iteration limit without claiming convergence', () => {
    const result = computePageRank(threePageExample(), {
      convergenceMode: 'iterations',
      maxIterations: 5,
    });
    expect(result.iterationCount).toBe(5);
    expect(result.converged).toBe(false);
    expect(result.convergedBy).toBe('iterations');
    expect(result.iterationHistory).toHaveLength(6);
  });

  it('reports a safety-cap stop in tolerance mode', () => {
    const result = computePageRank(threePageExample(), {
      convergenceMode: 'tolerance',
      maxIterations: 1,
    });
    expect(result.iterationCount).toBe(1);
    expect(result.converged).toBe(false);
    expect(result.convergedBy).toBe('max-iterations');
  });

  it('is deterministic and never mutates the graph', () => {
    const graph = threePageExample();
    const before = JSON.stringify(graph);
    const first = computePageRank(graph);
    const second = computePageRank(graph);
    expect(first.scores).toEqual(second.scores);
    expect(first.iterationCount).toBe(second.iterationCount);
    expect(JSON.stringify(graph)).toBe(before);
  });

  it('handles a dangling page without losing probability', () => {
    const graph = createGraph(
      [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
        { id: 'c', label: 'C' },
      ],
      [
        { source: 'a', target: 'b' },
        { source: 'a', target: 'c' },
        { source: 'c', target: 'a' },
      ],
    );
    const result = computePageRank(graph);
    expect(result.scores.reduce((sum, value) => sum + value, 0)).toBeCloseTo(1, 12);
    expect(result.scores.every((value) => value >= 0)).toBe(true);
  });

  it('rejects invalid graphs, options and an explicitly undecided policy', () => {
    let invalidGraph;
    let undecided;
    try {
      computePageRank({ nodes: [], edges: [] });
    } catch (error) {
      invalidGraph = error;
    }
    try {
      computePageRank(threePageExample(), { danglingPolicy: null });
    } catch (error) {
      undecided = error;
    }
    expect(invalidGraph.code).toBe('ERR_GRAPH_INVALID');
    expect(undecided.code).toBe('ERR_DANGLING_POLICY_UNDECIDED');
    expect(() => computePageRank(threePageExample(), { dampingFactor: 1 })).toThrowError(RangeError);
  });
});

describe('ranking', () => {
  it('orders by score and breaks ties by node id', () => {
    const ranking = createRanking(['b', 'a', 'c'], [0.4, 0.4, 0.2]);
    expect(ranking).toEqual([
      { nodeId: 'a', index: 1, score: 0.4, rank: 1 },
      { nodeId: 'b', index: 0, score: 0.4, rank: 2 },
      { nodeId: 'c', index: 2, score: 0.2, rank: 3 },
    ]);
  });

  it('covers every page with unique consecutive ranks', () => {
    const ranking = createRanking(['a', 'b', 'c', 'd'], [0.1, 0.4, 0.4, 0.1]);
    expect(ranking.map((entry) => entry.rank)).toEqual([1, 2, 3, 4]);
    expect(new Set(ranking.map((entry) => entry.nodeId)).size).toBe(4);
  });

  it('compares rank and score movement', () => {
    const before = createRanking(['a', 'b'], [0.6, 0.4]);
    const after = createRanking(['a', 'b'], [0.4, 0.6]);
    const changes = compareRankings(before, after);
    expect(changes.map((entry) => [entry.nodeId, entry.previousRank, entry.currentRank])).toEqual([
      ['b', 2, 1],
      ['a', 1, 2],
    ]);
    expect(changes[0].rankDelta).toBe(1);
    expect(changes[1].rankDelta).toBe(-1);
    expect(changes[0].scoreDelta).toBeCloseTo(0.2, 12);
    expect(changes[1].scoreDelta).toBeCloseTo(-0.2, 12);
  });

  it('rejects mismatched node sets and lengths', () => {
    expect(() => createRanking(['a'], [0.5, 0.5])).toThrowError(/has 1 entries/);
    const before = createRanking(['a', 'b'], [0.5, 0.5]);
    const after = createRanking(['a', 'c'], [0.5, 0.5]);
    let caught;
    try {
      compareRankings(before, after);
    } catch (error) {
      caught = error;
    }
    expect(caught.code).toBe('ERR_NODE_SET_MISMATCH');
  });
});

describe('step-wise run driver', () => {
  it('performs exactly one real iteration per call', () => {
    const run = createIterationRun(threePageExample());
    expect(run.current()).toEqual([1 / 3, 1 / 3, 1 / 3]);
    const first = run.next();
    expect(first.iterationCount).toBe(1);
    expect(first.vector[1]).toBeCloseTo(0.19166666666666668, 12);
    expect(run.history()).toHaveLength(2);
    expect(run.distances()[1]).toBeCloseTo(0.2833333333333333, 12);
    expect(run.isFinished()).toBe(false);
  });

  it('stops at the same criterion as the full engine', () => {
    const graph = threePageExample();
    const run = createIterationRun(graph);
    let frame = null;
    while (!run.isFinished()) {
      frame = run.next();
    }
    const full = computePageRank(graph);
    expect(frame.iterationCount).toBe(full.iterationCount);
    expect(frame.convergedBy).toBe(full.convergedBy);
    expect(frame.vector).toEqual(full.scores);
    expect(run.next().iterationCount).toBe(full.iterationCount);
  });

  it('resets to the initial frame', () => {
    const run = createIterationRun(threePageExample());
    run.next();
    run.next();
    run.reset();
    expect(run.current()).toEqual([1 / 3, 1 / 3, 1 / 3]);
    expect(run.isFinished()).toBe(false);
    expect(run.history()).toHaveLength(1);
  });

  it('ranks an intermediate vector with the same tie-break', () => {
    const ranking = rankScores(['a', 'b', 'c'], [0.2, 0.5, 0.3]);
    expect(ranking.map((entry) => entry.nodeId)).toEqual(['b', 'c', 'a']);
  });
});
