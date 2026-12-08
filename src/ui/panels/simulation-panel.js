/**
 * Simulation panel: the PageRank control deck below the graph.
 *
 * It exposes Run, Step, Play/Pause and Reset, plus the stopping rule. It reports
 * state and emits intents; the controller owns the iteration driver and the
 * mathematics.
 *
 * @module ui/panels/simulation-panel
 */

import { createPanel } from '../components/panel-shell.js';
import { createButton, setDisabled } from '../components/controls.js';
import { createIcon } from '../components/icons.js';

/**
 * @typedef {object} SimulationPanelActions
 * @property {() => void} onRun
 * @property {() => void} onStep
 * @property {() => void} onPlay
 * @property {() => void} onPause
 * @property {() => void} onReset
 * @property {(mode: 'tolerance'|'iterations') => void} onSetConvergenceMode
 */

/**
 * Returns the human label for a simulation status.
 *
 * @param {string} status - Simulation status.
 * @returns {string} Label.
 */
function statusLabel(status) {
  switch (status) {
    case 'running':
      return 'Running';
    case 'paused':
      return 'Paused';
    case 'converged':
      return 'Converged';
    case 'limit':
      return 'Iteration limit';
    case 'stale':
      return 'Results out of date';
    default:
      return 'Ready';
  }
}

/**
 * Formats the L1 distance.
 *
 * @param {number|undefined} value - Distance.
 * @returns {string} Display value.
 */
function formatDistance(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value === 0) {
    return value === 0 ? '0' : '—';
  }
  return value.toExponential(2);
}

/**
 * Creates the simulation panel.
 *
 * @param {SimulationPanelActions} actions - Controller intents.
 * @returns {{ element: HTMLElement, render: Function, destroy: () => void }} Panel.
 */
export function createSimulationPanel(actions) {
  const panel = createPanel({
    id: 'simulation',
    eyebrow: 'Algorithm',
    title: 'Run the ranking',
    description:
      'Every step is a real matrix-vector multiplication. Running once also refreshes all three experiments for comparison.',
  });

  const grid = document.createElement('div');
  grid.className = 'simulation-grid';

  const controls = document.createElement('div');
  controls.className = 'simulation-controls';

  const runButton = createButton({
    label: 'Run PageRank',
    icon: 'play',
    variant: 'primary',
    className: 'simulation-controls__run',
    onClick: () => actions.onRun(),
  });
  const stepButton = createButton({
    label: 'Step',
    icon: 'step',
    variant: 'secondary',
    className: 'simulation-controls__step',
    onClick: () => actions.onStep(),
  });
  const playButton = createButton({
    label: 'Play',
    icon: 'play',
    variant: 'secondary',
    className: 'simulation-controls__play',
  });
  playButton.addEventListener('click', () => {
    if (playButton.dataset.mode === 'pause') {
      actions.onPause();
    } else {
      actions.onPlay();
    }
  });
  const resetButton = createButton({
    label: 'Reset',
    icon: 'reset',
    variant: 'ghost',
    className: 'simulation-controls__reset',
    onClick: () => actions.onReset(),
  });
  controls.append(runButton, stepButton, playButton, resetButton);

  const settings = document.createElement('div');
  settings.className = 'simulation-settings';

  const modeLabel = document.createElement('label');
  modeLabel.className = 'field';
  const modeLabelText = document.createElement('span');
  modeLabelText.className = 'field__label';
  modeLabelText.textContent = 'Stopping rule';
  const modeSelect = document.createElement('select');
  modeSelect.className = 'select';
  modeSelect.name = 'stopping-rule';
  modeSelect.setAttribute('aria-label', 'PageRank stopping rule');
  const toleranceOption = document.createElement('option');
  toleranceOption.value = 'tolerance';
  toleranceOption.textContent = 'Change ≤ 1e-9 (tolerance)';
  const iterationsOption = document.createElement('option');
  iterationsOption.value = 'iterations';
  iterationsOption.textContent = 'Stop after 100 iterations';
  modeSelect.append(toleranceOption, iterationsOption);
  modeSelect.addEventListener('change', () => actions.onSetConvergenceMode(modeSelect.value));
  modeLabel.append(modeLabelText, modeSelect);

  const damping = document.createElement('p');
  damping.className = 'simulation-settings__damping';
  damping.innerHTML = '<span>Damping factor</span><strong>d = 0.85</strong>';

  settings.append(modeLabel, damping);

  const metrics = document.createElement('div');
  metrics.className = 'simulation-metrics';

  const iterationMetric = document.createElement('div');
  iterationMetric.className = 'metric';
  iterationMetric.innerHTML = '<span class="metric__label">Iteration</span>';
  const iterationValue = document.createElement('strong');
  iterationValue.className = 'metric__value';
  iterationValue.textContent = '0';
  iterationMetric.append(iterationValue);

  const changeMetric = document.createElement('div');
  changeMetric.className = 'metric';
  changeMetric.innerHTML = '<span class="metric__label">L1 change</span>';
  const changeValue = document.createElement('strong');
  changeValue.className = 'metric__value metric__value--mono';
  changeValue.textContent = '—';
  changeMetric.append(changeValue);

  const statusMetric = document.createElement('div');
  statusMetric.className = 'metric metric--status';
  statusMetric.innerHTML = '<span class="metric__label">Status</span>';
  const statusValue = document.createElement('strong');
  statusValue.className = 'metric__value';
  statusValue.textContent = 'Ready';
  statusMetric.append(statusValue);

  metrics.append(iterationMetric, changeMetric, statusMetric);

  const staleBanner = document.createElement('p');
  staleBanner.className = 'stale-banner';
  staleBanner.hidden = true;
  staleBanner.setAttribute('role', 'status');

  grid.append(controls, settings, metrics);
  panel.body.append(grid, staleBanner);

  /**
   * Updates the play button without losing focus.
   *
   * @param {boolean} playing - Whether playback is active.
   * @param {boolean} hasFrames - Whether any frames exist.
   * @param {boolean} atEnd - Whether the final frame is displayed.
   * @returns {void}
   */
  function updatePlayButton(playing, hasFrames, atEnd) {
    const label = playing ? 'Pause' : atEnd && hasFrames ? 'Replay' : 'Play';
    playButton.replaceChildren(createIcon(playing ? 'pause' : 'play', { size: 17 }));
    const text = document.createElement('span');
    text.textContent = label;
    playButton.append(text);
    playButton.dataset.mode = playing ? 'pause' : 'play';
    playButton.setAttribute('aria-label', label === 'Pause' ? 'Pause playback' : `${label} iterations`);
  }

  return {
    element: panel.element,

    /**
     * Renders the panel.
     *
     * @param {import('../../app/app-state.js').AppState} state - Application state.
     * @returns {void}
     */
    render(state) {
      const history = Array.isArray(state.iterationHistory) ? state.iterationHistory : null;
      const total = history ? history.length - 1 : 0;
      const index = state.iterationIndex;
      const status = state.simulationStatus;
      const playing = status === 'running';
      const finished = Boolean(
        state.resultMeta?.finished || status === 'converged' || status === 'limit',
      );
      const atEnd = Boolean(history) && finished && index >= total;
      const activeExperiment = state.experiments.find(
        (experiment) => experiment.id === state.activeExperimentId,
      );
      const stale = Boolean(activeExperiment?.resultsStale);

      iterationValue.textContent = total > 0 ? `${index} / ${total}` : String(index);
      changeValue.textContent = formatDistance(
        state.distances && Number.isInteger(index) ? state.distances[index] : undefined,
      );
      statusValue.textContent = statusLabel(status);
      statusValue.dataset.status = status;

      const resultMeta = state.resultMeta;
      if (state.error) {
        panel.setStatus(`Could not run: ${state.error}`);
      } else if (stale) {
        panel.setStatus('The network changed after the last run. Run PageRank again to update the scores.');
      } else if (status === 'limit') {
        panel.setStatus(
          `Stopped at the ${resultMeta?.options?.maxIterations ?? 100}-iteration limit without meeting the tolerance.`,
        );
      } else if (status === 'converged') {
        panel.setStatus(
          `Converged in ${resultMeta?.iterationCount ?? total} iterations with L1 ≤ ${(resultMeta?.options?.tolerance ?? 1e-9).toExponential(0)}.`,
        );
      } else {
        panel.setStatus('');
      }

      staleBanner.hidden = !stale;
      staleBanner.textContent = stale
        ? 'The network changed. These scores are from the previous network — run PageRank to update them.'
        : '';

      setDisabled(runButton, playing);
      setDisabled(stepButton, playing || atEnd);
      updatePlayButton(playing, Boolean(history), atEnd);

      resetButton.disabled = status === 'idle' && !history;
      modeSelect.disabled = playing;
      if (state.pagerankOptions?.convergenceMode) {
        modeSelect.value = state.pagerankOptions.convergenceMode;
      }

      panel.element.classList.toggle('is-running', playing);
      panel.element.classList.toggle('is-stale', stale);
      panel.element.dataset.status = status;
    },

    destroy() {
      panel.destroy();
    },
  };
}
