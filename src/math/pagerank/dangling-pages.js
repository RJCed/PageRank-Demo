/**
 * Dangling pages: webpages without outgoing hyperlinks.
 *
 * A dangling page leaves its transition-matrix column undefined: the column
 * would have to sum to 1 with no outgoing link, and it acts as a "sink" that
 * drains probability during the iteration. `buildTransitionMatrix` therefore
 * leaves such a column all zeros, and this module is the only place that repairs
 * it.
 *
 * Policy: **uniform redistribution**. A dangling page behaves as if it linked
 * to every page with equal probability, so its column becomes `1/n`. The
 * decision is recorded in `docs/decisions/0002-dangling-page-policy.md`.
 * `applyDanglingPolicy` still reads the policy from its options instead of
 * hard-coding it, and `assertDanglingPolicyDecided` refuses a missing policy.
 *
 * @module math/pagerank/dangling-pages
 */

import { DANGLING_POLICY_OPTIONS } from '../../config/pagerank-config.js';
import { assertNodeOrder } from '../matrices/node-order.js';
import { assertSquareMatrix } from '../matrices/matrix-shape.js';

/**
 * Finds the dangling pages of a graph.
 *
 * A page is dangling when it has no outgoing hyperlink. Self-links count as
 * outgoing links, so a page that only links to itself is not dangling.
 *
 * @param {import('../../domain/graph/graph-model.js').WebGraph} graph - Graph to inspect.
 * @param {string[]} nodeIds - Canonical node order used to report indices.
 * @returns {number[]} Indices (not ids) of dangling pages, ascending.
 *
 * @throws {TypeError} If `nodeIds` is not an array of unique strings.
 * @throws {RangeError} If `nodeIds` does not describe exactly the graph's nodes.
 */
export function findDanglingNodes(graph, nodeIds) {
  assertNodeOrder(graph, nodeIds);
  const hasOutgoing = new Set(graph.edges.map((edge) => edge.source));
  const dangling = [];

  for (const [index, id] of nodeIds.entries()) {
    if (!hasOutgoing.has(id)) {
      dangling.push(index);
    }
  }

  return dangling;
}

/**
 * Applies the chosen dangling-page policy to a raw transition matrix.
 *
 * The input is the matrix returned by `buildTransitionMatrix`: dangling columns
 * are all zeros and the matrix is not yet column-stochastic. The output is a new
 * matrix in which every column sums to 1. Non-dangling columns are copied
 * unchanged, and the input is never mutated, so the caller can show both the raw
 * and the repaired matrix side by side.
 *
 * @param {number[][]} transitionMatrix - Raw matrix whose dangling columns are
 *   all zeros.
 * @param {number[]} danglingIndices - Indices returned by
 *   {@link findDanglingNodes}.
 * @param {object} options - Policy options.
 * @param {string} options.danglingPolicy - One of the ids in
 *   `DANGLING_POLICY_OPTIONS`.
 * @returns {number[][]} New matrix in which every column sums to 1.
 *
 * @throws {Error} `ERR_DANGLING_POLICY_UNDECIDED` when
 *   `options.danglingPolicy` is missing or `null`.
 * @throws {TypeError} If the matrix is not numeric or an index is not an integer.
 * @throws {RangeError} If an index is outside the matrix or points at a column
 *   that is not dangling.
 * @throws {Error} With `code === 'ERR_DIMENSION_MISMATCH'` if the matrix is not
 *   square.
 */
export function applyDanglingPolicy(transitionMatrix, danglingIndices, options) {
  assertDanglingPolicyDecided(options);
  const { rows, columns } = assertSquareMatrix(transitionMatrix);

  if (!Array.isArray(danglingIndices)) {
    throw new TypeError('danglingIndices must be an array of integers.');
  }
  if (danglingIndices.some((index) => !Number.isInteger(index))) {
    throw new TypeError('Every dangling index must be an integer.');
  }
  if (new Set(danglingIndices).size !== danglingIndices.length) {
    throw new RangeError('danglingIndices must not contain duplicates.');
  }

  const repaired = transitionMatrix.map((row) => [...row]);

  for (const index of danglingIndices) {
    if (index < 0 || index >= columns) {
      throw new RangeError(`Dangling index ${index} is outside the matrix.`);
    }
    let columnSum = 0;
    for (let row = 0; row < rows; row += 1) {
      columnSum += transitionMatrix[row][index];
    }
    if (Math.abs(columnSum) > 1e-12) {
      const error = new RangeError(
        `Column ${index} is not dangling (sum ${columnSum}); the policy must only repair zero columns.`,
      );
      error.code = 'ERR_NOT_DANGLING_COLUMN';
      throw error;
    }

    if (options.danglingPolicy === 'uniform') {
      for (let row = 0; row < rows; row += 1) {
        repaired[row][index] = 1 / rows;
      }
    } else if (options.danglingPolicy === 'self-link') {
      repaired[index][index] = 1;
    }
  }

  return repaired;
}

/**
 * Guard that requires an explicit dangling-page policy.
 *
 * The app sets `uniform` explicitly in its resolved options (ADR 0002). The
 * guard remains so a caller cannot silently run the engine without a documented
 * choice.
 *
 * @param {object} options - PageRank options.
 * @param {string|null|undefined} options.danglingPolicy - Selected strategy id.
 * @returns {true} True when a policy is selected.
 *
 * @throws {Error} With `code === 'ERR_DANGLING_POLICY_UNDECIDED'` when no policy
 *   is selected, with a message pointing at the ADR.
 * @throws {TypeError} If `options` is not an object, or if the policy is a value
 *   that is not in `DANGLING_POLICY_OPTIONS`.
 */
export function assertDanglingPolicyDecided(options) {
  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError('assertDanglingPolicyDecided expects an options object.');
  }
  if (options.danglingPolicy === null || options.danglingPolicy === undefined) {
    const error = new Error(
      'Dangling-page policy is not decided. Choose one of DANGLING_POLICY_OPTIONS ' +
        'and set `danglingPolicy` before running the engine; see ' +
        'docs/decisions/0002-dangling-page-policy.md.',
    );
    error.code = 'ERR_DANGLING_POLICY_UNDECIDED';
    throw error;
  }

  const known = DANGLING_POLICY_OPTIONS.some((option) => option.id === options.danglingPolicy);
  if (!known) {
    throw new TypeError(`Unknown danglingPolicy: ${String(options.danglingPolicy)}.`);
  }

  return true;
}
