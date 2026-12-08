import { describe, expect, it } from 'vitest';

import {
  assertProbabilityVector,
  createUniformVector,
  normalizeVector,
} from '../../../src/math/vectors/probability-vector.js';

describe('uniform probability vectors', () => {
  it('creates equal entries that sum to one', () => {
    const vector = createUniformVector(4);
    expect(vector).toEqual([0.25, 0.25, 0.25, 0.25]);
    expect(vector.reduce((sum, value) => sum + value, 0)).toBeCloseTo(1, 12);
  });

  it('rejects non-positive and non-integer sizes', () => {
    expect(() => createUniformVector(0)).toThrowError(RangeError);
    expect(() => createUniformVector(-1)).toThrowError(RangeError);
    expect(() => createUniformVector(2.5)).toThrowError(RangeError);
  });
});

describe('normalisation', () => {
  it('rescales without mutating the input', () => {
    const input = [2, 2];
    expect(normalizeVector(input)).toEqual([0.5, 0.5]);
    expect(input).toEqual([2, 2]);
  });

  it('rejects negative entries and a zero sum', () => {
    expect(() => normalizeVector([1, -1])).toThrowError(RangeError);
    expect(() => normalizeVector([0, 0])).toThrowError(RangeError);
  });

  it('rejects non-numeric entries', () => {
    expect(() => normalizeVector([1, '2'])).toThrowError(TypeError);
    expect(() => normalizeVector([])).toThrowError(TypeError);
  });
});

describe('probability-vector invariant', () => {
  it('accepts a valid vector and the default tolerance', () => {
    expect(assertProbabilityVector([0.5, 0.5])).toBe(true);
    expect(assertProbabilityVector([0.4, 0.6])).toBe(true);
  });

  it('rejects negative entries and a sum outside tolerance', () => {
    let negative;
    let wrongSum;
    try {
      assertProbabilityVector([1.1, -0.1]);
    } catch (error) {
      negative = error;
    }
    try {
      assertProbabilityVector([0.5, 0.5000001]);
    } catch (error) {
      wrongSum = error;
    }
    expect(negative.code).toBe('ERR_INVALID_VECTOR');
    expect(wrongSum.code).toBe('ERR_INVALID_VECTOR');
  });

  it('rejects malformed arrays and epsilon values', () => {
    expect(() => assertProbabilityVector(null)).toThrowError(TypeError);
    expect(() => assertProbabilityVector([0.5, '0.5'])).toThrowError(TypeError);
    expect(() => assertProbabilityVector([0.5, 0.5], -1)).toThrowError(RangeError);
  });
});
