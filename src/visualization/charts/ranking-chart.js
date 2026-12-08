/**
 * Ranking chart: ordered bars of PageRank scores.
 *
 * The chart is an accessible ordered list with a bar per page. It displays a
 * ranking and reports selection intent; it never creates or recomputes one.
 *
 * @module visualization/charts/ranking-chart
 */

/**
 * One ranking row consumed by the chart.
 *
 * Structurally mirrors `RankingEntry` from `math/pagerank/ranking.js`.
 * Redeclared here because the visualization layer must not import math, not even
 * through a JSDoc type reference.
 *
 * @typedef {object} RankingRow
 * @property {string} nodeId
 * @property {number} index
 * @property {number} score
 * @property {number} rank
 */

/**
 * Formats a score for display.
 *
 * @param {number} score - Score.
 * @returns {string} Four-decimal score.
 */
function formatScore(score) {
  return score.toFixed(4);
}

/**
 * Creates a ranking bar chart.
 *
 * @param {HTMLElement} container - Element that receives the chart.
 * @param {object} [options] - Chart options.
 * @param {(nodeId: string) => string} [options.getLabel] - Label lookup.
 * @param {(nodeId: string) => void} [options.onSelect] - Selection callback.
 * @param {string} [options.emptyMessage] - Message shown without results.
 * @returns {{
 *   update: (ranking: RankingRow[]|null, context?: {rankChanges?: Map<string, number>|null, stale?: boolean, selectedNodeId?: string|null}) => void,
 *   destroy: () => void
 * }} Chart handle.
 *
 * @throws {TypeError} If the container is missing.
 */
export function createRankingChart(container, options = {}) {
  if (!container || typeof container.replaceChildren !== 'function') {
    throw new TypeError('createRankingChart requires a container element.');
  }
  const {
    getLabel = (nodeId) => nodeId,
    onSelect = null,
    emptyMessage = 'Run PageRank to rank the pages.',
  } = options;

  /**
   * Renders a ranking.
   *
   * @param {RankingRow[]|null} ranking - Ranking to display.
   * @param {{rankChanges?: Map<string, number>|null, stale?: boolean, selectedNodeId?: string|null}} [context] - Display context.
   * @returns {void}
   */
  function update(ranking, context = {}) {
    if (!Array.isArray(ranking) || ranking.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'empty-state';
      empty.textContent = emptyMessage;
      container.replaceChildren(empty);
      return;
    }

    const rankChanges = context.rankChanges ?? null;
    const maxScore = Math.max(...ranking.map((entry) => entry.score), 1e-12);
    const list = document.createElement('ol');
    list.className = 'ranking-list';
    if (context.stale) {
      list.classList.add('is-stale');
    }

    for (const entry of ranking) {
      const item = document.createElement('li');
      item.className = 'ranking-list__item';

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'ranking-row';
      button.dataset.nodeId = entry.nodeId;
      const selected = entry.nodeId === context.selectedNodeId;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));

      const rank = document.createElement('span');
      rank.className = 'ranking-row__rank';
      rank.textContent = String(entry.rank);

      const main = document.createElement('span');
      main.className = 'ranking-row__main';

      const top = document.createElement('span');
      top.className = 'ranking-row__top';

      const label = document.createElement('span');
      label.className = 'ranking-row__label';
      label.textContent = getLabel(entry.nodeId);

      const score = document.createElement('span');
      score.className = 'ranking-row__score';
      score.textContent = formatScore(entry.score);

      top.append(label, score);

      const bar = document.createElement('span');
      bar.className = 'ranking-row__bar';
      const fill = document.createElement('span');
      fill.className = 'ranking-row__fill';
      fill.style.width = `${Math.max(2, (entry.score / maxScore) * 100)}%`;
      bar.append(fill);

      const meta = document.createElement('span');
      meta.className = 'ranking-row__meta';
      const share = document.createElement('span');
      share.textContent = `${(entry.score * 100).toFixed(1)}% of all probability`;
      meta.append(share);

      const change = rankChanges?.get(entry.nodeId) ?? 0;
      if (change !== 0) {
        const movement = document.createElement('span');
        movement.className = `ranking-row__change ${change > 0 ? 'is-up' : 'is-down'}`;
        movement.textContent = `${change > 0 ? '↑' : '↓'} ${Math.abs(change)}`;
        movement.setAttribute(
          'aria-label',
          change > 0 ? `Up ${change} places` : `Down ${Math.abs(change)} places`,
        );
        meta.append(movement);
      }

      main.append(top, bar, meta);
      button.append(rank, main);
      button.setAttribute(
        'aria-label',
        `Rank ${entry.rank}, ${getLabel(entry.nodeId)}, PageRank ${formatScore(entry.score)}. Highlight in graph.`,
      );
      button.addEventListener('click', () => onSelect?.(entry.nodeId));
      item.append(button);
      list.append(item);
    }

    container.replaceChildren(list);
  }

  return {
    update,
    destroy() {
      container.replaceChildren();
    },
  };
}
