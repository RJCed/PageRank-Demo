/**
 * Application state container.
 *
 * A deliberately small store: one plain object plus a listener set. It is the
 * only state shared by the controller and the panels, which keeps the
 * application free of global variables. It holds no mathematics and no DOM.
 *
 * State snapshots are frozen and replace their array fields with copies, so a
 * panel cannot mutate official state by keeping a reference to `experiments`,
 * `scores` or `currentVector`. Every session gets its own arrays: the shallow
 * `Object.freeze` on `INITIAL_STATE` protects the object, not the array it
 * points at.
 *
 * @module app/app-state
 */

import { APP_CONFIG } from '../config/app-config.js';

/**
 * State shared by the controller and the panels.
 *
 * @typedef {object} AppState
 * @property {string} status - Lifecycle marker. `"boilerplate"` until real data
 *   flows through the services.
 * @property {import('../domain/graph/graph-model.js').WebGraph|null} graph -
 *   Currently displayed network, if any.
 * @property {import('../domain/experiments/experiment-model.js').Experiment[]} experiments -
 *   Experiments of the current session, empty until phase 7.
 * @property {string|null} activeExperimentId - Experiment shown in the panels.
 * @property {number} iterationIndex - Index into the displayed iteration history,
 *   starting at 0 for the initial vector.
 * @property {number[]|null} currentVector - Probability vector at
 *   `iterationIndex`, or `null` before a run starts. The simulation panel reads
 *   this; the `IterationRun` driver itself lives in the controller because it is
 *   behaviour, not state.
 * @property {number[]|null} scores - Final scores of the last completed run.
 * @property {import('../services/pagerank-service.js').MatrixView|null} matrixView -
 *   Matrices for the matrix panel, or `null` until phase 4 provides them. The
 *   controller obtains this from the service; the panel never imports it.
 * @property {import('../services/experiment-service.js').ExperimentComparison|null} comparison -
 *   Latest baseline comparison, or `null` until phase 7.
 * @property {string|null} error - Last error message shown to the user.
 */

/**
 * State every session starts from. Everything is empty on purpose: the
 * boilerplate must not display invented data.
 *
 * Treat this object as a template, not as a value to share: `createAppState`
 * copies it and creates fresh arrays.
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
  matrixView: null,
  comparison: null,
  error: null,
});

/**
 * Creates a frozen snapshot with copied array fields.
 *
 * @param {AppState} next - State values to freeze.
 * @returns {Readonly<AppState>} Frozen snapshot.
 */
function snapshot(next) {
  return Object.freeze({
    ...next,
    experiments: Object.freeze([...next.experiments]),
    currentVector: next.currentVector ? Object.freeze([...next.currentVector]) : null,
    scores: next.scores ? Object.freeze([...next.scores]) : null,
  });
}

/**
 * Creates an observable application state container.
 *
 * @param {Partial<AppState>} [overrides] - Fields merged over {@link INITIAL_STATE}.
 *   Array fields are copied; the store never shares them with the caller.
 * @returns {{
 *   getState: () => Readonly<AppState>,
 *   update: (patch: Partial<AppState>) => Readonly<AppState>,
 *   subscribe: (listener: (state: Readonly<AppState>) => void) => () => void
 * }} Store with read, update and subscribe operations.
 */
export function createAppState(overrides = {}) {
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
     * @throws {TypeError} If `patch` is not a plain object.
     */
    update(patch) {
      if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) {
        throw new TypeError('State update must be a plain object.');
      }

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
