/**
 * Application controller.
 *
 * Owns the wiring: it builds the page frame, creates the panels, subscribes to
 * the state store and forwards user actions to the services. It contains no
 * mathematics and no rendering details, and it is the only place that knows
 * which panels exist.
 *
 * Boilerplate state: panels are created and rendered with their placeholder
 * text. No user action is wired yet because every action would end in a
 * not-implemented error.
 *
 * @module app/app-controller
 */

import { APP_CONFIG } from '../config/app-config.js';
import { createGraphPanel } from '../ui/panels/graph-panel.js';
import { createMatrixPanel } from '../ui/panels/matrix-panel.js';
import { createSimulationPanel } from '../ui/panels/simulation-panel.js';
import { createResultsPanel } from '../ui/panels/results-panel.js';

/**
 * Builds the page header: title, tagline and the boilerplate status notice.
 *
 * @returns {HTMLElement} Header element.
 */
function createHeader() {
  const header = document.createElement('header');
  header.className = 'app-header';

  const title = document.createElement('h1');
  title.className = 'app-header__title';
  title.textContent = APP_CONFIG.name;

  const tagline = document.createElement('p');
  tagline.className = 'app-header__tagline';
  tagline.textContent = APP_CONFIG.tagline;

  const badge = document.createElement('p');
  badge.className = 'app-header__status';
  badge.dataset.status = APP_CONFIG.status;
  badge.textContent = APP_CONFIG.statusMessage;

  header.append(title, tagline, badge);
  return header;
}

/**
 * Handle returned by {@link createAppController}.
 *
 * @typedef {object} AppController
 * @property {() => void} start - Builds the frame and renders the initial state.
 *   Calling it twice is a no-op until {@link AppController.destroy} runs.
 * @property {() => void} destroy - Unsubscribes, destroys the panels and clears
 *   the mount element, including the header.
 */

/**
 * Creates the application controller.
 *
 * @param {object} options - Controller dependencies.
 * @param {HTMLElement} options.mountElement - Element that receives the interface.
 * @param {ReturnType<import('./app-state.js').createAppState>} options.state - State store.
 * @returns {AppController} Controller handle.
 *
 * @throws {TypeError} If `mountElement` is not an element or `state` lacks the
 *   documented store methods.
 */
export function createAppController({ mountElement, state }) {
  if (!mountElement || typeof mountElement.replaceChildren !== 'function') {
    throw new TypeError('createAppController requires a mountElement HTMLElement.');
  }
  if (!state || typeof state.subscribe !== 'function' || typeof state.getState !== 'function') {
    throw new TypeError('createAppController requires a state store with getState/subscribe.');
  }

  /** @type {Array<{ element: HTMLElement, render: Function, destroy: Function }>} */
  let panels = [];
  /** @type {null | (() => void)} */
  let unsubscribe = null;
  let started = false;

  /**
   * Pushes the current state into every panel.
   *
   * A panel that throws is reported and skipped so the remaining panels still
   * render; the error path is visible without freezing the whole dashboard.
   *
   * @param {Readonly<import('./app-state.js').AppState>} currentState - State to render.
   */
  function render(currentState) {
    for (const panel of panels) {
      try {
        panel.render(currentState);
      } catch (error) {
        console.error('Panel failed to render:', error);
      }
    }
  }

  return {
    start() {
      if (started) {
        return;
      }

      const main = document.createElement('main');
      main.className = 'app-main';

      const layout = document.createElement('div');
      layout.className = 'app-layout';

      panels = [
        createGraphPanel(),
        createMatrixPanel(),
        createSimulationPanel(),
        createResultsPanel(),
      ];
      for (const panel of panels) {
        layout.append(panel.element);
      }

      main.append(layout);
      mountElement.replaceChildren(createHeader(), main);
      unsubscribe = state.subscribe(render);
      render(state.getState());
      started = true;
    },

    destroy() {
      started = false;
      if (unsubscribe) {
        unsubscribe();
        unsubscribe = null;
      }
      for (const panel of panels) {
        try {
          panel.destroy();
        } catch (error) {
          console.error('Panel failed to destroy:', error);
        }
      }
      panels = [];
      mountElement.replaceChildren();
    },
  };
}
