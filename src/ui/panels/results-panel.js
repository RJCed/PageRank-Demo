/**
 * Results panel: the PageRank ranking of the active experiment.
 *
 * The panel displays data prepared by the controller. It never computes a score
 * or a rank; it only renders the ranking and reports which page the user wants
 * to highlight.
 *
 * @module ui/panels/results-panel
 */

import { createPanel } from '../components/panel-shell.js';
import { createRankingChart } from '../../visualization/charts/ranking-chart.js';

/**
 * @typedef {object} ResultsPanelActions
 * @property {(nodeId: string) => void} onSelectNode
 */

/**
 * Creates the results panel.
 *
 * @param {ResultsPanelActions} actions - Controller intents.
 * @returns {{ element: HTMLElement, render: Function, destroy: () => void }} Panel.
 */
export function createResultsPanel(actions) {
  const panel = createPanel({
    id: 'results',
    eyebrow: 'Ranking',
    title: 'Pages by importance',
    description:
      'PageRank is a probability: the share of a random surfer’s time spent on each page. Click a row to highlight it.',
  });

  const summary = document.createElement('div');
  summary.className = 'ranking-summary';

  const chartHost = document.createElement('div');
  chartHost.className = 'ranking-chart-host';

  panel.body.append(summary, chartHost);

  /** @type {Map<string, string>} */
  let labelMap = new Map();

  const chart = createRankingChart(chartHost, {
    getLabel: (nodeId) => labelMap.get(nodeId) ?? nodeId,
    onSelect: (nodeId) => actions.onSelectNode(nodeId),
    emptyMessage: 'Run PageRank or step once to rank the pages.',
  });

  return {
    element: panel.element,

    /**
     * Renders the ranking.
     *
     * @param {import('../../app/app-state.js').AppState} state - Application state.
     * @returns {void}
     */
    render(state) {
      const labels = new Map((state.graph?.nodes ?? []).map((node) => [node.id, node.label]));
      labelMap = labels;
      const activeExperiment = state.experiments.find(
        (experiment) => experiment.id === state.activeExperimentId,
      );
      const stale = Boolean(activeExperiment?.resultsStale);
      const ranking = Array.isArray(state.ranking) ? state.ranking : null;
      const comparisonRow = state.comparison?.experiments.find(
        (row) => row.experimentId === state.activeExperimentId,
      );
      const rankChanges = comparisonRow
        ? new Map(comparisonRow.rankChanges.map((change) => [change.nodeId, change.rankDelta]))
        : null;

      const focusedNodeId =
        document.activeElement?.dataset?.nodeId &&
        chartHost.contains(document.activeElement)
          ? document.activeElement.dataset.nodeId
          : null;

      const summaryText = document.createElement('span');
      if (ranking && ranking.length > 0) {
        const top = ranking[0];
        summaryText.textContent = `${labels.get(top.nodeId) ?? top.nodeId} is currently first with ${top.score.toFixed(4)}.`;
      } else {
        summaryText.textContent = 'No scores yet.';
      }

      const status = document.createElement('span');
      status.className = 'ranking-summary__status';
      const resultMeta = state.resultMeta;
      if (stale) {
        status.textContent = 'Results out of date';
        status.dataset.status = 'stale';
      } else if (state.simulationStatus === 'converged') {
        status.textContent = `Converged in ${resultMeta?.iterationCount ?? 0} iterations`;
        status.dataset.status = 'converged';
      } else if (state.simulationStatus === 'limit') {
        status.textContent = 'Stopped at the iteration limit';
        status.dataset.status = 'limit';
      } else if (state.simulationStatus === 'running' || state.simulationStatus === 'paused') {
        status.textContent = `Iteration ${state.iterationIndex}`;
        status.dataset.status = state.simulationStatus;
      } else {
        status.textContent = 'Ready';
        status.dataset.status = 'idle';
      }

      summary.replaceChildren(summaryText, status);

      chart.update(ranking, { rankChanges, stale, selectedNodeId: state.selectedNodeId });
      chartHost.classList.toggle('is-stale', stale);

      if (focusedNodeId) {
        chartHost.querySelector(`[data-node-id="${CSS.escape(focusedNodeId)}"]`)?.focus();
      }

      panel.setStatus(
        stale ? 'The graph or algorithm settings changed. These rankings describe the previous run.' : '',
      );
      panel.element.classList.toggle('is-stale', stale);
    },

    destroy() {
      chart.destroy();
      panel.destroy();
    },
  };
}
