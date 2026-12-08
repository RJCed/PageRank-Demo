/**
 * Simulation panel: iteration controls, damping factor and score vectors.
 *
 * Boilerplate state: empty frame with status text. Controls are roadmap
 * phase 5-6; they must call the PageRank service, never the math modules
 * directly.
 *
 * @module ui/panels/simulation-panel
 */

import { createPanel } from '../components/panel-shell.js';

const PLACEHOLDER =
  'Simulation controls not implemented — requires the iteration and convergence modules (phases 5-6).';

/**
 * @typedef {object} SimulationPanel
 * @property {HTMLElement} element
 * @property {(state: import('../../app/app-state.js').AppState) => void} render
 * @property {() => void} destroy
 */

/**
 * Creates the simulation panel.
 *
 * @returns {SimulationPanel} Panel handle.
 */
export function createSimulationPanel() {
  const panel = createPanel({
    id: 'simulation',
    title: 'Simulation',
    description: 'Step through iterations and watch the probability vector change.',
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
