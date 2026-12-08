import { describe, expect, it, vi } from 'vitest';

import {
  DEFAULT_DAMPING_FACTOR,
  DEFAULT_DANGLING_POLICY,
  PAGERANK_DEFAULTS,
  resolvePagerankOptions,
} from '../../src/config/pagerank-config.js';
import { assertDanglingPolicyDecided } from '../../src/math/pagerank/dangling-pages.js';
import { INITIAL_STATE, createAppState } from '../../src/app/app-state.js';

describe('configuration', () => {
  it('defaults the damping factor to 0.85', () => {
    expect(DEFAULT_DAMPING_FACTOR).toBe(0.85);
    expect(PAGERANK_DEFAULTS.dampingFactor).toBe(0.85);
  });

  it('selects the accepted uniform dangling-page policy by default', () => {
    expect(DEFAULT_DANGLING_POLICY).toBe('uniform');
    expect(PAGERANK_DEFAULTS.danglingPolicy).toBe('uniform');
    expect(assertDanglingPolicyDecided(PAGERANK_DEFAULTS)).toBe(true);
    expect(() => assertDanglingPolicyDecided({ danglingPolicy: null })).toThrowError(
      /not decided/,
    );
  });

  it('accepts a decided policy and rejects unknown ones', () => {
    expect(assertDanglingPolicyDecided({ danglingPolicy: 'uniform' })).toBe(true);
    expect(assertDanglingPolicyDecided({ danglingPolicy: 'self-link' })).toBe(true);
    expect(() => assertDanglingPolicyDecided({ danglingPolicy: 'teleport' })).toThrowError(
      TypeError,
    );
    expect(() => assertDanglingPolicyDecided('uniform')).toThrowError(TypeError);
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
    expect(() => resolvePagerankOptions({ dampingFactor: 1 })).toThrowError(RangeError);
    expect(() => resolvePagerankOptions({ maxIterations: 0 })).toThrowError(RangeError);
    expect(() => resolvePagerankOptions({ maxIterations: 10001 })).toThrowError(RangeError);
    expect(() => resolvePagerankOptions({ tolerance: 0 })).toThrowError(RangeError);
    expect(() => resolvePagerankOptions({ tolerance: 2 })).toThrowError(RangeError);
    expect(() => resolvePagerankOptions({ convergenceMode: 'guess' })).toThrowError(TypeError);
  });

  it('rejects unknown option keys instead of spreading them through', () => {
    expect(() => resolvePagerankOptions({ damping: 0.5 })).toThrowError(TypeError);
    expect(() => resolvePagerankOptions(null)).toThrowError(TypeError);
  });

  it('treats undefined as absent, so a partial form object is safe', () => {
    const options = resolvePagerankOptions({ dampingFactor: undefined });
    expect(options.dampingFactor).toBe(PAGERANK_DEFAULTS.dampingFactor);
    expect(options.danglingPolicy).toBe('uniform');
  });
});

describe('application state', () => {
  it('starts without a graph or invented data', () => {
    const state = createAppState();
    expect(state.getState().graph).toBeNull();
    expect(state.getState().experiments).toEqual([]);
    expect(state.getState().status).toBe('ready');
    expect(state.getState().currentVector).toBeNull();
    expect(state.getState().scores).toBeNull();
    expect(state.getState().matrixView).toBeNull();
  });

  it('gives every store its own arrays and freezes its snapshots', () => {
    const first = createAppState();
    const second = createAppState();

    expect(first.getState().experiments).not.toBe(second.getState().experiments);
    expect(first.getState().experiments).not.toBe(INITIAL_STATE.experiments);
    expect(Object.isFrozen(first.getState())).toBe(true);
    expect(Object.isFrozen(first.getState().experiments)).toBe(true);
    expect(() => first.getState().experiments.push({ id: 'leak' })).toThrowError(TypeError);

    const source = [0.5, 0.5];
    const third = createAppState({ currentVector: source });
    source[0] = 0.9;
    expect(third.getState().currentVector).toEqual([0.5, 0.5]);
  });

  it('deep-clones and deeply freezes nested state objects', () => {
    const graph = { nodes: [{ id: 'page-a', label: 'Page A' }], edges: [] };
    const matrixView = {
      nodeIds: ['page-a'],
      adjacency: [[0]],
      transition: [[0]],
      resolvedTransition: [[1]],
      danglingIndices: [0],
      options: { dampingFactor: 0.85 },
    };
    const state = createAppState({ graph, matrixView });

    expect(state.getState().graph).not.toBe(graph);
    expect(state.getState().matrixView).not.toBe(matrixView);
    expect(() => state.getState().graph.nodes.push({ id: 'page-b', label: 'Page B' })).toThrowError(
      TypeError,
    );
    expect(() => state.getState().matrixView.adjacency[0].push(1)).toThrowError(TypeError);

    graph.nodes[0].id = 'changed';
    expect(state.getState().graph.nodes[0].id).toBe('page-a');
  });

  it('rejects unknown state fields and malformed arrays', () => {
    expect(() => createAppState({ nonsense: true })).toThrowError(TypeError);
    expect(() => createAppState({ experiments: null })).toThrowError(TypeError);
    expect(() => createAppState().update({ nonsense: true })).toThrowError(TypeError);
    expect(() => createAppState().update({ experiments: null })).toThrowError(TypeError);
  });

  it('isolates a throwing listener so later listeners still run', () => {
    const state = createAppState();
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const seen = [];

    state.subscribe(() => {
      throw new Error('panel exploded');
    });
    state.subscribe((current) => seen.push(current.iterationIndex));

    expect(() => state.update({ iterationIndex: 4 })).not.toThrow();
    expect(seen).toEqual([4]);
    expect(errorSpy).toHaveBeenCalledOnce();

    errorSpy.mockRestore();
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

  it('ignores undefined patch fields and rejects non-object patches', () => {
    const state = createAppState();
    state.update({ iterationIndex: 2 });
    state.update({ iterationIndex: undefined });
    expect(state.getState().iterationIndex).toBe(2);
    expect(() => state.update(null)).toThrowError(TypeError);
  });
});
