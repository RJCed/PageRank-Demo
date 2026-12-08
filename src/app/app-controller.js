/**
 * Application controller.
 *
 * Owns the wiring: it initialises the three experiments, builds the page frame,
 * creates the panels, subscribes to the state store and forwards user actions to
 * the services. It contains no mathematics and no rendering details.
 *
 * @module app/app-controller
 */

import { APP_CONFIG } from '../config/app-config.js';
import { resolvePagerankOptions } from '../config/pagerank-config.js';
import { EXPERIMENT_SPECS } from '../data/experiments/index.js';
import { markResultsStale } from '../domain/experiments/experiment-model.js';
import {
  compareExperiments,
  createExperimentSet,
  runExperimentSet,
} from '../services/experiment-service.js';
import {
  buildMatrixView,
  createIterationRun,
  rankScores,
} from '../services/pagerank-service.js';
import {
  addHyperlink,
  addNode,
  removeHyperlink,
  removeNode,
  renameNode,
} from '../services/graph-service.js';
import { createAnimationController } from '../visualization/animation/animation-controller.js';
import { createGraphPanel } from '../ui/panels/graph-panel.js';
import { createSimulationPanel } from '../ui/panels/simulation-panel.js';
import { createResultsPanel } from '../ui/panels/results-panel.js';
import { createComparisonPanel } from '../ui/panels/comparison-panel.js';
import { createMatrixPanel } from '../ui/panels/matrix-panel.js';
import { createExplanationPanel } from '../ui/panels/explanation-panel.js';
import { createButton, createIconButton } from '../ui/components/controls.js';
import { createIcon } from '../ui/components/icons.js';
import { createHelpDialog } from '../ui/components/help-dialog.js';
import { createToastRegion } from '../ui/components/toast.js';

const MAX_UNDO = 30;
const THEME_KEY = 'pagerank-studio-theme';

/**
 * Handle returned by {@link createAppController}.
 *
 * @typedef {object} AppController
 * @property {() => void} start - Builds the frame and renders the initial state.
 * @property {() => void} destroy - Releases timers, subscriptions and DOM.
 */

/**
 * Creates an error with a stable code.
 *
 * @param {string} code - Error code.
 * @param {string} message - Message.
 * @returns {Error} Error.
 */
function appError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

/**
 * Creates the application controller.
 *
 * @param {object} options - Controller dependencies.
 * @param {HTMLElement} options.mountElement - Element that receives the interface.
 * @param {ReturnType<import('./app-state.js').createAppState>} options.state - State store.
 * @returns {AppController} Controller handle.
 *
 * @throws {TypeError} If `mountElement` or `state` is missing.
 */
export function createAppController({ mountElement, state }) {
  if (!mountElement || typeof mountElement.replaceChildren !== 'function') {
    throw new TypeError('createAppController requires a mountElement HTMLElement.');
  }
  if (!state || typeof state.subscribe !== 'function' || typeof state.getState !== 'function') {
    throw new TypeError('createAppController requires a state store with getState/subscribe.');
  }

  /** @type {Array<{ element: HTMLElement, render: Function, destroy: Function }>} */
  let panels = [];
  /** @type {null | (() => void)} */
  let unsubscribe = null;
  /** @type {ReturnType<typeof createHelpDialog>|null} */
  let helpDialog = null;
  /** @type {ReturnType<typeof createToastRegion>|null} */
  let toast = null;
  /** @type {HTMLButtonElement|null} */
  let themeButton = null;
  let started = false;
  let currentTheme = 'light';

  /** @type {ReturnType<typeof createIterationRun>|null} */
  let iterationRun = null;
  /** @type {object|null} */
  let finalMeta = null;
  /** @type {Array<{experiments: object[], activeExperimentId: string|null, comparison: object|null}>} */
  const undoStack = [];

  const animation = createAnimationController({
    frameDurationMs: APP_CONFIG.playbackFrameMs,
  });

  const read = () => state.getState();
  const activeExperiment = (snapshot = read()) =>
    snapshot.experiments.find((experiment) => experiment.id === snapshot.activeExperimentId) ?? null;

  /**
   * Returns the resolved options for the next run.
   *
   * @returns {object} Frozen options.
   */
  function options() {
    return resolvePagerankOptions(read().pagerankOptions ?? {});
  }

  /**
   * Saves the current graphs so an edit can be undone.
   *
   * @returns {void}
   */
  function pushUndo() {
    const snapshot = read();
    undoStack.push({
      experiments: snapshot.experiments,
      activeExperimentId: snapshot.activeExperimentId,
      comparison: snapshot.comparison,
    });
    if (undoStack.length > MAX_UNDO) {
      undoStack.shift();
    }
  }

  /**
   * Shows a transient message.
   *
   * @param {string} message - Text.
   * @param {'info'|'warning'|'error'} [tone] - Tone.
   * @returns {void}
   */
  function notify(message, tone = 'info') {
    toast?.show(message, tone);
  }

  const warningCodes = new Set([
    'ERR_DUPLICATE_EDGE',
    'ERR_EDGE_NOT_FOUND',
    'ERR_UNKNOWN_NODE',
    'ERR_NODE_LIMIT',
    'ERR_INVALID_LABEL',
    'ERR_INVALID_NODE_ID',
    'ERR_LAST_NODE',
    'ERR_DUPLICATE_NODE_ID',
    'ERR_NOT_DANGLING_COLUMN',
  ]);

  /**
   * Reports an action failure without breaking the page.
   *
   * @param {unknown} error - Caught error.
   * @returns {void}
   */
  function report(error) {
    const message = error instanceof Error ? error.message : String(error);
    const code = error && typeof error === 'object' ? error.code : null;
    if (warningCodes.has(code)) {
      notify(message, 'warning');
      return;
    }
    console.error('PageRank Studio action failed:', error);
    notify(message, 'error');
    state.update({ error: message });
  }

  /**
   * Wraps an action so a failure becomes a visible message.
   *
   * @template {(...args: any[]) => any} T
   * @param {T} action - Action to wrap.
   * @returns {T} Wrapped action.
   */
  function guard(action) {
    return /** @type {T} */ (
      (...args) => {
        try {
          return action(...args);
        } catch (error) {
          report(error);
          return undefined;
        }
      }
    );
  }

  /**
   * Returns the fields of an experiment with its results removed.
   *
   * @param {object} experiment - Experiment.
   * @param {object} graph - New graph.
   * @param {boolean} stale - Whether to mark the cleared results as stale.
   * @returns {object} Experiment.
   */
  function clearResults(experiment, graph, stale) {
    return {
      ...experiment,
      graph,
      nodeIds: null,
      scores: null,
      iterationHistory: null,
      distances: null,
      ranking: null,
      iterationCount: null,
      converged: null,
      convergedBy: null,
      options: null,
      resultsStale: stale,
    };
  }

  /**
   * Returns the metadata for a completed experiment.
   *
   * @param {object} experiment - Experiment with results.
   * @returns {object} Frame metadata.
   */
  function metaFromExperiment(experiment) {
    return {
      iterationCount: experiment.iterationCount ?? 0,
      converged: Boolean(experiment.converged),
      convergedBy: experiment.convergedBy,
      finished: true,
      options: { ...(experiment.options ?? {}) },
    };
  }

  /**
   * Describes how a finished run stopped.
   *
   * @param {{ converged: boolean, convergedBy: string|null, iterationCount: number }} result - Run metadata.
   * @returns {string} Human-readable completion message.
   */
  function completionMessage(result) {
    if (result.converged) {
      return `Converged in ${result.iterationCount} iterations.`;
    }
    if (result.convergedBy === 'iterations') {
      return `Stopped after the configured ${result.iterationCount} iterations.`;
    }
    return `Stopped at the ${result.iterationCount}-iteration safety cap without meeting the tolerance.`;
  }

  /**
   * Clears every simulation field.
   *
   * @returns {object} State patch.
   */
  function resetRunPatch() {
    return {
      iterationIndex: 0,
      currentVector: null,
      scores: null,
      ranking: null,
      iterationHistory: null,
      distances: null,
      resultMeta: null,
      simulationStatus: 'idle',
    };
  }

  /**
   * Creates the state patch that displays an experiment's cached results.
   *
   * @param {object} experiment - Experiment.
   * @param {object} resolvedOptions - Current options.
   * @returns {object} State patch.
   */
  function loadExperimentPatch(experiment, resolvedOptions) {
    if (!Array.isArray(experiment.scores) || !Array.isArray(experiment.iterationHistory)) {
      return {
        ...resetRunPatch(),
        graph: experiment.graph,
        matrixView: buildMatrixView(experiment.graph, resolvedOptions),
        simulationStatus: experiment.resultsStale ? 'stale' : 'idle',
      };
    }

    const history = experiment.iterationHistory;
    const distances = Array.isArray(experiment.distances)
      ? experiment.distances
      : history.map(() => 0);
    const last = history.length - 1;
    const meta = metaFromExperiment(experiment);
    finalMeta = meta;
    return {
      graph: experiment.graph,
      matrixView: buildMatrixView(experiment.graph, resolvedOptions),
      iterationIndex: last,
      currentVector: history[last],
      scores: experiment.scores,
      ranking: experiment.ranking,
      iterationHistory: history,
      distances,
      resultMeta: meta,
      simulationStatus: experiment.resultsStale
        ? 'stale'
        : experiment.converged
          ? 'converged'
          : 'limit',
    };
  }

  /**
   * Returns a human label for a page.
   *
   * @param {string} nodeId - Page id.
   * @returns {string} Label, or the id.
   */
  function labelFor(nodeId) {
    return read().graph?.nodes.find((node) => node.id === nodeId)?.label ?? nodeId;
  }

  /**
   * Generates a readable, unused page identity.
   *
   * @param {object} graph - Current graph.
   * @returns {{id: string, label: string}} Identity.
   */
  function nextPageIdentity(graph) {
    const usedIds = new Set(read().experiments.flatMap((experiment) => experiment.graph.nodes.map((node) => node.id)));
    const usedLabels = new Set(
      read().experiments.flatMap((experiment) => experiment.graph.nodes.map((node) => node.label)),
    );
    for (let index = graph.nodes.length; index < 26; index += 1) {
      const letter = String.fromCharCode(65 + index);
      const id = `page-${letter.toLowerCase()}`;
      const label = `Page ${letter}`;
      if (!usedIds.has(id) && !usedLabels.has(label)) {
        return { id, label };
      }
    }
    let counter = 1;
    while (usedIds.has(`page-${counter}`) || usedLabels.has(`Page ${counter}`)) {
      counter += 1;
    }
    return { id: `page-${counter}`, label: `Page ${counter}` };
  }

  // -------------------------------------------------------------------------
  // Graph editing
  // -------------------------------------------------------------------------

  /**
   * Adds a page to every experiment. The page set is shared so the three
   * networks stay comparable; only links differ.
   *
   * @returns {void}
   */
  function addPage() {
    const snapshot = read();
    const graph = snapshot.graph;
    if (!graph) {
      return;
    }
    if (graph.nodes.length >= APP_CONFIG.maxPages) {
      notify(
        `This project supports a maximum of ${APP_CONFIG.maxPages} pages. Delete one before adding another.`,
        'warning',
      );
      return;
    }

    const identity = nextPageIdentity(graph);
    const nextGraphs = snapshot.experiments.map((experiment) =>
      addNode(experiment.graph, { id: identity.id, label: identity.label }),
    );
    const hadResults =
      snapshot.experiments.some((experiment) => Array.isArray(experiment.scores)) ||
      Boolean(snapshot.iterationHistory);

    pushUndo();
    const experiments = snapshot.experiments.map((experiment, index) =>
      clearResults(experiment, nextGraphs[index], hadResults || experiment.resultsStale),
    );
    const active = experiments.find((experiment) => experiment.id === snapshot.activeExperimentId);
    iterationRun = null;
    finalMeta = null;
    animation.stop();
    state.update({
      experiments,
      graph: active.graph,
      matrixView: buildMatrixView(active.graph, options()),
      ...resetRunPatch(),
      comparison: null,
      selectedNodeId: identity.id,
      selectedEdge: null,
      connectionMode: false,
      connectionSourceId: null,
      simulationStatus: hadResults ? 'stale' : 'idle',
      error: null,
    });
    notify(`Added ${identity.label}.`);
  }

  /**
   * Deletes a page and all of its links from every experiment.
   *
   * @param {string} nodeId - Page id.
   * @returns {void}
   */
  function deleteNode(nodeId) {
    const snapshot = read();
    const graph = snapshot.graph;
    const node = graph?.nodes.find((entry) => entry.id === nodeId);
    if (!node) {
      return;
    }
    if (graph.nodes.length <= APP_CONFIG.minPages) {
      notify('A network needs at least one page.', 'warning');
      return;
    }

    const nextGraphs = snapshot.experiments.map((experiment) =>
      removeNode(experiment.graph, nodeId),
    );
    const hadResults =
      snapshot.experiments.some((experiment) => Array.isArray(experiment.scores)) ||
      Boolean(snapshot.iterationHistory);
    pushUndo();
    const experiments = snapshot.experiments.map((experiment, index) =>
      clearResults(experiment, nextGraphs[index], hadResults || experiment.resultsStale),
    );
    const active = experiments.find((experiment) => experiment.id === snapshot.activeExperimentId);
    iterationRun = null;
    finalMeta = null;
    animation.stop();
    state.update({
      experiments,
      graph: active.graph,
      matrixView: buildMatrixView(active.graph, options()),
      ...resetRunPatch(),
      comparison: null,
      selectedNodeId: snapshot.selectedNodeId === nodeId ? null : snapshot.selectedNodeId,
      selectedEdge: null,
      connectionMode: false,
      connectionSourceId: null,
      simulationStatus: hadResults ? 'stale' : 'idle',
      error: null,
    });
    notify(`Deleted ${node.label}. Undo restores it.`);
  }

  /**
   * Adds a link to the active experiment, or explains why it cannot.
   *
   * @param {{source: string, target: string}} edge - Link to add.
   * @returns {void}
   */
  function addLink(edge) {
    const snapshot = read();
    const active = activeExperiment(snapshot);
    if (!active) {
      return;
    }
    const nextGraph = addHyperlink(active.graph, edge);
    const hadResults = Boolean(active.scores) || Boolean(snapshot.iterationHistory);
    pushUndo();
    const experiments = snapshot.experiments.map((experiment) =>
      experiment.id === active.id
        ? {
            ...experiment,
            graph: nextGraph,
            resultsStale: hadResults ? true : experiment.resultsStale,
          }
        : experiment,
    );
    const comparison = snapshot.comparison
      ? {
          ...snapshot.comparison,
          experiments: snapshot.comparison.experiments.map((row) =>
            row.experimentId === active.id ? { ...row, resultsStale: true } : row,
          ),
        }
      : null;
    iterationRun = null;
    animation.stop();
    state.update({
      experiments,
      graph: nextGraph,
      matrixView: buildMatrixView(nextGraph, options()),
      comparison,
      selectedNodeId: null,
      selectedEdge: edge,
      connectionMode: false,
      connectionSourceId: null,
      simulationStatus: hadResults ? 'stale' : snapshot.simulationStatus,
      error: null,
    });
    notify(`Link added: ${labelFor(edge.source)} → ${labelFor(edge.target)}.`);
  }

  /**
   * Removes a link from the active experiment.
   *
   * @param {{source: string, target: string}} edge - Link to remove.
   * @returns {void}
   */
  function deleteLink(edge) {
    const snapshot = read();
    const active = activeExperiment(snapshot);
    if (!active) {
      return;
    }
    const nextGraph = removeHyperlink(active.graph, edge);
    const hadResults = Boolean(active.scores) || Boolean(snapshot.iterationHistory);
    pushUndo();
    const experiments = snapshot.experiments.map((experiment) =>
      experiment.id === active.id
        ? {
            ...experiment,
            graph: nextGraph,
            resultsStale: hadResults ? true : experiment.resultsStale,
          }
        : experiment,
    );
    const comparison = snapshot.comparison
      ? {
          ...snapshot.comparison,
          experiments: snapshot.comparison.experiments.map((row) =>
            row.experimentId === active.id ? { ...row, resultsStale: true } : row,
          ),
        }
      : null;
    const selectedEdge =
      snapshot.selectedEdge &&
      snapshot.selectedEdge.source === edge.source &&
      snapshot.selectedEdge.target === edge.target
        ? null
        : snapshot.selectedEdge;
    iterationRun = null;
    animation.stop();
    state.update({
      experiments,
      graph: nextGraph,
      matrixView: buildMatrixView(nextGraph, options()),
      comparison,
      selectedEdge,
      selectedNodeId: snapshot.selectedNodeId,
      simulationStatus: hadResults ? 'stale' : snapshot.simulationStatus,
      error: null,
    });
    notify('Link removed. Undo restores it.');
  }

  /**
   * Renames a page everywhere. Labels do not affect the mathematics.
   *
   * @param {string} nodeId - Page id.
   * @param {string} label - New label.
   * @returns {void}
   */
  function rename(nodeId, label) {
    const snapshot = read();
    const current = snapshot.graph?.nodes.find((node) => node.id === nodeId);
    if (!current) {
      return;
    }
    const trimmed = String(label).trim();
    if (!trimmed || trimmed === current.label) {
      return;
    }
    const nextGraphs = snapshot.experiments.map((experiment) =>
      renameNode(experiment.graph, nodeId, trimmed),
    );
    pushUndo();
    const experiments = snapshot.experiments.map((experiment, index) => ({
      ...experiment,
      graph: nextGraphs[index],
    }));
    const active = experiments.find((experiment) => experiment.id === snapshot.activeExperimentId);
    state.update({
      experiments,
      graph: active.graph,
      selectedNodeId: nodeId,
      selectedEdge: null,
      error: null,
    });
    notify(`Renamed ${current.label} to ${trimmed}.`);
  }

  // -------------------------------------------------------------------------
  // Selection and link mode
  // -------------------------------------------------------------------------

  /**
   * Selects a page or, in link mode, acts as a link endpoint.
   *
   * @param {string} nodeId - Page id.
   * @returns {void}
   */
  function selectNode(nodeId) {
    const snapshot = read();
    if (snapshot.connectionMode) {
      connectNode(nodeId);
      return;
    }
    state.update({ selectedNodeId: nodeId, selectedEdge: null, error: null });
  }

  /**
   * Selects a hyperlink.
   *
   * @param {{source: string, target: string}} edge - Link.
   * @returns {void}
   */
  function selectEdge(edge) {
    state.update({
      selectedEdge: edge,
      selectedNodeId: null,
      connectionMode: false,
      connectionSourceId: null,
      error: null,
    });
  }

  /**
   * Handles a click on empty canvas.
   *
   * @returns {void}
   */
  function backgroundClick() {
    const snapshot = read();
    if (snapshot.connectionMode) {
      state.update({ connectionMode: false, connectionSourceId: null });
      return;
    }
    state.update({ selectedNodeId: null, selectedEdge: null });
  }

  /**
   * Handles Escape.
   *
   * @returns {void}
   */
  function escape() {
    const snapshot = read();
    if (snapshot.connectionMode) {
      state.update({ connectionMode: false, connectionSourceId: null });
      return;
    }
    state.update({ selectedNodeId: null, selectedEdge: null });
  }

  /**
   * Cancels link creation.
   *
   * @returns {void}
   */
  function cancelConnection() {
    state.update({ connectionMode: false, connectionSourceId: null });
  }

  /**
   * Starts or stops link creation.
   *
   * @returns {void}
   */
  function toggleConnection() {
    const snapshot = read();
    if (snapshot.connectionMode) {
      cancelConnection();
      return;
    }
    if (!snapshot.graph || snapshot.graph.nodes.length < 2) {
      notify('Add a second page before creating a link.', 'warning');
      return;
    }
    const source = snapshot.selectedNodeId;
    state.update({
      connectionMode: true,
      connectionSourceId: source,
      selectedEdge: null,
      error: null,
    });
    notify(
      source
        ? `Choose the destination for ${labelFor(source)}.`
        : 'Choose the page that contains the new link.',
    );
  }

  /**
   * Starts link creation from a specific page.
   *
   * @param {string} nodeId - Source page.
   * @returns {void}
   */
  function startConnection(nodeId) {
    const snapshot = read();
    if (!snapshot.graph || snapshot.graph.nodes.length < 2) {
      notify('Add a second page before creating a link.', 'warning');
      return;
    }
    state.update({
      connectionMode: true,
      connectionSourceId: nodeId,
      selectedNodeId: nodeId,
      selectedEdge: null,
      error: null,
    });
    notify(`Choose the destination for ${labelFor(nodeId)}.`);
  }

  /**
   * Adds a link between two pages and reports why it could not be added.
   *
   * @param {string} sourceId - Page that contains the link.
   * @param {string} targetId - Page that receives the link.
   * @returns {void}
   */
  function connectNodes(sourceId, targetId) {
    if (sourceId === targetId) {
      notify('A page cannot link to itself. Choose a different destination.', 'warning');
      return;
    }
    try {
      addLink({ source: sourceId, target: targetId });
    } catch (error) {
      if (error && error.code === 'ERR_DUPLICATE_EDGE') {
        notify(
          `${labelFor(sourceId)} already links to ${labelFor(targetId)}.`,
          'warning',
        );
        return;
      }
      report(error);
    }
  }

  /**
   * Handles a page click while choosing a link.
   *
   * @param {string} nodeId - Clicked page.
   * @returns {void}
   */
  function connectNode(nodeId) {
    const snapshot = read();
    if (!snapshot.connectionMode) {
      selectNode(nodeId);
      return;
    }
    if (!snapshot.connectionSourceId) {
      state.update({ connectionSourceId: nodeId, selectedNodeId: nodeId, error: null });
      notify(`Now choose the destination for ${labelFor(nodeId)}.`);
      return;
    }
    connectNodes(snapshot.connectionSourceId, nodeId);
  }

  /**
   * Deletes whichever item is selected.
   *
   * @returns {void}
   */
  function deleteSelection() {
    const snapshot = read();
    if (snapshot.selectedNodeId) {
      deleteNode(snapshot.selectedNodeId);
      return;
    }
    if (snapshot.selectedEdge) {
      deleteLink(snapshot.selectedEdge);
      return;
    }
    notify('Select a page or a link first.', 'warning');
  }

  // -------------------------------------------------------------------------
  // Simulation
  // -------------------------------------------------------------------------

  /**
   * Stops playback without changing the displayed frame.
   *
   * @returns {void}
   */
  function pause() {
    animation.pause();
    if (read().simulationStatus === 'running') {
      state.update({ simulationStatus: 'paused' });
    }
  }

  /**
   * Runs all three experiments with one resolved option set.
   *
   * @param {object} [config] - Run options.
   * @param {boolean} [config.quiet] - Suppress the completion toast.
   * @returns {object} The computed active experiment.
   */
  function computeEverything(config = {}) {
    const snapshot = read();
    const resolvedOptions = options();
    const experiments = runExperimentSet(snapshot.experiments, resolvedOptions);
    const comparison = compareExperiments(experiments);
    const active =
      experiments.find((experiment) => experiment.id === snapshot.activeExperimentId) ??
      experiments[0];
    if (!active) {
      throw appError('ERR_EXPERIMENT_SET_INVALID', 'There is no active experiment to run.');
    }
    finalMeta = metaFromExperiment(active);
    if (!config.quiet) {
      notify(
        completionMessage(active),
        active.converged ? 'info' : 'warning',
      );
    }
    return { snapshot, resolvedOptions, experiments, comparison, active };
  }

  /**
   * Computes and displays the final PageRank results.
   *
   * @returns {void}
   */
  function runNow() {
    animation.stop();
    iterationRun = null;
    const { resolvedOptions, experiments, comparison, active } = computeEverything();
    state.update({
      experiments,
      graph: active.graph,
      activeExperimentId: active.id,
      matrixView: buildMatrixView(active.graph, resolvedOptions),
      scores: active.scores,
      ranking: active.ranking,
      iterationHistory: active.iterationHistory,
      distances: active.distances,
      iterationIndex: active.iterationCount,
      currentVector: active.iterationHistory[active.iterationCount],
      comparison,
      resultMeta: finalMeta,
      simulationStatus: active.converged ? 'converged' : 'limit',
      connectionMode: false,
      connectionSourceId: null,
      error: null,
    });
  }

  /**
   * Advances one real iteration, or one already-recorded frame.
   *
   * @returns {void}
   */
  function step() {
    const snapshot = read();
    if (snapshot.simulationStatus === 'running') {
      return;
    }
    const active = activeExperiment(snapshot);
    if (!active) {
      return;
    }

    // A completed run or a paused playback can be inspected frame by frame.
    if (
      !iterationRun &&
      Array.isArray(snapshot.iterationHistory) &&
      snapshot.iterationHistory.length > 1 &&
      snapshot.iterationIndex < snapshot.iterationHistory.length - 1 &&
      !active.resultsStale
    ) {
      const nextIndex = snapshot.iterationIndex + 1;
      const vector = snapshot.iterationHistory[nextIndex];
      const isLast = nextIndex === snapshot.iterationHistory.length - 1;
      const meta = isLast ? metaFromExperiment(active) : frameMeta(nextIndex, options());
      state.update({
        iterationIndex: nextIndex,
        currentVector: vector,
        scores: vector,
        ranking: rankScores(snapshot.matrixView?.nodeIds ?? active.nodeIds ?? [], vector),
        resultMeta: meta,
        simulationStatus: isLast ? (meta.converged ? 'converged' : 'limit') : 'paused',
        error: null,
      });
      return;
    }

    if (snapshot.simulationStatus === 'converged' || snapshot.simulationStatus === 'limit') {
      notify('The run is complete. Reset the simulation to step through it again.', 'info');
      return;
    }

    if (iterationRun?.isFinished()) {
      notify('The run is complete. Run PageRank again or reset the simulation.', 'info');
      return;
    }

    const fresh = !iterationRun;
    if (fresh) {
      iterationRun = createIterationRun(active.graph, options());
    }

    const result = iterationRun.next();
    const history = iterationRun.history();
    const distances = iterationRun.distances();
    const isFinished = result.finished;
    const meta = isFinished
      ? {
          iterationCount: result.iterationCount,
          converged: result.converged,
          convergedBy: result.convergedBy,
          finished: true,
          options: iterationRun.options,
        }
      : {
          iterationCount: result.iterationCount,
          converged: false,
          convergedBy: null,
          finished: false,
          options: iterationRun.options,
        };
    if (isFinished) {
      finalMeta = meta;
    }

    const experiments = fresh
      ? snapshot.experiments.map((experiment) =>
          experiment.id === active.id
            ? clearResults(experiment, active.graph, false)
            : experiment,
        )
      : snapshot.experiments;

    state.update({
      experiments,
      graph: active.graph,
      scores: result.vector,
      ranking: rankScores(iterationRun.nodeIds, result.vector),
      iterationHistory: history,
      distances,
      iterationIndex: result.iterationCount,
      currentVector: result.vector,
      comparison: fresh ? null : snapshot.comparison,
      resultMeta: meta,
      simulationStatus: isFinished
        ? result.converged
          ? 'converged'
          : 'limit'
        : 'paused',
      error: null,
    });

    if (isFinished) {
      notify(completionMessage(result), result.converged ? 'info' : 'warning');
    }
  }

  /**
   * Creates a frame metadata object for playback.
   *
   * @param {number} iterationCount - Displayed iteration.
   * @param {object} resolvedOptions - Options.
   * @returns {object} Frame metadata.
   */
  function frameMeta(iterationCount, resolvedOptions) {
    return {
      iterationCount,
      converged: false,
      convergedBy: null,
      finished: false,
      options: { ...resolvedOptions },
    };
  }

  /**
   * Plays (or resumes) already-computed frames.
   *
   * @returns {void}
   */
  function play() {
    const snapshot = read();
    if (snapshot.simulationStatus === 'running') {
      pause();
      return;
    }
    const active = activeExperiment(snapshot);
    if (!active) {
      return;
    }

    const resolvedOptions = options();
    let experiments = snapshot.experiments;
    let comparison = snapshot.comparison;
    let history = snapshot.iterationHistory;
    let distances = snapshot.distances;
    let activeForFrames = active;
    let startIndex = 0;
    const steppedIndex =
      Array.isArray(history) &&
      history.length > 1 &&
      !active.resultsStale &&
      Array.isArray(snapshot.scores)
        ? history.length - 1
        : null;

    const canReplay =
      Array.isArray(history) &&
      history.length > 1 &&
      !active.resultsStale &&
      Array.isArray(active.scores) &&
      Array.isArray(snapshot.scores);

    if (!canReplay) {
      const computed = computeEverything({ quiet: true });
      experiments = computed.experiments;
      comparison = computed.comparison;
      activeForFrames = computed.active;
      history = computed.active.iterationHistory;
      distances = computed.active.distances;
      finalMeta = metaFromExperiment(computed.active);
      startIndex =
        steppedIndex === null
          ? 0
          : Math.min(steppedIndex, computed.active.iterationHistory.length - 1);
    } else {
      finalMeta = metaFromExperiment(activeForFrames);
      startIndex =
        snapshot.simulationStatus === 'paused' && snapshot.iterationIndex < history.length - 1
          ? snapshot.iterationIndex + 1
          : 0;
    }

    if (!Array.isArray(history) || history.length < 2) {
      return;
    }

    const nodeIds = activeForFrames.nodeIds ?? snapshot.matrixView?.nodeIds ?? [];
    const activeGraph = activeForFrames.graph;
    const matrixView = buildMatrixView(activeGraph, resolvedOptions);
    const frames = history.slice(startIndex);
    const initialVector = history[startIndex];

    state.update({
      experiments,
      graph: activeGraph,
      activeExperimentId: activeForFrames.id,
      matrixView,
      scores: history[startIndex],
      currentVector: initialVector,
      ranking: rankScores(nodeIds, initialVector),
      iterationHistory: history,
      distances,
      iterationIndex: startIndex,
      comparison,
      resultMeta: startIndex === history.length - 1 ? finalMeta : frameMeta(startIndex, resolvedOptions),
      simulationStatus: 'running',
      connectionMode: false,
      connectionSourceId: null,
      error: null,
    });

    animation.play(frames, (vector, localIndex) => {
      const index = startIndex + localIndex;
      const isLast = index === history.length - 1;
      const meta = isLast ? finalMeta : frameMeta(index, resolvedOptions);
      state.update({
        iterationIndex: index,
        currentVector: vector,
        scores: vector,
        ranking: rankScores(nodeIds, vector),
        resultMeta: meta,
        simulationStatus: isLast
          ? meta && meta.converged
            ? 'converged'
            : 'limit'
          : 'running',
        error: null,
      });
      if (isLast) {
        notify(completionMessage(meta), meta?.converged ? 'info' : 'warning');
      }
    });
  }

  /**
   * Resets the displayed simulation to the initial state.
   *
   * @returns {void}
   */
  function resetSimulation() {
    animation.stop();
    animation.pause();
    iterationRun = null;
    finalMeta = null;
    state.update({
      ...resetRunPatch(),
      connectionMode: false,
      connectionSourceId: null,
      error: null,
    });
    notify('Simulation reset to the uniform vector.', 'info');
  }

  /**
   * Switches the active experiment and loads its graph and cached results.
   *
   * @param {string} experimentId - Experiment id.
   * @returns {void}
   */
  function setActiveExperiment(experimentId) {
    const snapshot = read();
    if (experimentId === snapshot.activeExperimentId) {
      return;
    }
    const experiment = snapshot.experiments.find((entry) => entry.id === experimentId);
    if (!experiment) {
      return;
    }
    animation.stop();
    animation.pause();
    iterationRun = null;
    finalMeta = null;
    const patch = loadExperimentPatch(experiment, options());
    state.update({
      ...patch,
      activeExperimentId: experiment.id,
      graph: experiment.graph,
      selectedNodeId: null,
      selectedEdge: null,
      connectionMode: false,
      connectionSourceId: null,
      error: null,
    });
  }

  /**
   * Loads an experiment and immediately runs the comparison.
   *
   * @param {string} experimentId - Experiment id.
   * @returns {void}
   */
  function exploreExperiment(experimentId) {
    setActiveExperiment(experimentId);
    runNow();
    notify(`Showing ${read().experiments.find((entry) => entry.id === experimentId)?.name ?? 'the experiment'}.`);
  }

  /**
   * Changes PageRank options and invalidates results computed with the old set.
   *
   * @param {object} overrides - Option keys to replace.
   * @param {string} message - Confirmation shown to the user.
   * @returns {boolean} Whether the options changed.
   */
  function updatePagerankOptions(overrides, message) {
    const snapshot = read();
    const current = snapshot.pagerankOptions ?? {};
    const changed = Object.entries(overrides).some(([key, value]) => current[key] !== value);
    if (!changed) {
      return false;
    }
    const resolvedOptions = resolvePagerankOptions({ ...current, ...overrides });
    animation.stop();
    animation.pause();
    iterationRun = null;
    finalMeta = null;
    const experiments = snapshot.experiments.map((experiment) =>
      Array.isArray(experiment.scores) ? markResultsStale(experiment) : experiment,
    );
    state.update({
      pagerankOptions: resolvedOptions,
      experiments,
      matrixView: snapshot.graph
        ? buildMatrixView(snapshot.graph, resolvedOptions)
        : null,
      comparison: null,
      simulationStatus: snapshot.iterationHistory ? 'stale' : 'idle',
      error: null,
    });
    notify(message, 'info');
    return true;
  }

  /**
   * Changes the stopping rule; old results become stale until the next run.
   *
   * @param {string} mode - `tolerance` or `iterations`.
   * @returns {void}
   */
  function setConvergenceMode(mode) {
    updatePagerankOptions(
      { convergenceMode: mode },
      'Stopping rule changed. Run PageRank again to refresh the scores.',
    );
  }

  /**
   * Changes the damping factor; old results become stale until the next run.
   *
   * @param {number} value - `d`, in the interval [0, 1).
   * @returns {void}
   */
  function setDampingFactor(value) {
    const dampingFactor = Number(value);
    if (!Number.isFinite(dampingFactor) || !(dampingFactor >= 0 && dampingFactor < 1)) {
      notify('Damping factor must be at least 0 and below 1.', 'warning');
      return;
    }
    updatePagerankOptions(
      { dampingFactor },
      `Damping factor set to ${dampingFactor.toFixed(2)}. Run PageRank again to refresh the scores.`,
    );
  }

  /**
   * Restores the graph and results from the last edit.
   *
   * @returns {void}
   */
  function undo() {
    const previous = undoStack.pop();
    if (!previous) {
      notify('Nothing to undo.', 'info');
      return;
    }
    animation.stop();
    animation.pause();
    iterationRun = null;
    finalMeta = null;
    const experiment =
      previous.experiments.find((entry) => entry.id === previous.activeExperimentId) ??
      previous.experiments[0];
    if (!experiment) {
      return;
    }
    const patch = loadExperimentPatch(experiment, options());
    state.update({
      ...patch,
      experiments: previous.experiments,
      activeExperimentId: experiment.id,
      graph: experiment.graph,
      comparison: previous.comparison,
      selectedNodeId: null,
      selectedEdge: null,
      connectionMode: false,
      connectionSourceId: null,
      error: null,
    });
    notify('Undone.', 'info');
  }

  // -------------------------------------------------------------------------
  // Header, theme and help
  // -------------------------------------------------------------------------

  /**
   * Applies a theme and updates the toggle.
   *
   * @param {'light'|'dark'} theme - Theme name.
   * @returns {void}
   */
  function applyTheme(theme) {
    currentTheme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = currentTheme;
    try {
      localStorage.setItem(THEME_KEY, currentTheme);
    } catch {
      // Storage can be unavailable in private browsing; the theme still applies.
    }
    if (themeButton) {
      themeButton.replaceChildren(
        createIcon(currentTheme === 'dark' ? 'sun' : 'moon', { size: 18 }),
      );
      const label =
        currentTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
      themeButton.setAttribute('aria-label', label);
      themeButton.dataset.tooltip = label;
    }
  }

  /**
   * Reads the stored theme preference.
   *
   * @returns {'light'|'dark'} Theme.
   */
  function readTheme() {
    try {
      const stored = localStorage.getItem(THEME_KEY);
      return stored === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  }

  /**
   * Builds the page header.
   *
   * @returns {HTMLElement} Header.
   */
  function createHeader() {
    const header = document.createElement('header');
    header.className = 'app-header';

    const brand = document.createElement('div');
    brand.className = 'app-brand';
    const mark = document.createElement('span');
    mark.className = 'app-brand__mark';
    mark.append(createIcon('graph', { size: 24 }));
    const brandText = document.createElement('div');
    brandText.className = 'app-brand__text';
    const title = document.createElement('h1');
    title.className = 'app-brand__title';
    title.textContent = APP_CONFIG.name;
    const tagline = document.createElement('p');
    tagline.className = 'app-brand__tagline';
    tagline.textContent = APP_CONFIG.tagline;
    brandText.append(title, tagline);
    brand.append(mark, brandText);

    const actions = document.createElement('div');
    actions.className = 'app-header__actions';

    const helpButton = createButton({
      label: 'How it works',
      icon: 'help',
      variant: 'ghost',
      className: 'app-header__help',
      onClick: () => helpDialog?.open(),
    });
    helpButton.setAttribute('aria-label', 'How it works');

    themeButton = createIconButton({
      icon: 'moon',
      label: 'Switch to dark theme',
      onClick: () => applyTheme(currentTheme === 'dark' ? 'light' : 'dark'),
    });
    themeButton.classList.add('app-header__theme');

    actions.append(helpButton, themeButton);
    header.append(brand, actions);
    return header;
  }

  /**
   * Builds the footer.
   *
   * @returns {HTMLElement} Footer.
   */
  function createFooter() {
    const footer = document.createElement('footer');
    footer.className = 'app-footer';
    footer.innerHTML = `
      <p>PageRank Studio runs entirely in your browser. No account, no server.</p>
      <p class="app-footer__meta">adjustable damping · uniform dangling-page policy · vanilla ES modules + D3</p>
    `;
    return footer;
  }

  /**
   * Renders every panel from the current snapshot.
   *
   * @param {Readonly<import('./app-state.js').AppState>} currentState - State.
   * @returns {void}
   */
  function render(currentState) {
    for (const panel of panels) {
      try {
        panel.render(currentState);
      } catch (error) {
        console.error('Panel failed to render:', error);
      }
    }
  }

  const actions = {
    onAddPage: guard(addPage),
    onToggleConnectionMode: guard(toggleConnection),
    onStartConnection: guard(startConnection),
    onConnectNode: guard(connectNode),
    onConnectNodes: guard(connectNodes),
    onCancelConnection: guard(cancelConnection),
    onSelectNode: guard(selectNode),
    onSelectEdge: guard(selectEdge),
    onBackgroundClick: guard(backgroundClick),
    onEscape: guard(escape),
    onDeleteSelection: guard(deleteSelection),
    onUndo: guard(undo),
    canUndo: () => undoStack.length > 0,
    onRenameNode: guard(rename),
    onDeleteNode: guard(deleteNode),
    onDeleteEdge: guard(deleteLink),
    onSetActiveExperiment: guard(setActiveExperiment),
    onRun: guard(runNow),
    onStep: guard(step),
    onPlay: guard(play),
    onPause: guard(pause),
    onReset: guard(resetSimulation),
    onSetConvergenceMode: guard(setConvergenceMode),
    onSetDampingFactor: guard(setDampingFactor),
    onExploreExperiment: guard(exploreExperiment),
  };

  /**
   * Handles global keyboard shortcuts.
   *
   * @param {KeyboardEvent} event - Key event.
   * @returns {void}
   */
  function handleGlobalKeyDown(event) {
    const target = event.target;
    const inField =
      target instanceof HTMLElement &&
      (target.matches('input, textarea, select') || target.isContentEditable);

    if (event.key === '?' && !inField) {
      event.preventDefault();
      helpDialog?.open();
      return;
    }
    if (
      event.key === 'Escape' &&
      (read().connectionMode || read().selectedNodeId || read().selectedEdge)
    ) {
      escape();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !inField) {
      event.preventDefault();
      guard(undo)();
    }
  }

  return {
    start() {
      if (started) {
        return;
      }

      helpDialog = createHelpDialog();
      toast = createToastRegion();

      const experiments = createExperimentSet(EXPERIMENT_SPECS);
      const resolvedOptions = resolvePagerankOptions();
      const active = experiments[0];
      state.update({
        status: 'ready',
        experiments,
        activeExperimentId: active.id,
        graph: active.graph,
        matrixView: buildMatrixView(active.graph, resolvedOptions),
        pagerankOptions: resolvedOptions,
        error: null,
      });

      const skipLink = document.createElement('a');
      skipLink.className = 'skip-link';
      skipLink.href = '#main-content';
      skipLink.textContent = 'Skip to content';

      const header = createHeader();
      applyTheme(readTheme());

      const main = document.createElement('main');
      main.className = 'app-main';
      main.id = 'main-content';

      const graphPanel = createGraphPanel(actions);
      const simulationPanel = createSimulationPanel(actions);
      const resultsPanel = createResultsPanel(actions);
      const comparisonPanel = createComparisonPanel(actions);
      const matrixPanel = createMatrixPanel();
      const explanationPanel = createExplanationPanel(actions);

      const sections = document.createElement('div');
      sections.className = 'app-sections';
      sections.append(
        simulationPanel.element,
        resultsPanel.element,
        comparisonPanel.element,
        matrixPanel.element,
        explanationPanel.element,
      );

      main.append(graphPanel.element, sections, createFooter());

      panels = [
        graphPanel,
        simulationPanel,
        resultsPanel,
        comparisonPanel,
        matrixPanel,
        explanationPanel,
      ];

      mountElement.replaceChildren(skipLink, header, main, helpDialog.element, toast.element);
      unsubscribe = state.subscribe(render);
      render(state.getState());
      document.addEventListener('keydown', handleGlobalKeyDown);
      started = true;
    },

    destroy() {
      started = false;
      document.removeEventListener('keydown', handleGlobalKeyDown);
      if (unsubscribe) {
        unsubscribe();
        unsubscribe = null;
      }
      animation.destroy();
      iterationRun = null;
      undoStack.length = 0;
      for (const panel of panels) {
        try {
          panel.destroy();
        } catch (error) {
          console.error('Panel failed to destroy:', error);
        }
      }
      panels = [];
      helpDialog?.destroy();
      helpDialog = null;
      toast?.destroy();
      toast = null;
      themeButton = null;
      mountElement.replaceChildren();
    },
  };
}
