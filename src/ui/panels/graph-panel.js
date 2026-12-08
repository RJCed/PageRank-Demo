/**
 * Graph panel: hosts the interactive network editor and renderer.
 *
 * Boilerplate state: the panel renders a labelled empty frame and an honest
 * status line. The editor and the renderer are roadmap phase 8.
 *
 * @module ui/panels/graph-panel
 */

import { createPanel } from '../components/panel-shell.js';

const PLACEHOLDER =
  'Network editor not implemented — see docs/implementation-roadmap.md, phase 8.';

/**
 * Handle returned by {@link createGraphPanel}.
 *
 * @typedef {object} GraphPanel
 * @property {HTMLElement} element - Section element to mount.
 * @property {(state: import('../../app/app-state.js').AppState) => void} render -
 *   Updates the panel from application state.
 * @property {() => void} destroy - Releases DOM nodes and future listeners.
 */

/**
 * Creates the graph panel.
 *
 * @returns {GraphPanel} Panel handle.
 */
export function createGraphPanel() {
  const panel = createPanel({
    id: 'graph',
    title: 'Network',
    description: 'Pages and hyperlinks of the current experiment.',
    placeholder: PLACEHOLDER,
  });

  return {
    element: panel.element,
    render(state) {
      panel.setStatus(state.error ? `Blocked: ${state.error}` : PLACEHOLDER);
    },
    destroy: panel.destroy,
  };
}
