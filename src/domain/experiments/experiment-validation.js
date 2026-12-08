/**
 * Validation rules for experiments and experiment sets.
 *
 * @module domain/experiments/experiment-validation
 */

import { notImplemented } from '../../utils/not-implemented.js';

/**
 * @typedef {import('./experiment-model.js').Experiment} Experiment
 * @typedef {import('../graph/graph-validation.js').ValidationResult} ValidationResult
 */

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
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 7.
 */
export function validateExperiment(experiment) {
  throw notImplemented('validateExperiment');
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
 *
 * @param {Experiment[]} experiments - Experiments to validate.
 * @returns {ValidationResult} All issues found; never throws for invalid input.
 *
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 7.
 */
export function validateExperimentSet(experiments) {
  throw notImplemented('validateExperimentSet');
}
