/**
 * Experiment comparison panel.
 *
 * Shows the baseline and both hyperlink modifications side by side. Every value
 * comes from computed results in application state; this panel never recalculates
 * a score or a rank.
 *
 * @module ui/panels/comparison-panel
 */

import { createPanel } from '../components/panel-shell.js';

/**
 * @typedef {object} ComparisonPanelActions
 * @property {(nodeId: string) => void} onSelectNode
 */

/**
 * Formats a score.
 *
 * @param {number} value - Score.
 * @returns {string} Four decimals.
 */
function formatScore(value) {
  return Number.isFinite(value) ? value.toFixed(4) : '—';
}

/**
 * Formats a signed delta.
 *
 * @param {number} value - Delta.
 * @returns {string} Signed value with four decimals.
 */
function formatDelta(value) {
  if (!Number.isFinite(value) || Math.abs(value) < 0.00005) {
    return '±0.0000';
  }
  return `${value > 0 ? '+' : '−'}${Math.abs(value).toFixed(4)}`;
}

/**
 * Labels the stopping criterion.
 *
 * @param {string} convergedBy - Engine stop reason.
 * @returns {string} Human label.
 */
function stopLabel(convergedBy) {
  if (convergedBy === 'tolerance') {
    return 'converged';
  }
  if (convergedBy === 'max-iterations') {
    return 'hit safety cap';
  }
  return 'iteration limit';
}

/**
 * Creates the comparison panel.
 *
 * @param {ComparisonPanelActions} actions - Controller intents.
 * @returns {{ element: HTMLElement, render: Function, destroy: () => void }} Panel.
 */
export function createComparisonPanel(actions) {
  const panel = createPanel({
    id: 'comparison',
    eyebrow: 'Experiments',
    title: 'Same pages, different links',
    description:
      'All three networks use identical pages, order and algorithm settings. Only the highlighted link changes.',
  });

  const changesHost = document.createElement('div');
  changesHost.className = 'comparison-changes';

  const tableHost = document.createElement('div');
  tableHost.className = 'comparison-table-host';

  const staleBanner = document.createElement('p');
  staleBanner.className = 'stale-banner';
  staleBanner.hidden = true;

  panel.body.append(changesHost, staleBanner, tableHost);

  return {
    element: panel.element,

    /**
     * Renders the comparison.
     *
     * @param {import('../../app/app-state.js').AppState} state - Application state.
     * @returns {void}
     */
    render(state) {
      const comparison = state.comparison;
      const labels = new Map((state.graph?.nodes ?? []).map((node) => [node.id, node.label]));

      if (!comparison || comparison.experiments.length === 0) {
        changesHost.replaceChildren();
        tableHost.replaceChildren();
        const empty = document.createElement('p');
        empty.className = 'empty-state';
        empty.textContent =
          'Run PageRank once to compute the baseline and both modifications with the same settings.';
        tableHost.append(empty);
        staleBanner.hidden = true;
        panel.setStatus('');
        return;
      }

      const anyStale = comparison.experiments.some((row) => row.resultsStale);
      staleBanner.hidden = !anyStale;
      staleBanner.textContent = anyStale
        ? 'One or more networks changed after this comparison. Run PageRank again to compare the current graphs.'
        : '';

      const changes = document.createElement('div');
      changes.className = 'comparison-changes__grid';
      for (const row of comparison.experiments.slice(1)) {
        const item = document.createElement('article');
        item.className = 'change-card';
        const title = document.createElement('h3');
        title.className = 'change-card__title';
        title.textContent = row.name;
        const description = document.createElement('p');
        description.className = 'change-card__description';
        description.textContent = row.description;
        const edges = document.createElement('div');
        edges.className = 'change-card__edges';
        for (const edge of row.changes.add) {
          edges.append(createEdgeChip('+', edge, labels));
        }
        for (const edge of row.changes.remove) {
          edges.append(createEdgeChip('−', edge, labels));
        }
        item.append(title, description, edges);
        changes.append(item);
      }
      changesHost.replaceChildren(changes);

      const baseline = comparison.experiments[0];
      const orderedPages = baseline.ranking.map((entry) => entry.nodeId);
      const activeRowIndex = comparison.experiments.findIndex(
        (row) => row.experimentId === state.activeExperimentId,
      );

      const focusedNodeId =
        document.activeElement?.dataset?.nodeId &&
        tableHost.contains(document.activeElement)
          ? document.activeElement.dataset.nodeId
          : null;

      const table = document.createElement('table');
      table.className = 'comparison-table';

      const caption = document.createElement('caption');
      caption.textContent =
        'PageRank score and rank in every experiment. Δ is the change from the baseline.';
      table.append(caption);

      const thead = document.createElement('thead');
      const headRow = document.createElement('tr');
      const pageHead = document.createElement('th');
      pageHead.scope = 'col';
      pageHead.textContent = 'Page';
      headRow.append(pageHead);

      comparison.experiments.forEach((row, index) => {
        const cell = document.createElement('th');
        cell.scope = 'col';
        cell.className = 'comparison-table__experiment-head';
        if (index === activeRowIndex) {
          cell.classList.add('is-active');
        }
        const name = document.createElement('span');
        name.className = 'comparison-table__experiment-name';
        name.textContent = row.name;
        const meta = document.createElement('span');
        meta.className = 'comparison-table__experiment-meta';
        meta.textContent = `${row.iterationCount} iterations · ${stopLabel(row.convergedBy)}`;
        cell.append(name, meta);
        headRow.append(cell);
      });
      thead.append(headRow);
      table.append(thead);

      const tbody = document.createElement('tbody');
      for (const nodeId of orderedPages) {
        const row = document.createElement('tr');
        const pageCell = document.createElement('th');
        pageCell.scope = 'row';
        pageCell.className = 'comparison-table__page-cell';
        const pageButton = document.createElement('button');
        pageButton.type = 'button';
        pageButton.className = 'comparison-table__page-button';
        pageButton.dataset.nodeId = nodeId;
        pageButton.textContent = labels.get(nodeId) ?? nodeId;
        pageButton.addEventListener('click', () => actions.onSelectNode(nodeId));
        pageButton.setAttribute(
          'aria-label',
          `Highlight ${labels.get(nodeId) ?? nodeId} in the graph`,
        );
        pageCell.append(pageButton);
        row.append(pageCell);

        comparison.experiments.forEach((experimentRow, index) => {
          const cell = document.createElement('td');
          cell.className = 'comparison-table__score-cell';
          if (index === activeRowIndex) {
            cell.classList.add('is-active');
          }
          const scoreIndex = experimentRow.ranking.findIndex((entry) => entry.nodeId === nodeId);
          const rankingEntry = experimentRow.ranking[scoreIndex];
          const score = experimentRow.scores[rankingEntry?.index ?? scoreIndex] ?? Number.NaN;
          const scoreLine = document.createElement('span');
          scoreLine.className = 'comparison-score';
          scoreLine.textContent = formatScore(score);
          const metaLine = document.createElement('span');
          metaLine.className = 'comparison-meta';
          metaLine.textContent = rankingEntry ? `Rank ${rankingEntry.rank}` : '';

          if (index > 0) {
            const delta = experimentRow.scoreDeltas[rankingEntry?.index ?? scoreIndex];
            const deltaLine = document.createElement('span');
            deltaLine.className = `comparison-delta ${delta >= 0 ? 'is-up' : 'is-down'}`;
            deltaLine.textContent = formatDelta(delta);
            metaLine.append(' · ', deltaLine);
          }

          const change = experimentRow.rankChanges.find((entry) => entry.nodeId === nodeId);
          if (change && change.rankDelta !== 0) {
            const movement = document.createElement('span');
            movement.className = `comparison-movement ${change.rankDelta > 0 ? 'is-up' : 'is-down'}`;
            movement.textContent = `${change.rankDelta > 0 ? '↑' : '↓'} ${Math.abs(change.rankDelta)}`;
            movement.setAttribute(
              'aria-label',
              change.rankDelta > 0
                ? `Up ${change.rankDelta} places`
                : `Down ${Math.abs(change.rankDelta)} places`,
            );
            metaLine.append(' · ', movement);
          }

          cell.append(scoreLine, metaLine);
          row.append(cell);
        });

        tbody.append(row);
      }
      table.append(tbody);

      const wrapper = document.createElement('div');
      wrapper.className = 'comparison-table-scroll';
      wrapper.append(table);
      tableHost.replaceChildren(wrapper);

      if (focusedNodeId) {
        tableHost
          .querySelector(`[data-node-id="${CSS.escape(focusedNodeId)}"]`)
          ?.focus();
      }

      panel.setStatus(
        anyStale ? 'This comparison includes results from an earlier network.' : '',
      );
      panel.element.classList.toggle('is-stale', anyStale);
    },

    destroy() {
      panel.destroy();
    },
  };
}

/**
 * Creates one changed-edge chip.
 *
 * @param {string} sign - Plus or minus.
 * @param {{source: string, target: string}} edge - Changed edge.
 * @param {Map<string, string>} labels - Page labels.
 * @returns {HTMLElement} Chip.
 */
function createEdgeChip(sign, edge, labels) {
  const chip = document.createElement('span');
  chip.className = `change-chip ${sign === '+' ? 'is-added' : 'is-removed'}`;
  chip.textContent = `${sign} ${labels.get(edge.source) ?? edge.source} → ${labels.get(edge.target) ?? edge.target}`;
  return chip;
}
