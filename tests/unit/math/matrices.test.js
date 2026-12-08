import { describe, expect, it } from 'vitest';

import { createGraph, getNodeIds } from '../../../src/domain/graph/graph-model.js';
import { buildAdjacencyMatrix } from '../../../src/math/matrices/adjacency-matrix.js';
import {
  buildTransitionMatrix,
  columnSums,
  isColumnStochastic,
} from '../../../src/math/matrices/transition-matrix.js';
import { assertNodeOrder, createZeroMatrix } from '../../../src/math/matrices/node-order.js';
import { multiplyMatrixVector } from '../../../src/math/operations/matrix-vector-multiplication.js';
import { applyDanglingPolicy, findDanglingNodes } from '../../../src/math/pagerank/dangling-pages.js';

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

describe('adjacency matrix', () => {
  it('uses target rows and source columns', () => {
    const graph = createGraph(
      [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
      [{ source: 'a', target: 'b' }],
    );
    expect(buildAdjacencyMatrix(graph, ['a', 'b'])).toEqual([
      [0, 0],
      [1, 0],
    ]);
  });

  it('produces the documented three-page matrix', () => {
    const graph = threePageExample();
    expect(buildAdjacencyMatrix(graph, getNodeIds(graph))).toEqual([
      [0, 0, 1],
      [1, 0, 0],
      [1, 1, 0],
    ]);
  });

  it('does not mutate its input', () => {
    const graph = threePageExample();
    const before = JSON.stringify(graph);
    buildAdjacencyMatrix(graph, getNodeIds(graph));
    expect(JSON.stringify(graph)).toBe(before);
  });
});

describe('transition matrix', () => {
  it('normalises each column by its outdegree', () => {
    const graph = threePageExample();
    expect(buildTransitionMatrix(graph, getNodeIds(graph))).toEqual([
      [0, 0, 1],
      [0.5, 0, 0],
      [0.5, 1, 0],
    ]);
  });

  it('leaves a dangling column all zeros and reports the raw matrix as not stochastic', () => {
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
    const ids = getNodeIds(graph);
    const matrix = buildTransitionMatrix(graph, ids);
    expect(matrix).toEqual([
      [0, 0, 1],
      [1 / 2, 0, 0],
      [1 / 2, 0, 0],
    ]);
    expect(isColumnStochastic(matrix)).toBe(false);
    expect(columnSums(matrix)).toEqual([1, 0, 1]);
  });

  it('is column-stochastic after the uniform dangling policy', () => {
    const graph = createGraph(
      [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
        { id: 'c', label: 'C' },
      ],
      [{ source: 'a', target: 'b' }],
    );
    const ids = getNodeIds(graph);
    const raw = buildTransitionMatrix(graph, ids);
    const dangling = findDanglingNodes(graph, ids);
    const resolved = applyDanglingPolicy(raw, dangling, { danglingPolicy: 'uniform' });

    expect(dangling).toEqual([1, 2]);
    expect(isColumnStochastic(resolved)).toBe(true);
    expect(columnSums(resolved)).toEqual([1, 1, 1]);
    expect(resolved[0][1]).toBeCloseTo(1 / 3, 12);
    expect(resolved[1][1]).toBeCloseTo(1 / 3, 12);
    expect(resolved[2][1]).toBeCloseTo(1 / 3, 12);
    expect(raw[0][1]).toBe(0);
  });

  it('detects negative entries and non-square matrices', () => {
    expect(isColumnStochastic([[1, 0], [-0.5, 1]])).toBe(false);
    let caught;
    try {
      isColumnStochastic([[1, 0, 0], [0, 1, 0]]);
    } catch (error) {
      caught = error;
    }
    expect(caught.code).toBe('ERR_DIMENSION_MISMATCH');
  });

  it('rejects non-numeric entries', () => {
    expect(() => isColumnStochastic([[1, '0'], [0, 1]])).toThrowError(TypeError);
    expect(() => columnSums([[1, 0], [0]])).toThrowError(TypeError);
  });
});

describe('node order', () => {
  it('requires the canonical graph order', () => {
    const graph = threePageExample();
    expect(() => assertNodeOrder(graph, ['b', 'a', 'c'])).toThrowError(RangeError);
    expect(() => assertNodeOrder(graph, ['a', 'b'])).toThrowError(RangeError);
    expect(() => assertNodeOrder(graph, ['a', 'a', 'c'])).toThrowError(TypeError);
    expect(assertNodeOrder(graph, ['a', 'b', 'c'])).toEqual(['a', 'b', 'c']);
  });

  it('rejects edges that point outside the order', () => {
    const graph = {
      nodes: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
      edges: [{ source: 'a', target: 'missing' }],
    };
    let caught;
    try {
      assertNodeOrder(graph, ['a', 'b']);
    } catch (error) {
      caught = error;
    }
    expect(caught.code).toBe('ERR_UNKNOWN_NODE');
  });

  it('creates a zero matrix and rejects invalid sizes', () => {
    expect(createZeroMatrix(2)).toEqual([[0, 0], [0, 0]]);
    expect(() => createZeroMatrix(0)).toThrowError(RangeError);
    expect(() => createZeroMatrix(1.5)).toThrowError(RangeError);
  });
});

describe('matrix-vector multiplication', () => {
  it('multiplies M by a column vector', () => {
    const matrix = [
      [0, 0, 1],
      [0.5, 0, 0],
      [0.5, 1, 0],
    ];
    expect(multiplyMatrixVector(matrix, [1 / 3, 1 / 3, 1 / 3])).toEqual([
      1 / 3,
      1 / 6,
      1 / 2,
    ]);
  });

  it('does not mutate the matrix or the vector', () => {
    const matrix = [
      [0.5, 0],
      [0.5, 1],
    ];
    const vector = [0.4, 0.6];
    const result = multiplyMatrixVector(matrix, vector);
    expect(matrix).toEqual([
      [0.5, 0],
      [0.5, 1],
    ]);
    expect(vector).toEqual([0.4, 0.6]);
    expect(result).toEqual([0.2, 0.8]);
  });

  it('throws an explicit dimension error for incompatible sizes', () => {
    expect(() => multiplyMatrixVector([[1, 0], [0, 1]], [1, 0, 0])).toThrowError(
      /vector length/,
    );
    expect(() => multiplyMatrixVector([[1, 0, 0], [0, 1, 0]], [1, 0, 0])).toThrowError(
      /square matrix/,
    );
    expect(() => multiplyMatrixVector([[1], [0]], [1])).toThrowError(/square matrix/);
  });

  it('rejects ragged or non-numeric matrices', () => {
    expect(() => multiplyMatrixVector([[1, 0], [0]], [1, 1])).toThrowError(TypeError);
    expect(() => multiplyMatrixVector([[1, '0'], [0, 1]], [1, 1])).toThrowError(TypeError);
  });
});
