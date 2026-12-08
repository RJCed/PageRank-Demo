/**
 * Results panel: ranking table and baseline-vs-modification comparison.
 *
 * Boilerplate state: empty frame with status text. Ranking display is roadmap
 * phase 6, experiment comparison phase 7.
 *
 * @module ui/panels/results-panel
 */

import { createPanel } from '../components/panel-shell.js';

const PLACEHOLDER =
  'Results not implemented — requires ranking and experiment comparison (phases 6-7).';

/**
 * @typedef {object} ResultsPanel
 * @property {HTMLElement} element
 * @property {(state: import('../../app/app-state.js').AppState) => void} render
 * @property {() => void} destroy
 */

/**
 * Creates the results panel.
 *
 * @returns {ResultsPanel} Panel handle.
 */
export function createResultsPanel() {
  const panel = createPanel({
    id: 'results',
    title: 'Results',
    description: 'Ranking of pages and the effect of each hyperlink modification.',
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
