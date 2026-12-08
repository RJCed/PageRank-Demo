/**
 * Ranking generation and ranking comparison.
 *
 * @module math/pagerank/ranking
 */

/**
 * One page's position in a ranking.
 *
 * @typedef {object} RankingEntry
 * @property {string} nodeId - Page identifier.
 * @property {number} index - Position in the canonical node order.
 * @property {number} score - PageRank score used for the ordering.
 * @property {number} rank - 1-based position, highest score first.
 */

/**
 * One page's change of position between two rankings.
 *
 * @typedef {object} RankChange
 * @property {string} nodeId - Page identifier.
 * @property {number} previousRank - Rank in the earlier ranking.
 * @property {number} currentRank - Rank in the later ranking.
 * @property {number} rankDelta - `previousRank - currentRank`; positive means the
 *   page moved up (a smaller rank number is better).
 * @property {number} scoreDelta - `currentScore - previousScore`.
 */

/**
 * Compares node ids lexicographically without depending on the user's locale.
 *
 * @param {string} left - First id.
 * @param {string} right - Second id.
 * @returns {number} Negative, zero or positive comparison result.
 */
function compareNodeIds(left, right) {
  if (left < right) {
    return -1;
  }
  if (left > right) {
    return 1;
  }
  return 0;
}

/**
 * Orders pages by PageRank score.
 *
 * Ties are broken deterministically by node id (ascending) so repeated runs and
 * screenshots are reproducible. Ranking is presentation-independent: the
 * renderer decides how to display it.
 *
 * @param {string[]} nodeIds - Canonical node order matching `scores`.
 * @param {number[]} scores - PageRank vector.
 * @returns {RankingEntry[]} One entry per node, highest score first, ranks 1..n.
 *
 * @throws {TypeError} If the arguments are not arrays of strings and finite
 *   numbers.
 * @throws {Error} With `code === 'ERR_DIMENSION_MISMATCH'` when lengths differ.
 * @throws {Error} With `code === 'ERR_INVALID_SCORE'` when a score is negative.
 */
export function createRanking(nodeIds, scores) {
  if (!Array.isArray(nodeIds) || !Array.isArray(scores)) {
    throw new TypeError('createRanking expects a nodeIds array and a scores array.');
  }
  if (nodeIds.length !== scores.length) {
    const error = new RangeError(
      `nodeIds has ${nodeIds.length} entries but scores has ${scores.length}.`,
    );
    error.code = 'ERR_DIMENSION_MISMATCH';
    throw error;
  }
  if (nodeIds.some((id) => typeof id !== 'string' || id.trim() === '')) {
    throw new TypeError('Every node id must be a non-empty string.');
  }
  if (new Set(nodeIds).size !== nodeIds.length) {
    throw new TypeError('nodeIds must not contain duplicates.');
  }

  const entries = nodeIds.map((nodeId, index) => {
    const score = scores[index];
    if (typeof score !== 'number' || !Number.isFinite(score)) {
      throw new TypeError(`The score of "${nodeId}" must be a finite number.`);
    }
    if (score < 0) {
      const error = new RangeError(`The score of "${nodeId}" is negative.`);
      error.code = 'ERR_INVALID_SCORE';
      throw error;
    }
    return { nodeId, index, score, rank: 0 };
  });

  entries.sort((left, right) => {
    if (right.score !== left.score) {
      return right.score - left.score;
    }
    return compareNodeIds(left.nodeId, right.nodeId);
  });

  entries.forEach((entry, index) => {
    entry.rank = index + 1;
  });

  return entries;
}

/**
 * Compares two rankings of the same pages.
 *
 * This is the mathematical half of experiment comparison: it reports score and
 * rank movement. Grouping experiments and formatting the comparison belongs to
 * `src/services/experiment-service.js` and the UI.
 *
 * @param {RankingEntry[]} before - Ranking of the baseline experiment.
 * @param {RankingEntry[]} after - Ranking of the modified experiment.
 * @returns {RankChange[]} Changes in the order of `after`.
 *
 * @throws {TypeError} If the arguments are not arrays.
 * @throws {Error} `ERR_NODE_SET_MISMATCH` when the rankings cover different pages.
 */
export function compareRankings(before, after) {
  if (!Array.isArray(before) || !Array.isArray(after)) {
    throw new TypeError('compareRankings expects two ranking arrays.');
  }

  const beforeById = new Map(before.map((entry) => [entry.nodeId, entry]));
  if (beforeById.size !== before.length || beforeById.size !== after.length) {
    const error = new Error('The rankings cover different sets of pages.');
    error.code = 'ERR_NODE_SET_MISMATCH';
    throw error;
  }
  for (const entry of after) {
    if (!beforeById.has(entry.nodeId)) {
      const error = new Error(`The page "${entry.nodeId}" is missing from the baseline ranking.`);
      error.code = 'ERR_NODE_SET_MISMATCH';
      throw error;
    }
  }

  return after.map((entry) => {
    const previous = beforeById.get(entry.nodeId);
    return {
      nodeId: entry.nodeId,
      previousRank: previous.rank,
      currentRank: entry.rank,
      rankDelta: previous.rank - entry.rank,
      scoreDelta: entry.score - previous.score,
    };
  });
}
