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
 * Largest iteration count accepted by {@link resolvePagerankOptions}.
 *
 * A browser tab cannot usefully run more iterations than this, and an
 * unbounded integer would let a typo freeze the page.
 *
 * @type {number}
 */
export const MAX_ALLOWED_ITERATIONS = 10000;

/**
 * L1 distance between consecutive PageRank vectors below which the iteration
 * is considered converged.
 *
 * @type {number}
 */
export const DEFAULT_TOLERANCE = 1e-9;

/**
 * The two supported stopping criteria. Both must remain available: the
 * educational UI shows the difference between a fixed limit and a tolerance.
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
 * The strategy is chosen in
 * `docs/decisions/0002-dangling-page-policy.md`: `uniform` redistribution. It
 * changes the transition matrix and therefore every published score, so it is
 * recorded as an accepted decision instead of an implementation detail.
 *
 * Only genuinely different strategies are listed. A "teleport" column filled
 * with the project's teleportation vector would be identical to `uniform`,
 * because that vector is `1/n` in this project, so it is not offered as a
 * separate choice.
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
]);

/**
 * Keys accepted by {@link resolvePagerankOptions}.
 *
 * @type {ReadonlyArray<string>}
 */
const OPTION_KEYS = Object.freeze([
  'dampingFactor',
  'maxIterations',
  'tolerance',
  'convergenceMode',
  'danglingPolicy',
]);

/**
 * The dangling-page strategy accepted in ADR 0002.
 *
 * Kept as a named constant so the app, the experiment service and the tests
 * cannot drift apart.
 *
 * @type {string}
 */
export const DEFAULT_DANGLING_POLICY = 'uniform';

/**
 * Default options passed to the PageRank engine.
 *
 * `danglingPolicy` is `uniform`, the strategy accepted in ADR 0002. Callers may
 * still pass `null` explicitly, in which case `assertDanglingPolicyDecided`
 * refuses to run rather than guessing a policy.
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
  danglingPolicy: DEFAULT_DANGLING_POLICY,
});

/**
 * Merges caller overrides into the default PageRank options.
 *
 * Only the five documented keys are copied into the result. Unknown keys are
 * rejected instead of being spread through silently, so a typo such as
 * `damping: 0.5` cannot produce a validated-looking object that ignores the
 * value. A key set to `undefined` is treated as absent, which lets callers pass
 * a partially filled form object safely.
 *
 * This performs configuration merging only; it does not run any mathematics.
 *
 * @param {object} [overrides] - Partial option set.
 * @param {number} [overrides.dampingFactor] - Must satisfy 0 <= d < 1.
 * @param {number} [overrides.maxIterations] - Integer in [1, {@link MAX_ALLOWED_ITERATIONS}].
 * @param {number} [overrides.tolerance] - Number in (0, 1). L1 distances are at
 *   most 2, so a larger tolerance would "converge" before the first check.
 * @param {string} [overrides.convergenceMode] - One of {@link CONVERGENCE_MODE} values.
 * @param {string|null} [overrides.danglingPolicy] - One of {@link DANGLING_POLICY_OPTIONS} ids.
 * @returns {Readonly<object>} A complete, frozen option set.
 *
 * @throws {RangeError} If a value is outside its documented range.
 * @throws {TypeError} If a value has the wrong type, an unknown option key is
 *   present, or an unknown mode/policy is requested.
 */
export function resolvePagerankOptions(overrides = {}) {
  if (overrides === null || typeof overrides !== 'object' || Array.isArray(overrides)) {
    throw new TypeError('PageRank options must be a plain object.');
  }

  for (const key of Object.keys(overrides)) {
    if (!OPTION_KEYS.includes(key)) {
      throw new TypeError(`Unknown PageRank option: ${key}.`);
    }
  }

  const options = { ...PAGERANK_DEFAULTS };
  for (const key of OPTION_KEYS) {
    if (overrides[key] !== undefined) {
      options[key] = overrides[key];
    }
  }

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
  if (options.maxIterations > MAX_ALLOWED_ITERATIONS) {
    throw new RangeError(`maxIterations must not exceed ${MAX_ALLOWED_ITERATIONS}.`);
  }
  if (typeof options.tolerance !== 'number') {
    throw new TypeError('tolerance must be a number.');
  }
  if (!(options.tolerance > 0 && options.tolerance < 1)) {
    throw new RangeError('tolerance must be in the interval (0, 1).');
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
