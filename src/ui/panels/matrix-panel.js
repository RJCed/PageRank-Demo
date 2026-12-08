/**
 * Matrix panel: shows the adjacency and transition matrices with their indices.
 *
 * Boilerplate state: empty frame with status text. Rendering is roadmap
 * phase 9 and needs `visualization/matrices/matrix-renderer.js`.
 *
 * @module ui/panels/matrix-panel
 */

import { createPanel } from '../components/panel-shell.js';

const PLACEHOLDER =
  'Matrix view not implemented — requires the matrix modules (roadmap phases 2 and 9).';

/**
 * @typedef {object} MatrixPanel
 * @property {HTMLElement} element
 * @property {(state: import('../../app/app-state.js').AppState) => void} render
 * @property {() => void} destroy
 */

/**
 * Creates the matrix panel.
 *
 * @returns {MatrixPanel} Panel handle.
 */
export function createMatrixPanel() {
  const panel = createPanel({
    id: 'matrix',
    title: 'Matrices',
    description: 'Adjacency and column-stochastic transition matrices, with page indices.',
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
