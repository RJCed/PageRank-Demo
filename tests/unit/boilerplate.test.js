import { describe, expect, it } from 'vitest';

import {
  DEFAULT_DAMPING_FACTOR,
  PAGERANK_DEFAULTS,
  resolvePagerankOptions,
} from '../../src/config/pagerank-config.js';
import { assertDanglingPolicyDecided } from '../../src/math/pagerank/dangling-pages.js';
import { buildAdjacencyMatrix } from '../../src/math/matrices/adjacency-matrix.js';
import { buildTransitionMatrix } from '../../src/math/matrices/transition-matrix.js';
import { multiplyMatrixVector } from '../../src/math/operations/matrix-vector-multiplication.js';
import { pagerankStep } from '../../src/math/pagerank/iteration.js';
import { computePageRank } from '../../src/math/pagerank/pagerank-engine.js';
import { createGraph, getNodeIds } from '../../src/domain/graph/graph-model.js';
import { validateGraph } from '../../src/domain/graph/graph-validation.js';
import { createExperiment } from '../../src/domain/experiments/experiment-model.js';
import { compareExperiments } from '../../src/services/experiment-service.js';
import { createAppState } from '../../src/app/app-state.js';

describe('configuration', () => {
  it('fixes the damping factor at 0.85', () => {
    expect(DEFAULT_DAMPING_FACTOR).toBe(0.85);
    expect(PAGERANK_DEFAULTS.dampingFactor).toBe(0.85);
  });

  it('leaves the dangling-page policy undecided', () => {
    expect(PAGERANK_DEFAULTS.danglingPolicy).toBeNull();
    expect(() => assertDanglingPolicyDecided(PAGERANK_DEFAULTS)).toThrowError(
      /Dangling-page policy is not decided/,
    );
  });

  it('accepts a decided policy and rejects unknown ones', () => {
    expect(assertDanglingPolicyDecided({ danglingPolicy: 'uniform' })).toBe(true);
    expect(() => resolvePagerankOptions({ danglingPolicy: 'invented' })).toThrowError(TypeError);
  });

  it('merges overrides without mutating the defaults', () => {
    const options = resolvePagerankOptions({ dampingFactor: 0.5, maxIterations: 10 });
    expect(options.dampingFactor).toBe(0.5);
    expect(options.maxIterations).toBe(10);
    expect(options.tolerance).toBe(PAGERANK_DEFAULTS.tolerance);
    expect(PAGERANK_DEFAULTS.dampingFactor).toBe(0.85);
    expect(Object.isFrozen(options)).toBe(true);
  });

  it('distinguishes wrong types from out-of-range values', () => {
    expect(() => resolvePagerankOptions({ dampingFactor: '0.85' })).toThrowError(TypeError);
    expect(() => resolvePagerankOptions({ maxIterations: '10' })).toThrowError(TypeError);
    expect(() => resolvePagerankOptions({ tolerance: null })).toThrowError(TypeError);
  });

  it('rejects out-of-range options', () => {
    expect(() => resolvePagerankOptions({ dampingFactor: 1 })).toThrowError(RangeError);
    expect(() => resolvePagerankOptions({ maxIterations: 0 })).toThrowError(RangeError);
    expect(() => resolvePagerankOptions({ tolerance: 0 })).toThrowError(RangeError);
    expect(() => resolvePagerankOptions({ convergenceMode: 'guess' })).toThrowError(TypeError);
  });
});

describe('math engine interfaces', () => {
  const placeholders = [
    ['buildAdjacencyMatrix', () => buildAdjacencyMatrix(null, [])],
    ['buildTransitionMatrix', () => buildTransitionMatrix(null, [], {})],
    ['multiplyMatrixVector', () => multiplyMatrixVector([], [])],
    ['pagerankStep', () => pagerankStep([], [], {})],
    ['computePageRank', () => computePageRank(null)],
    ['createGraph', () => createGraph([], [])],
    ['getNodeIds', () => getNodeIds(null)],
    ['validateGraph', () => validateGraph(null)],
    ['createExperiment', () => createExperiment({})],
    ['compareExperiments', () => compareExperiments([])],
  ];

  it.each(placeholders)('%s fails loudly instead of returning a fake value', (name, call) => {
    let caught;
    try {
      call();
    } catch (error) {
      caught = error;
    }
    expect(caught, `${name} should throw`).toBeDefined();
    expect(caught.code, `${name} error code`).toBe('ERR_NOT_IMPLEMENTED');
    expect(caught.message, `${name} message`).toMatch(/^Not implemented: /);
  });
});

describe('application state', () => {
  it('starts empty so no invented data is displayed', () => {
    const state = createAppState();
    expect(state.getState().graph).toBeNull();
    expect(state.getState().experiments).toEqual([]);
    expect(state.getState().status).toBe('boilerplate');
  });

  it('notifies subscribers and allows unsubscribing', () => {
    const state = createAppState();
    const seen = [];
    const unsubscribe = state.subscribe((current) => seen.push(current.iterationIndex));

    state.update({ iterationIndex: 1 });
    state.update({ iterationIndex: 2 });
    unsubscribe();
    state.update({ iterationIndex: 3 });

    expect(seen).toEqual([1, 2]);
  });

  it('rejects a non-function subscriber', () => {
    expect(() => createAppState().subscribe('nope')).toThrowError(TypeError);
  });
});
