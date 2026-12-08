/**
 * Dangling pages: webpages without outgoing hyperlinks.
 *
 * A dangling page leaves its transition-matrix column undefined: the column
 * would have to sum to 1 with no outgoing link, and it acts as a "sink" that
 * drains probability during the iteration. `buildTransitionMatrix` therefore
 * leaves such a column all zeros, and this module is the only place that repairs
 * it.
 *
 * DELIBERATE OPEN DECISION: the strategy is not chosen yet. The two candidate
 * strategies that actually differ are listed in `DANGLING_POLICY_OPTIONS` in
 * `src/config/pagerank-config.js`; the trade-offs are recorded in
 * `docs/decisions/0002-dangling-page-policy.md`. The engine guard
 * `assertDanglingPolicyDecided` throws `ERR_DANGLING_POLICY_UNDECIDED` while the
 * policy is `null`, so the decision cannot be skipped accidentally.
 *
 * @module math/pagerank/dangling-pages
 */

import { DANGLING_POLICY_OPTIONS } from '../../config/pagerank-config.js';
import { notImplemented } from '../../utils/not-implemented.js';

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
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 4, after the policy decision.
 */
export function findDanglingNodes(graph, nodeIds) {
  throw notImplemented('findDanglingNodes');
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
 * @throws {RangeError} If an index is outside the matrix.
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 4, after the policy decision.
 */
export function applyDanglingPolicy(transitionMatrix, danglingIndices, options) {
  throw notImplemented('applyDanglingPolicy');
}

/**
 * Guard that fails fast while the dangling-page policy is still undecided.
 *
 * This guard is implemented (it contains no mathematics) so the decision cannot
 * be forgotten: any engine entry point calls it before doing work.
 *
 * @param {object} options - PageRank options.
 * @param {string|null|undefined} options.danglingPolicy - Selected strategy id.
 * @returns {true} True when a policy is selected.
 *
 * @throws {Error} With `code === 'ERR_DANGLING_POLICY_UNDECIDED'` when no policy
 *   is selected, with a message pointing at the ADR.
 * @throws {TypeError} If `options` is not an object, or if the policy is a value
 *   that is not in `DANGLING_POLICY_OPTIONS` (for example the removed
 *   `"teleport"` option).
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
