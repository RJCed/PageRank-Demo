/**
 * Validation rules for experiments and experiment sets.
 *
 * @module domain/experiments/experiment-validation
 */

import { validateGraph, validateProjectScope } from '../graph/graph-validation.js';
import { DANGLING_POLICY_OPTIONS, MAX_ALLOWED_ITERATIONS, CONVERGENCE_MODE } from '../../config/pagerank-config.js';

/**
 * @typedef {import('./experiment-model.js').Experiment} Experiment
 * @typedef {import('../graph/graph-validation.js').ValidationResult} ValidationResult
 * @typedef {import('../graph/graph-validation.js').ValidationIssue} ValidationIssue
 */

/**
 * Creates a validation issue.
 *
 * @param {string} code - Stable machine-readable code.
 * @param {string} message - Human-readable explanation.
 * @param {string} [field] - Offending field or path.
 * @returns {ValidationIssue} Issue object.
 */
function issue(code, message, field) {
  return field === undefined ? { code, message } : { code, message, field };
}

/**
 * Compares two node orders.
 *
 * @param {string[]} left - First order.
 * @param {string[]} right - Second order.
 * @returns {boolean} True when both arrays contain the same ids in the same order.
 */
function sameOrder(left, right) {
  return left.length === right.length && left.every((id, index) => id === right[index]);
}

/**
 * Compares the five resolved option values that must match across a comparison.
 *
 * @param {object} left - First option set.
 * @param {object} right - Second option set.
 * @returns {boolean} True when every mathematical setting is identical.
 */
function sameOptions(left, right) {
  return ['dampingFactor', 'maxIterations', 'tolerance', 'convergenceMode', 'danglingPolicy'].every(
    (key) => left?.[key] === right?.[key],
  );
}

/**
 * Validates a resolved option set.
 *
 * @param {object} options - Candidate options.
 * @returns {ValidationIssue[]} Issues found.
 */
function validateOptions(options) {
  const issues = [];
  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    return [issue('INVALID_OPTIONS', 'options must be a resolved option object.', 'options')];
  }
  if (typeof options.dampingFactor !== 'number' || !(options.dampingFactor >= 0 && options.dampingFactor < 1)) {
    issues.push(issue('INVALID_OPTIONS', 'dampingFactor must be in [0, 1).', 'options.dampingFactor'));
  }
  if (!Number.isInteger(options.maxIterations) || options.maxIterations < 1 || options.maxIterations > MAX_ALLOWED_ITERATIONS) {
    issues.push(
      issue('INVALID_OPTIONS', `maxIterations must be an integer in [1, ${MAX_ALLOWED_ITERATIONS}].`, 'options.maxIterations'),
    );
  }
  if (typeof options.tolerance !== 'number' || !(options.tolerance > 0 && options.tolerance < 1)) {
    issues.push(issue('INVALID_OPTIONS', 'tolerance must be in (0, 1).', 'options.tolerance'));
  }
  if (!Object.values(CONVERGENCE_MODE).includes(options.convergenceMode)) {
    issues.push(issue('INVALID_OPTIONS', 'convergenceMode is not supported.', 'options.convergenceMode'));
  }
  if (
    options.danglingPolicy !== null &&
    !DANGLING_POLICY_OPTIONS.some((option) => option.id === options.danglingPolicy)
  ) {
    issues.push(issue('INVALID_OPTIONS', 'danglingPolicy is not supported.', 'options.danglingPolicy'));
  }
  return issues;
}

/**
 * Validates a single experiment.
 *
 * Rules that must hold:
 * - `id` and `name` are non-empty strings.
 * - `description` is a non-empty string.
 * - `graph` passes `validateGraph` and `validateProjectScope` (6-8 pages).
 * - If `scores` is present, `nodeIds` is present, its length equals
 *   `scores.length` and it matches the graph's node order.
 * - If `changes` is present, it is `{ add, remove }` with an array in each field
 *   and every endpoint exists in the graph.
 * - If `scores` is present, `options` is present: a result without the options
 *   that produced it cannot be compared honestly.
 * - `options`, when present, has the five resolved fields with the documented
 *   types. Equality across experiments is a set-level rule, checked by
 *   `validateExperimentSet`.
 * - If `ranking` is present, it contains exactly one entry per node and its
 *   `rank` values are unique and consecutive starting at 1.
 * - If `iterationHistory` is present, every vector has `scores.length` entries.
 *
 * @param {Experiment} experiment - Experiment to validate.
 * @returns {ValidationResult} All issues found; never throws for invalid input.
 *
 * @throws {TypeError} If `experiment` is not an object.
 */
export function validateExperiment(experiment) {
  if (experiment === null || typeof experiment !== 'object' || Array.isArray(experiment)) {
    throw new TypeError('validateExperiment expects an experiment object.');
  }

  const issues = [];
  if (typeof experiment.id !== 'string' || experiment.id.trim() === '') {
    issues.push(issue('INVALID_ID', 'The experiment needs a non-empty id.', 'id'));
  }
  if (typeof experiment.name !== 'string' || experiment.name.trim() === '') {
    issues.push(issue('INVALID_NAME', 'The experiment needs a non-empty name.', 'name'));
  }
  if (typeof experiment.description !== 'string' || experiment.description.trim() === '') {
    issues.push(issue('INVALID_DESCRIPTION', 'The experiment needs a description.', 'description'));
  }

  const graph = experiment.graph;
  const graphObj = graph !== null && typeof graph === 'object' && !Array.isArray(graph);
  let nodeIds = [];
  if (!graphObj) {
    issues.push(issue('INVALID_GRAPH', 'The experiment needs a graph object.', 'graph'));
  } else {
    const structural = validateGraph(graph);
    if (!structural.valid) {
      issues.push(
        ...structural.issues.map((entry) =>
          issue(entry.code, `Graph: ${entry.message}`, entry.field ? `graph.${entry.field}` : 'graph'),
        ),
      );
    }
    const scope = validateProjectScope(graph);
    if (!scope.valid) {
      issues.push(...scope.issues);
    }
    nodeIds = Array.isArray(graph.nodes) ? graph.nodes.map((node) => node.id) : [];
  }

  if (experiment.changes !== null && experiment.changes !== undefined) {
    const changes = experiment.changes;
    if (
      typeof changes !== 'object' ||
      Array.isArray(changes) ||
      !Array.isArray(changes.add) ||
      !Array.isArray(changes.remove)
    ) {
      issues.push(issue('INVALID_CHANGES', 'changes must be { add: [], remove: [] }.', 'changes'));
    } else {
      const known = new Set(nodeIds);
      for (const edge of [...changes.add, ...changes.remove]) {
        if (
          edge === null ||
          typeof edge !== 'object' ||
          !known.has(edge.source) ||
          !known.has(edge.target)
        ) {
          issues.push(
            issue('UNKNOWN_NODE', 'A change references a page that is not in the graph.', 'changes'),
          );
          break;
        }
      }
      const addKeys = new Set(changes.add.map((edge) => `${edge.source}\u0000${edge.target}`));
      const removeKeys = new Set(changes.remove.map((edge) => `${edge.source}\u0000${edge.target}`));
      if ([...addKeys].some((key) => removeKeys.has(key))) {
        issues.push(issue('INVALID_CHANGES', 'The same edge cannot be added and removed.', 'changes'));
      }
    }
  }

  const hasScores = experiment.scores !== null && experiment.scores !== undefined;
  if (hasScores) {
    if (!Array.isArray(experiment.scores)) {
      issues.push(issue('INVALID_SCORES', 'scores must be an array.', 'scores'));
    } else {
      if (experiment.scores.some((score) => typeof score !== 'number' || !Number.isFinite(score) || score < 0)) {
        issues.push(issue('INVALID_SCORES', 'Every score must be a non-negative finite number.', 'scores'));
      }
    }

    if (!Array.isArray(experiment.nodeIds)) {
      issues.push(issue('MISSING_NODE_IDS', 'A scored experiment needs nodeIds.', 'nodeIds'));
    } else {
      if (!sameOrder(experiment.nodeIds, nodeIds)) {
        issues.push(
          issue('NODE_ORDER_MISMATCH', 'nodeIds must match the graph node order.', 'nodeIds'),
        );
      }
      if (Array.isArray(experiment.scores) && experiment.scores.length !== experiment.nodeIds.length) {
        issues.push(
          issue('SCORE_LENGTH_MISMATCH', 'scores and nodeIds must have the same length.', 'scores'),
        );
      }
    }

    if (experiment.options === null || experiment.options === undefined) {
      issues.push(issue('MISSING_OPTIONS', 'A scored experiment must record its options.', 'options'));
    } else {
      issues.push(...validateOptions(experiment.options));
    }
  } else if (experiment.options !== null && experiment.options !== undefined) {
    issues.push(...validateOptions(experiment.options));
  }

  if (experiment.ranking !== null && experiment.ranking !== undefined) {
    const ranking = experiment.ranking;
    if (!Array.isArray(ranking)) {
      issues.push(issue('INVALID_RANKING', 'ranking must be an array.', 'ranking'));
    } else {
      const ranks = new Set();
      const seen = new Set();
      let valid = ranking.length === nodeIds.length;
      for (const entry of ranking) {
        if (
          entry === null ||
          typeof entry !== 'object' ||
          typeof entry.nodeId !== 'string' ||
          !nodeIds.includes(entry.nodeId) ||
          seen.has(entry.nodeId) ||
          !Number.isInteger(entry.rank)
        ) {
          valid = false;
          break;
        }
        seen.add(entry.nodeId);
        ranks.add(entry.rank);
      }
      if (
        !valid ||
        ranks.size !== nodeIds.length ||
        [...ranks].sort((a, b) => a - b).some((rank, index) => rank !== index + 1)
      ) {
        issues.push(
          issue('INVALID_RANKING', 'ranking must cover every page with unique ranks 1..n.', 'ranking'),
        );
      }
    }
  }

  if (experiment.iterationHistory !== null && experiment.iterationHistory !== undefined) {
    const history = experiment.iterationHistory;
    const expectedLength = Array.isArray(experiment.scores) ? experiment.scores.length : nodeIds.length;
    if (
      !Array.isArray(history) ||
      history.length === 0 ||
      history.some((vector) => !Array.isArray(vector) || vector.length !== expectedLength)
    ) {
      issues.push(
        issue('INVALID_HISTORY', 'Every iteration vector must have one entry per page.', 'iterationHistory'),
      );
    }
  }

  if (experiment.distances !== null && experiment.distances !== undefined) {
    const distances = experiment.distances;
    if (
      !Array.isArray(distances) ||
      (Array.isArray(experiment.iterationHistory) &&
        distances.length !== experiment.iterationHistory.length)
    ) {
      issues.push(
        issue('INVALID_HISTORY', 'distances must have one entry per iteration vector.', 'distances'),
      );
    }
  }

  if (experiment.iterationCount !== null && experiment.iterationCount !== undefined) {
    if (!Number.isInteger(experiment.iterationCount) || experiment.iterationCount < 0) {
      issues.push(issue('INVALID_ITERATION_COUNT', 'iterationCount must be a non-negative integer.', 'iterationCount'));
    } else if (Array.isArray(experiment.iterationHistory)) {
      if (experiment.iterationHistory.length !== experiment.iterationCount + 1) {
        issues.push(
          issue(
            'INVALID_HISTORY',
            'iterationHistory must contain iterationCount + 1 vectors.',
            'iterationHistory',
          ),
        );
      }
    }
  }

  return { valid: issues.length === 0, issues };
}

/**
 * Validates the set of experiments required by the project scope.
 *
 * Rules that must hold:
 * - Exactly three experiments: one baseline and two hyperlink modifications.
 * - Ids are unique.
 * - Every experiment uses the same node ids in the same order, otherwise the
 *   scores are not comparable.
 * - Exactly one experiment is identifiable as the baseline (documented
 *   convention: id `"baseline"`).
 * - Every score-bearing experiment records the same resolved `options` object;
 *   comparing runs with different damping factors or stopping criteria is
 *   invalid.
 * - A modification's `changes` block, when present, agrees with the actual edge
 *   difference from the baseline.
 *
 * @param {Experiment[]} experiments - Experiments to validate.
 * @returns {ValidationResult} All issues found; never throws for invalid input.
 *
 * @throws {TypeError} If `experiments` is not an array.
 */
export function validateExperimentSet(experiments) {
  if (!Array.isArray(experiments)) {
    throw new TypeError('validateExperimentSet expects an array of experiments.');
  }

  const issues = [];
  if (experiments.length !== 3) {
    issues.push(
      issue('EXPERIMENT_COUNT', `Exactly three experiments are required; received ${experiments.length}.`),
    );
  }

  const ids = new Set();
  const baseline = experiments.find((experiment) => experiment?.id === 'baseline') ?? null;
  for (const experiment of experiments) {
    if (experiment === null || typeof experiment !== 'object') {
      issues.push(issue('INVALID_EXPERIMENT', 'Every entry must be an experiment object.'));
      continue;
    }
    if (ids.has(experiment.id)) {
      issues.push(issue('DUPLICATE_EXPERIMENT_ID', `The experiment id "${experiment.id}" is duplicated.`));
    }
    ids.add(experiment.id);
    const result = validateExperiment(experiment);
    issues.push(
      ...result.issues.map((entry) =>
        issue(entry.code, `${experiment.id}: ${entry.message}`, entry.field),
      ),
    );
  }

  if (!baseline || experiments.filter((experiment) => experiment?.id === 'baseline').length !== 1) {
    issues.push(issue('BASELINE_COUNT', 'Exactly one experiment must have the id "baseline".', 'id'));
  }

  const nodeOrders = experiments
    .filter((experiment) => Array.isArray(experiment?.graph?.nodes))
    .map((experiment) => experiment.graph.nodes.map((node) => node.id));
  if (nodeOrders.length > 0) {
    const reference = nodeOrders[0];
    if (nodeOrders.some((order) => !sameOrder(order, reference))) {
      issues.push(
        issue('NODE_ORDER_MISMATCH', 'Every experiment must use the same pages in the same order.', 'graph.nodes'),
      );
    }
  }

  const optionSets = experiments
    .map((experiment) => experiment?.options)
    .filter((options) => options !== null && options !== undefined);
  if (optionSets.length > 1) {
    const reference = optionSets[0];
    if (optionSets.some((options) => !sameOptions(options, reference))) {
      issues.push(
        issue('OPTIONS_MISMATCH', 'Every experiment must use identical mathematical options.', 'options'),
      );
    }
  }

  if (baseline && Array.isArray(baseline.graph?.edges)) {
    const baselineKeys = new Set(
      baseline.graph.edges.map((edge) => `${edge.source}\u0000${edge.target}`),
    );
    for (const experiment of experiments) {
      if (experiment === baseline || !experiment?.changes) {
        continue;
      }
      const afterKeys = new Set(
        experiment.graph.edges.map((edge) => `${edge.source}\u0000${edge.target}`),
      );
      const expectedAdd = [...afterKeys].filter((key) => !baselineKeys.has(key)).sort();
      const expectedRemove = [...baselineKeys].filter((key) => !afterKeys.has(key)).sort();
      const recordedAdd = experiment.changes.add
        .map((edge) => `${edge.source}\u0000${edge.target}`)
        .sort();
      const recordedRemove = experiment.changes.remove
        .map((edge) => `${edge.source}\u0000${edge.target}`)
        .sort();
      if (
        expectedAdd.length !== recordedAdd.length ||
        expectedRemove.length !== recordedRemove.length ||
        expectedAdd.some((key, index) => key !== recordedAdd[index]) ||
        expectedRemove.some((key, index) => key !== recordedRemove[index])
      ) {
        issues.push(
          issue(
            'CHANGES_MISMATCH',
            `${experiment.id}: changes do not match the edge difference from the baseline.`,
            'changes',
          ),
        );
      }
    }
  }

  return { valid: issues.length === 0, issues };
}
