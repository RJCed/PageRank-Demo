/**
 * Central configuration for the PageRank engine.
 *
 * This module is the single source of truth for the damping factor, the
 * iteration limits and the convergence criteria. Nothing downstream may
 * hard-code these numbers.
 *
 * @module config/pagerank-config
 */

/**
 * Damping factor `d` of the PageRank formula.
 *
 * Interpreted as: with probability 0.85 the random surfer follows a hyperlink,
 * with probability 0.15 they teleport to a page drawn from the teleportation
 * vector. Configurable in later phases; fixed at 0.85 for the initial scope.
 *
 * @type {number}
 */
export const DEFAULT_DAMPING_FACTOR = 0.85;

/**
 * Upper bound on the number of PageRank iterations when using a fixed
 * iteration limit, and a hard safety cap when using a tolerance.
 *
 * @type {number}
 */
export const DEFAULT_MAX_ITERATIONS = 100;

/**
 * L1 distance between consecutive PageRank vectors below which the iteration
 * is considered converged.
 *
 * @type {number}
 */
export const DEFAULT_TOLERANCE = 1e-9;

/**
 * The two supported stopping criteria. Both must remain available: the
 * educational UI shows divergence between a fixed limit and a tolerance.
 *
 * @type {Readonly<{ ITERATIONS: 'iterations', TOLERANCE: 'tolerance' }>}
 */
export const CONVERGENCE_MODE = Object.freeze({
  ITERATIONS: 'iterations',
  TOLERANCE: 'tolerance',
});

/**
 * Candidate strategies for dangling pages (pages without outgoing links).
 *
 * The strategy is NOT chosen yet. Choosing one changes the transition matrix
 * and therefore every published score, so it is recorded as a decision to make
 * before phase 4 of the roadmap. See `docs/decisions/0002-dangling-page-policy.md`.
 *
 * @type {ReadonlyArray<Readonly<{ id: string, label: string, summary: string }>>}
 */
export const DANGLING_POLICY_OPTIONS = Object.freeze([
  Object.freeze({
    id: 'uniform',
    label: 'Redistribute uniformly',
    summary:
      'A dangling page links to every page with equal probability, so its column becomes 1/n.',
  }),
  Object.freeze({
    id: 'self-link',
    label: 'Link to itself',
    summary: 'A dangling page keeps the surfer on the page, so its column becomes a unit vector.',
  }),
  Object.freeze({
    id: 'teleport',
    label: 'Teleport',
    summary:
      'Dangling columns are replaced by the teleportation vector, which is the classical Google matrix treatment.',
  }),
]);

/**
 * Default options passed to the PageRank engine.
 *
 * `danglingPolicy` is intentionally `null`: the interface refuses to run until
 * the strategy is decided, which keeps an undocumented mathematical choice out
 * of the codebase.
 *
 * @type {Readonly<{
 *   dampingFactor: number,
 *   maxIterations: number,
 *   tolerance: number,
 *   convergenceMode: string,
 *   danglingPolicy: string|null
 * }>}
 */
export const PAGERANK_DEFAULTS = Object.freeze({
  dampingFactor: DEFAULT_DAMPING_FACTOR,
  maxIterations: DEFAULT_MAX_ITERATIONS,
  tolerance: DEFAULT_TOLERANCE,
  convergenceMode: CONVERGENCE_MODE.TOLERANCE,
  danglingPolicy: null,
});

/**
 * Merges caller overrides into the default PageRank options.
 *
 * This performs configuration merging only; it does not run any mathematics.
 *
 * @param {object} [overrides] - Partial option set.
 * @param {number} [overrides.dampingFactor] - Must satisfy 0 <= d < 1.
 * @param {number} [overrides.maxIterations] - Positive integer.
 * @param {number} [overrides.tolerance] - Positive number.
 * @param {string} [overrides.convergenceMode] - One of {@link CONVERGENCE_MODE} values.
 * @param {string|null} [overrides.danglingPolicy] - One of {@link DANGLING_POLICY_OPTIONS} ids.
 * @returns {Readonly<object>} A complete, frozen option set.
 *
 * @throws {RangeError} If a value is outside its documented range.
 * @throws {TypeError} If a value has the wrong type or an unknown mode.
 */
export function resolvePagerankOptions(overrides = {}) {
  const options = { ...PAGERANK_DEFAULTS, ...overrides };

  if (typeof options.dampingFactor !== 'number') {
    throw new TypeError('dampingFactor must be a number.');
  }
  if (!(options.dampingFactor >= 0 && options.dampingFactor < 1)) {
    throw new RangeError('dampingFactor must be in the interval [0, 1).');
  }
  if (typeof options.maxIterations !== 'number') {
    throw new TypeError('maxIterations must be a number.');
  }
  if (!Number.isInteger(options.maxIterations) || options.maxIterations < 1) {
    throw new RangeError('maxIterations must be a positive integer.');
  }
  if (typeof options.tolerance !== 'number') {
    throw new TypeError('tolerance must be a number.');
  }
  if (!(options.tolerance > 0)) {
    throw new RangeError('tolerance must be a positive number.');
  }
  if (!Object.values(CONVERGENCE_MODE).includes(options.convergenceMode)) {
    throw new TypeError(`Unknown convergenceMode: ${String(options.convergenceMode)}.`);
  }
  if (options.danglingPolicy !== null) {
    const known = DANGLING_POLICY_OPTIONS.some((option) => option.id === options.danglingPolicy);
    if (!known) {
      throw new TypeError(`Unknown danglingPolicy: ${String(options.danglingPolicy)}.`);
    }
  }

  return Object.freeze(options);
}
