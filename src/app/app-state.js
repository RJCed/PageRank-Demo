/**
 * Application state container.
 *
 * A deliberately small store: one plain object plus a listener set. It is the
 * only state shared by the controller and the panels, which keeps the
 * application free of global variables. It holds no mathematics and no DOM.
 *
 * Every snapshot is deep-cloned and deeply frozen. A panel therefore cannot
 * mutate official state by keeping a reference to `graph`, `experiments`,
 * `matrixView`, a score vector or a nested matrix. Every session gets its own
 * objects: the shallow `Object.freeze` on `INITIAL_STATE` protects the object,
 * not the arrays and objects it points at.
 *
 * @module app/app-state
 */

import { APP_CONFIG } from '../config/app-config.js';

/**
 * State shared by the controller and the panels.
 *
 * @typedef {object} AppState
 * @property {string} status - Lifecycle marker. `ready` once the app has loaded
 *   its experiments.
 * @property {import('../domain/graph/graph-model.js').WebGraph|null} graph -
 *   Currently displayed network, if any.
 * @property {import('../domain/experiments/experiment-model.js').Experiment[]} experiments -
 *   Experiments of the current session.
 * @property {string|null} activeExperimentId - Experiment shown in the panels.
 * @property {number} iterationIndex - Index into the displayed iteration history,
 *   starting at 0 for the initial vector.
 * @property {number[]|null} currentVector - Probability vector at
 *   `iterationIndex`, or `null` before a run starts. The simulation panel reads
 *   this; the `IterationRun` driver itself lives in the controller because it is
 *   behaviour, not state.
 * @property {number[]|null} scores - Scores of the displayed frame. Before a run
 *   starts this is `null`; after a run it is the final PageRank vector.
 * @property {Array<{nodeId: string, index: number, score: number, rank: number}>|null} ranking -
 *   Ranking of `scores`, or `null` before a run.
 * @property {number[][]|null} iterationHistory - One vector per iteration,
 *   including the initial uniform vector.
 * @property {number[]|null} distances - L1 distance per iteration; index 0 is 0.
 * @property {import('../services/pagerank-service.js').MatrixView|null} matrixView -
 *   Matrices for the mathematical details. The controller obtains this from the
 *   service; the panel never imports it.
 * @property {import('../services/experiment-service.js').ExperimentComparison|null} comparison -
 *   Latest baseline comparison, or `null` when not every experiment has results.
 * @property {string|null} error - Last error message shown to the user.
 * @property {string|null} selectedNodeId - Selected page, or `null`.
 * @property {{ source: string, target: string }|null} selectedEdge - Selected
 *   hyperlink, or `null`.
 * @property {boolean} connectionMode - True while the user is choosing a link
 *   source and target.
 * @property {string|null} connectionSourceId - Source page chosen in link mode.
 * @property {'idle'|'running'|'paused'|'converged'|'limit'|'stale'} simulationStatus -
 *   State of the PageRank playback.
 * @property {{ iterationCount: number, converged: boolean, convergedBy: string|null, finished: boolean, options: object }|null} resultMeta -
 *   Metadata for the displayed frame.
 * @property {object|null} pagerankOptions - Resolved options used for the next
 *   run. `null` until the controller initialises them.
 */

/**
 * Fields accepted by the store.
 *
 * @type {ReadonlyArray<string>}
 */
const STATE_KEYS = Object.freeze([
  'status',
  'graph',
  'experiments',
  'activeExperimentId',
  'iterationIndex',
  'currentVector',
  'scores',
  'ranking',
  'iterationHistory',
  'distances',
  'matrixView',
  'comparison',
  'error',
  'selectedNodeId',
  'selectedEdge',
  'connectionMode',
  'connectionSourceId',
  'simulationStatus',
  'resultMeta',
  'pagerankOptions',
]);

/**
 * State every session starts from. Derived values are empty until the
 * controller initialises the graph and runs the engine: the interface never
 * displays invented scores.
 *
 * Treat this object as a template, not as a value to share: `createAppState`
 * deep-clones it.
 *
 * @type {Readonly<AppState>}
 */
export const INITIAL_STATE = Object.freeze({
  status: APP_CONFIG.status,
  graph: null,
  experiments: Object.freeze([]),
  activeExperimentId: null,
  iterationIndex: 0,
  currentVector: null,
  scores: null,
  ranking: null,
  iterationHistory: null,
  distances: null,
  matrixView: null,
  comparison: null,
  error: null,
  selectedNodeId: null,
  selectedEdge: null,
  connectionMode: false,
  connectionSourceId: null,
  simulationStatus: 'idle',
  resultMeta: null,
  pagerankOptions: null,
});

/**
 * Recursively copies and freezes a plain value.
 *
 * State is plain data by contract: objects, arrays, strings, numbers, booleans
 * and null. Functions, class instances and cycles are not supported and are not
 * produced by any module that writes state.
 *
 * @template T
 * @param {T} value - Value to copy.
 * @returns {T} Deep copy whose objects and arrays are frozen.
 */
function cloneAndFreeze(value) {
  if (Array.isArray(value)) {
    return Object.freeze(value.map(cloneAndFreeze));
  }
  if (value !== null && typeof value === 'object') {
    const copy = {};
    for (const [key, child] of Object.entries(value)) {
      copy[key] = cloneAndFreeze(child);
    }
    return Object.freeze(copy);
  }
  return value;
}

/**
 * Rejects fields the store does not know.
 *
 * A typo in a patch should not become a silent extra state field, for the same
 * reason `resolvePagerankOptions` rejects unknown option keys.
 *
 * @param {object} value - Object whose own keys are checked.
 * @param {string} label - Name used in the error message.
 * @returns {void}
 * @throws {TypeError} If the value is not a plain object or has an unknown key.
 */
function assertPlainObjectWithKnownKeys(value, label) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(`${label} must be a plain object.`);
  }
  for (const key of Object.keys(value)) {
    if (!STATE_KEYS.includes(key)) {
      throw new TypeError(`${label} has an unknown field: ${key}.`);
    }
  }
}

/**
 * Checks the documented shape of a full state value.
 *
 * @param {AppState} value - Candidate state.
 * @returns {void}
 * @throws {TypeError} If a field has the wrong shape.
 */
function assertStateShape(value) {
  if (typeof value.status !== 'string') {
    throw new TypeError('status must be a string.');
  }
  if (!Array.isArray(value.experiments)) {
    throw new TypeError('experiments must be an array.');
  }
  if (!Number.isInteger(value.iterationIndex) || value.iterationIndex < 0) {
    throw new TypeError('iterationIndex must be a non-negative integer.');
  }
  for (const field of [
    'currentVector',
    'scores',
    'ranking',
    'iterationHistory',
    'distances',
  ]) {
    if (value[field] !== null && !Array.isArray(value[field])) {
      throw new TypeError(`${field} must be an array or null.`);
    }
  }
  for (const field of ['activeExperimentId', 'selectedNodeId', 'connectionSourceId']) {
    if (value[field] !== null && typeof value[field] !== 'string') {
      throw new TypeError(`${field} must be a string or null.`);
    }
  }
  for (const field of ['graph', 'matrixView', 'comparison', 'selectedEdge', 'resultMeta', 'pagerankOptions']) {
    if (value[field] !== null && (typeof value[field] !== 'object' || Array.isArray(value[field]))) {
      throw new TypeError(`${field} must be an object or null.`);
    }
  }
  for (const field of ['error']) {
    if (value[field] !== null && typeof value[field] !== 'string') {
      throw new TypeError(`${field} must be a string or null.`);
    }
  }
  if (typeof value.connectionMode !== 'boolean') {
    throw new TypeError('connectionMode must be a boolean.');
  }
  if (!['idle', 'running', 'paused', 'converged', 'limit', 'stale'].includes(value.simulationStatus)) {
    throw new TypeError('simulationStatus is not a supported status.');
  }
}

/**
 * Creates a deep, frozen snapshot.
 *
 * @param {AppState} next - State values to freeze.
 * @returns {Readonly<AppState>} Frozen snapshot with no shared nested objects.
 */
function snapshot(next) {
  assertStateShape(next);
  return cloneAndFreeze(next);
}

/**
 * Creates an observable application state container.
 *
 * @param {Partial<AppState>} [overrides] - Fields merged over {@link INITIAL_STATE}.
 *   Nested objects and arrays are deep-cloned; the store never shares them with
 *   the caller.
 * @returns {{
 *   getState: () => Readonly<AppState>,
 *   update: (patch: Partial<AppState>) => Readonly<AppState>,
 *   subscribe: (listener: (state: Readonly<AppState>) => void) => () => void
 * }} Store with read, update and subscribe operations.
 * @throws {TypeError} If an override is not a plain object or has an unknown field.
 */
export function createAppState(overrides = {}) {
  assertPlainObjectWithKnownKeys(overrides, 'State overrides');

  const initial = { ...INITIAL_STATE, experiments: [] };
  for (const [key, value] of Object.entries(overrides)) {
    if (value !== undefined) {
      initial[key] = value;
    }
  }

  let state = snapshot(initial);
  const listeners = new Set();

  return {
    /** @returns {Readonly<AppState>} Current frozen state snapshot. */
    getState() {
      return state;
    },

    /**
     * Merges a patch into the state and notifies subscribers.
     *
     * Listener failures are isolated: one panel throwing does not stop the
     * others from rendering. The error is reported to the console because the
     * state store has no interface of its own.
     *
     * @param {Partial<AppState>} patch - Fields to replace. A field set to
     *   `undefined` is ignored, so a partially filled form object is safe.
     * @returns {Readonly<AppState>} The new frozen state snapshot.
     * @throws {TypeError} If `patch` is not a plain object, has an unknown field,
     *   or would make the state shape invalid.
     */
    update(patch) {
      assertPlainObjectWithKnownKeys(patch, 'State update');

      const merged = { ...state };
      for (const [key, value] of Object.entries(patch)) {
        if (value !== undefined) {
          merged[key] = value;
        }
      }
      state = snapshot(merged);
      for (const listener of [...listeners]) {
        try {
          listener(state);
        } catch (error) {
          console.error('State listener failed:', error);
        }
      }
      return state;
    },

    /**
     * Subscribes to state changes.
     *
     * @param {(state: Readonly<AppState>) => void} listener - Called after every update.
     * @returns {() => void} Unsubscribe function.
     * @throws {TypeError} If `listener` is not a function.
     */
    subscribe(listener) {
      if (typeof listener !== 'function') {
        throw new TypeError('listener must be a function');
      }
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
