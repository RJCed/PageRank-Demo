/**
 * Application state container.
 *
 * A deliberately small store: one plain object plus a listener set. It is the
 * only state shared by the controller and the panels, which keeps the
 * application free of global variables. It holds no mathematics and no DOM.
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
 * @property {number} iterationIndex - Iteration currently displayed by the
 *   simulation panel, starting at 0 for the initial vector.
 * @property {string|null} error - Last error message shown to the user.
 */

/**
 * State every session starts from. Everything is empty on purpose: the
 * boilerplate must not display invented data.
 *
 * @type {Readonly<AppState>}
 */
export const INITIAL_STATE = Object.freeze({
  status: APP_CONFIG.status,
  graph: null,
  experiments: [],
  activeExperimentId: null,
  iterationIndex: 0,
  error: null,
});

/**
 * Creates an observable application state container.
 *
 * @param {Partial<AppState>} [overrides] - Fields merged over {@link INITIAL_STATE}.
 * @returns {{
 *   getState: () => AppState,
 *   update: (patch: Partial<AppState>) => AppState,
 *   subscribe: (listener: (state: AppState) => void) => () => void
 * }} Store with read, update and subscribe operations.
 */
export function createAppState(overrides = {}) {
  let state = { ...INITIAL_STATE, ...overrides };
  const listeners = new Set();

  return {
    /** @returns {AppState} Current state object. */
    getState() {
      return state;
    },

    /**
     * Merges a patch into the state and notifies subscribers.
     *
     * @param {Partial<AppState>} patch - Fields to replace.
     * @returns {AppState} The new state object.
     */
    update(patch) {
      state = { ...state, ...patch };
      for (const listener of [...listeners]) {
        listener(state);
      }
      return state;
    },

    /**
     * Subscribes to state changes.
     *
     * @param {(state: AppState) => void} listener - Called after every update.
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
