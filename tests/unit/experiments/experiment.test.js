import { describe, expect, it } from 'vitest';

import { createGraph, getIncomingEdges, getOutgoingEdges } from '../../../src/domain/graph/graph-model.js';
import {
  createExperiment,
  markResultsStale,
  withResults,
} from '../../../src/domain/experiments/experiment-model.js';
import {
  validateExperiment,
  validateExperimentSet,
} from '../../../src/domain/experiments/experiment-validation.js';
import {
  compareExperiments,
  createExperimentSet,
  runExperiment,
  runExperimentSet,
} from '../../../src/services/experiment-service.js';
import { EXPERIMENT_SPECS } from '../../../src/data/experiments/index.js';

/**
 * The three-page example used for model tests.
 *
 * @returns {import('../../../src/domain/graph/graph-model.js').WebGraph} Graph.
 */
function threePageGraph() {
  return createGraph(
    [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' },
      { id: 'c', label: 'C' },
    ],
    [
      { source: 'a', target: 'b' },
      { source: 'a', target: 'c' },
      { source: 'b', target: 'c' },
      { source: 'c', target: 'a' },
    ],
  );
}

/**
 * Builds a valid experiment with a two-page graph.
 *
 * @param {string} [id] - Experiment id.
 * @returns {object} Experiment.
 */
function smallExperiment(id = 'baseline') {
  return createExperiment({
    id,
    name: 'Small',
    description: 'A small experiment.',
    graph: threePageGraph(),
  });
}

/**
 * Creates a runnable three-experiment set with six pages.
 *
 * @returns {object[]} Experiments.
 */
function shippedSet() {
  return createExperimentSet(EXPERIMENT_SPECS);
}

describe('experiment model', () => {
  it('creates an experiment with unset results and an independent graph', () => {
    const source = threePageGraph();
    const experiment = createExperiment({
      id: 'baseline',
      name: 'Baseline',
      description: 'Reference.',
      graph: source,
    });
    expect(experiment.nodeIds).toBeNull();
    expect(experiment.scores).toBeNull();
    expect(experiment.ranking).toBeNull();
    expect(experiment.options).toBeNull();
    expect(experiment.changes).toBeNull();
    expect(experiment.resultsStale).toBe(false);
    expect(experiment.graph).not.toBe(source);
    experiment.graph.nodes[0].label = 'Changed';
    expect(source.nodes[0].label).toBe('A');
  });

  it('copies a hyperlink diff', () => {
    const experiment = createExperiment({
      id: 'modification-1',
      name: 'Modification',
      description: 'Adds a link.',
      graph: threePageGraph(),
      changes: { add: [{ source: 'a', target: 'b' }], remove: [] },
    });
    expect(experiment.changes).toEqual({ add: [{ source: 'a', target: 'b' }], remove: [] });
  });

  it('requires id, name, description and graph', () => {
    expect(() => createExperiment({ id: '', name: 'N', description: 'D', graph: threePageGraph() })).toThrowError(TypeError);
    expect(() => createExperiment({ id: 'x', name: '', description: 'D', graph: threePageGraph() })).toThrowError(TypeError);
    expect(() => createExperiment({ id: 'x', name: 'N', description: '', graph: threePageGraph() })).toThrowError(TypeError);
    expect(() => createExperiment({ id: 'x', name: 'N', description: 'D' })).toThrowError(TypeError);
  });

  it('attaches results without mutating the input experiment', () => {
    const experiment = smallExperiment();
    const result = {
      nodeIds: ['a', 'b', 'c'],
      scores: [0.4, 0.3, 0.3],
      iterationHistory: [
        [1 / 3, 1 / 3, 1 / 3],
        [0.4, 0.3, 0.3],
      ],
      distances: [0, 0.05],
      ranking: [
        { nodeId: 'a', index: 0, score: 0.4, rank: 1 },
        { nodeId: 'b', index: 1, score: 0.3, rank: 2 },
        { nodeId: 'c', index: 2, score: 0.3, rank: 3 },
      ],
      iterationCount: 1,
      converged: true,
      convergedBy: 'tolerance',
      options: {
        dampingFactor: 0.85,
        maxIterations: 100,
        tolerance: 1e-9,
        convergenceMode: 'tolerance',
        danglingPolicy: 'uniform',
      },
    };
    const updated = withResults(experiment, result);
    expect(updated).not.toBe(experiment);
    expect(experiment.scores).toBeNull();
    expect(updated.scores).toEqual([0.4, 0.3, 0.3]);
    expect(updated.options.danglingPolicy).toBe('uniform');
    expect(updated.resultsStale).toBe(false);
  });

  it('rejects a result whose vector length does not match the graph', () => {
    const experiment = smallExperiment();
    expect(() =>
      withResults(experiment, {
        nodeIds: ['a', 'b'],
        scores: [0.5, 0.5],
        iterationHistory: [[0.5, 0.5]],
        distances: [0],
        ranking: [],
        iterationCount: 0,
        converged: false,
        convergedBy: 'iterations',
        options: {},
      }),
    ).toThrowError(/3 pages/);
  });

  it('marks results stale without discarding them', () => {
    const experiment = { ...smallExperiment(), scores: [1 / 3, 1 / 3, 1 / 3] };
    const stale = markResultsStale(experiment);
    expect(stale.resultsStale).toBe(true);
    expect(stale.scores).toEqual([1 / 3, 1 / 3, 1 / 3]);
    expect(experiment.resultsStale).toBe(false);
  });
});

describe('experiment validation', () => {
  it('accepts a well-formed shipped set', () => {
    const experiments = shippedSet();
    expect(validateExperimentSet(experiments)).toEqual({ valid: true, issues: [] });
    for (const experiment of experiments) {
      expect(validateExperiment(experiment).valid).toBe(true);
    }
  });

  it('requires nodeIds and options once scores exist', () => {
    const experiment = smallExperiment();
    const scored = { ...experiment, scores: [0.4, 0.3, 0.3] };
    const noNodeIds = validateExperiment(scored);
    expect(noNodeIds.issues.map((entry) => entry.code)).toContain('MISSING_NODE_IDS');
    expect(noNodeIds.issues.map((entry) => entry.code)).toContain('MISSING_OPTIONS');

    const withIds = validateExperiment({
      ...scored,
      nodeIds: ['a', 'b', 'c'],
      options: null,
    });
    expect(withIds.issues.map((entry) => entry.code)).toContain('MISSING_OPTIONS');
  });

  it('rejects a score length mismatch and invalid rankings', () => {
    const experiment = smallExperiment();
    const scored = {
      ...experiment,
      scores: [0.5, 0.5],
      nodeIds: ['a', 'b', 'c'],
      options: {
        dampingFactor: 0.85,
        maxIterations: 100,
        tolerance: 1e-9,
        convergenceMode: 'tolerance',
        danglingPolicy: 'uniform',
      },
      ranking: [
        { nodeId: 'a', index: 0, score: 0.5, rank: 1 },
        { nodeId: 'b', index: 1, score: 0.5, rank: 1 },
      ],
    };
    const codes = validateExperiment(scored).issues.map((entry) => entry.code);
    expect(codes).toContain('SCORE_LENGTH_MISMATCH');
    expect(codes).toContain('INVALID_RANKING');
  });

  it('rejects the wrong number of experiments and a missing baseline', () => {
    expect(validateExperimentSet([smallExperiment()]).issues.map((entry) => entry.code)).toContain(
      'EXPERIMENT_COUNT',
    );
    const four = [smallExperiment('baseline'), smallExperiment('m1'), smallExperiment('m2'), smallExperiment('m3')];
    expect(validateExperimentSet(four).issues.map((entry) => entry.code)).toContain('EXPERIMENT_COUNT');
    const noBaseline = [smallExperiment('a'), smallExperiment('b'), smallExperiment('c')];
    expect(validateExperimentSet(noBaseline).issues.map((entry) => entry.code)).toContain('BASELINE_COUNT');
  });

  it('rejects different node orders and different options', () => {
    const base = smallExperiment('baseline');
    const other = smallExperiment('modification-1');
    const reordered = {
      ...other,
      graph: {
        nodes: [other.graph.nodes[1], other.graph.nodes[0], other.graph.nodes[2]],
        edges: other.graph.edges,
      },
    };
    const orderIssues = validateExperimentSet([base, reordered, smallExperiment('modification-2')]);
    expect(orderIssues.issues.map((entry) => entry.code)).toContain('NODE_ORDER_MISMATCH');

    const options = {
      dampingFactor: 0.85,
      maxIterations: 100,
      tolerance: 1e-9,
      convergenceMode: 'tolerance',
      danglingPolicy: 'uniform',
    };
    const scoredBase = { ...base, nodeIds: ['a', 'b', 'c'], scores: [1 / 3, 1 / 3, 1 / 3], ranking: [
      { nodeId: 'a', index: 0, score: 1 / 3, rank: 1 },
      { nodeId: 'b', index: 1, score: 1 / 3, rank: 2 },
      { nodeId: 'c', index: 2, score: 1 / 3, rank: 3 },
    ], options };
    const scoredOther = { ...other, nodeIds: ['a', 'b', 'c'], scores: [1 / 3, 1 / 3, 1 / 3], ranking: scoredBase.ranking, options: { ...options, dampingFactor: 0.5 } };
    const optionIssues = validateExperimentSet([scoredBase, scoredOther, smallExperiment('modification-2')]);
    expect(optionIssues.issues.map((entry) => entry.code)).toContain('OPTIONS_MISMATCH');
  });

  it('rejects changes that do not match the baseline diff', () => {
    const changed = {
      ...smallExperiment('modification-1'),
      changes: { add: [{ source: 'b', target: 'a' }], remove: [] },
    };
    const codes = validateExperimentSet([
      smallExperiment('baseline'),
      changed,
      smallExperiment('modification-2'),
    ]).issues.map((entry) => entry.code);
    expect(codes).toContain('CHANGES_MISMATCH');
  });
});

describe('experiment service', () => {
  it('creates independent graphs for the three experiments', () => {
    const experiments = shippedSet();
    expect(experiments).toHaveLength(3);
    expect(experiments[0].id).toBe('baseline');
    expect(experiments[0].graph).not.toBe(experiments[1].graph);
    experiments[0].graph.nodes[0].label = 'Changed';
    expect(experiments[1].graph.nodes[0].label).toBe('Home');
  });

  it('runs every experiment with the same options and valid vectors', () => {
    const run = runExperimentSet(shippedSet());
    for (const experiment of run) {
      expect(experiment.scores.reduce((sum, value) => sum + value, 0)).toBeCloseTo(1, 12);
      expect(experiment.ranking).toHaveLength(6);
      expect(experiment.options).toEqual(run[0].options);
      expect(experiment.iterationCount).toBeGreaterThan(0);
      expect(['tolerance', 'iterations', 'max-iterations']).toContain(experiment.convergedBy);
    }
  });

  it('produces a meaningful, conserved comparison', () => {
    const run = runExperimentSet(shippedSet());
    const comparison = compareExperiments(run);
    expect(comparison.baselineId).toBe('baseline');
    expect(comparison.experiments).toHaveLength(3);

    const baselineRow = comparison.experiments[0];
    expect(baselineRow.scoreDeltas.every((delta) => delta === 0)).toBe(true);
    expect(baselineRow.rankChanges.every((change) => change.rankDelta === 0)).toBe(true);

    for (const row of comparison.experiments) {
      expect(row.scoreDeltas.reduce((sum, delta) => sum + delta, 0)).toBeCloseTo(0, 9);
    }

    const modificationOne = comparison.experiments[1];
    const modificationTwo = comparison.experiments[2];
    expect(modificationOne.changes.add).toEqual([{ source: 'home', target: 'support' }]);
    expect(modificationTwo.changes.remove).toEqual([{ source: 'home', target: 'docs' }]);
    expect(modificationOne.rankChanges.some((change) => change.rankDelta !== 0)).toBe(true);
    expect(modificationTwo.rankChanges.some((change) => change.rankDelta !== 0)).toBe(true);
  });

  it('shows the educational direction of each shipped modification', () => {
    const run = runExperimentSet(shippedSet());
    const [baseline, first, second] = run;
    const baselineScores = new Map(baseline.nodeIds.map((id, index) => [id, baseline.scores[index]]));
    const firstScores = new Map(first.nodeIds.map((id, index) => [id, first.scores[index]]));
    const secondScores = new Map(second.nodeIds.map((id, index) => [id, second.scores[index]]));

    expect(firstScores.get('support')).toBeGreaterThan(baselineScores.get('support'));
    expect(secondScores.get('docs')).toBeLessThan(baselineScores.get('docs'));
  });

  it('refuses to compare missing results and mismatched options', () => {
    const experiments = shippedSet();
    let missing;
    try {
      compareExperiments(experiments);
    } catch (error) {
      missing = error;
    }
    expect(missing.code).toBe('ERR_EXPERIMENTS_NOT_RUN');

    const runOne = [runExperiment(experiments[0]), experiments[1], experiments[2]];
    expect(() => compareExperiments(runOne)).toThrowError(/no results/);

    const run = runExperimentSet(experiments);
    const changed = { ...run[2], options: { ...run[2].options, dampingFactor: 0.5 } };
    let mismatch;
    try {
      compareExperiments([run[0], run[1], changed]);
    } catch (error) {
      mismatch = error;
    }
    expect(mismatch.code).toBe('ERR_OPTIONS_MISMATCH');
  });

  it('refuses to compare different page sets', () => {
    const run = runExperimentSet(shippedSet());
    const reordered = {
      ...run[2],
      graph: {
        nodes: [run[2].graph.nodes[1], run[2].graph.nodes[0], ...run[2].graph.nodes.slice(2)],
        edges: run[2].graph.edges,
      },
    };
    let caught;
    try {
      compareExperiments([run[0], run[1], reordered]);
    } catch (error) {
      caught = error;
    }
    expect(caught.code).toBe('ERR_NODE_SET_MISMATCH');
  });

  it('ships the baseline with a dangling page and a page with no inbound links', () => {
    const baseline = shippedSet()[0].graph;
    expect(getOutgoingEdges(baseline, 'support')).toEqual([]);
    expect(getIncomingEdges(baseline, 'store')).toEqual([]);
    expect(getIncomingEdges(baseline, 'home').length).toBeGreaterThan(1);
  });

  it('never stores computed results in the shipped data', () => {
    for (const spec of EXPERIMENT_SPECS) {
      expect(spec.scores).toBeUndefined();
      expect(spec.ranking).toBeUndefined();
      expect(spec.iterationCount).toBeUndefined();
      expect(spec.graph).toBeDefined();
    }
  });

  it('enforces the eight-page project limit through the service', () => {
    const tooMany = createExperiment({
      id: 'x',
      name: 'Too many',
      description: 'Nine pages.',
      graph: createGraph(
        Array.from({ length: 9 }, (_, index) => ({ id: `p${index}`, label: `P${index}` })),
        [],
      ),
    });
    expect(validateExperiment(tooMany).issues.map((entry) => entry.code)).toContain(
      'NODE_COUNT_OUT_OF_SCOPE',
    );
  });
});
