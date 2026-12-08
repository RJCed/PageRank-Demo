/**
 * Graph workspace: the interactive network editor.
 *
 * The graph is the primary experience. This panel owns the toolbar, the
 * experiment switcher, the graph canvas, the floating inspector and the compact
 * status line. It renders from application state and emits intents through the
 * action object supplied by the controller; it never imports a service or the
 * mathematical engine.
 *
 * @module ui/panels/graph-panel
 */

import { createGraphRenderer } from '../../visualization/graph/graph-renderer.js';
import { createButton, createIconButton, setDisabled, setPressed } from '../components/controls.js';
import { createIcon } from '../components/icons.js';

/**
 * @typedef {object} GraphPanelActions
 * @property {() => void} onAddPage
 * @property {() => void} onToggleConnectionMode
 * @property {(nodeId: string) => void} onStartConnection
 * @property {(nodeId: string) => void} onConnectNode
 * @property {(sourceId: string, targetId: string) => void} onConnectNodes
 * @property {() => void} onCancelConnection
 * @property {(nodeId: string) => void} onSelectNode
 * @property {(edge: {source: string, target: string}) => void} onSelectEdge
 * @property {() => void} onBackgroundClick
 * @property {() => void} onEscape
 * @property {() => void} onDeleteSelection
 * @property {() => void} onUndo
 * @property {() => boolean} canUndo
 * @property {(nodeId: string, label: string) => void} onRenameNode
 * @property {(nodeId: string) => void} onDeleteNode
 * @property {(edge: {source: string, target: string}) => void} onDeleteEdge
 * @property {(experimentId: string) => void} onSetActiveExperiment
 */

/**
 * Short labels for the three experiment buttons.
 *
 * @param {number} index - Experiment index.
 * @returns {string} Short label.
 */
function shortExperimentLabel(index) {
  if (index === 0) {
    return 'Baseline';
  }
  return `Mod ${index}`;
}

/**
 * Formats a score with four decimals.
 *
 * @param {number} score - Score.
 * @returns {string} Formatted score.
 */
function formatScore(score) {
  return Number.isFinite(score) ? score.toFixed(4) : '—';
}

/**
 * Formats the damping factor for the compact status chip.
 *
 * @param {number|undefined} value - Damping factor.
 * @returns {string} Two-decimal value, or the default.
 */
function formatDamping(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(2) : '0.85';
}

/**
 * Creates the graph workspace.
 *
 * @param {GraphPanelActions} actions - Intents supplied by the controller.
 * @returns {{
 *   element: HTMLElement,
 *   render: (state: import('../../app/app-state.js').AppState) => void,
 *   destroy: () => void
 * }} Panel handle.
 */
export function createGraphPanel(actions) {
  const element = document.createElement('section');
  element.className = 'graph-workspace';
  element.setAttribute('aria-labelledby', 'graph-workspace-title');

  const header = document.createElement('header');
  header.className = 'graph-workspace__header';

  const heading = document.createElement('div');
  heading.className = 'graph-workspace__heading';
  const eyebrow = document.createElement('p');
  eyebrow.className = 'eyebrow';
  eyebrow.textContent = 'Network editor';
  const title = document.createElement('h2');
  title.className = 'graph-workspace__title';
  title.id = 'graph-workspace-title';
  title.textContent = 'PageRank Studio';
  const titleMeta = document.createElement('div');
  titleMeta.className = 'graph-workspace__title-meta';
  const titleStatus = document.createElement('span');
  titleStatus.className = 'workspace-status';
  titleStatus.textContent = 'Ready';
  titleMeta.append(title, titleStatus);
  const experimentDescription = document.createElement('p');
  experimentDescription.className = 'graph-workspace__description';
  experimentDescription.textContent = 'Explore how links shape webpage importance.';
  heading.append(eyebrow, titleMeta, experimentDescription);

  const switcher = document.createElement('div');
  switcher.className = 'experiment-switcher';
  switcher.setAttribute('role', 'group');
  switcher.setAttribute('aria-label', 'Experiment');

  header.append(heading, switcher);

  const stage = document.createElement('div');
  stage.className = 'graph-stage';

  const toolbar = document.createElement('div');
  toolbar.className = 'graph-toolbar';
  toolbar.setAttribute('role', 'toolbar');
  toolbar.setAttribute('aria-label', 'Graph tools');

  const addPageButton = createButton({
    label: 'Add page',
    icon: 'plus',
    variant: 'primary',
    className: 'graph-toolbar__primary',
    onClick: () => actions.onAddPage(),
    title: 'Add a webpage (maximum 8)',
  });

  const connectButton = createButton({
    label: 'Create link',
    icon: 'link',
    variant: 'secondary',
    onClick: () => actions.onToggleConnectionMode(),
    pressed: false,
    title: 'Connect two pages with a hyperlink',
  });

  const toolbarDivider = document.createElement('span');
  toolbarDivider.className = 'graph-toolbar__divider';
  toolbarDivider.setAttribute('aria-hidden', 'true');

  const undoButton = createIconButton({
    icon: 'undo',
    label: 'Undo last graph edit',
    onClick: () => actions.onUndo(),
  });
  const deleteButton = createIconButton({
    icon: 'trash',
    label: 'Delete selected item',
    onClick: () => actions.onDeleteSelection(),
  });
  const fitButton = createIconButton({
    icon: 'fit',
    label: 'Fit graph to screen',
    onClick: () => renderer.fit(),
  });
  const layoutButton = createIconButton({
    icon: 'refresh',
    label: 'Reset graph layout',
    onClick: () => renderer.resetLayout(),
  });

  toolbar.append(
    addPageButton,
    connectButton,
    toolbarDivider,
    undoButton,
    deleteButton,
    fitButton,
    layoutButton,
  );

  const canvasHost = document.createElement('div');
  canvasHost.className = 'graph-canvas-host';

  const statusBar = document.createElement('div');
  statusBar.className = 'graph-status';
  statusBar.setAttribute('role', 'status');
  statusBar.setAttribute('aria-live', 'polite');

  const countChip = document.createElement('span');
  countChip.className = 'graph-status__chip';
  const statusChip = document.createElement('span');
  statusChip.className = 'graph-status__chip graph-status__chip--state';
  const dampingChip = document.createElement('span');
  dampingChip.className = 'graph-status__chip graph-status__chip--quiet';
  dampingChip.textContent = 'd = 0.85';
  statusBar.append(countChip, statusChip, dampingChip);

  const legend = document.createElement('div');
  legend.className = 'graph-legend';
  legend.setAttribute('aria-label', 'Graph legend');
  legend.innerHTML = `
    <span class="graph-legend__item"><span class="legend-symbol legend-symbol--size"></span>Circle size = score</span>
    <span class="graph-legend__item"><span class="legend-symbol legend-symbol--dead"></span>No outgoing links</span>
    <span class="graph-legend__item"><span class="legend-symbol legend-symbol--out"></span>Links out</span>
    <span class="graph-legend__item"><span class="legend-symbol legend-symbol--in"></span>Links in</span>
  `;

  const connectBanner = document.createElement('div');
  connectBanner.className = 'connect-banner';
  connectBanner.hidden = true;
  const connectText = document.createElement('p');
  connectText.className = 'connect-banner__text';
  const connectCancel = createButton({
    label: 'Cancel',
    variant: 'ghost',
    className: 'connect-banner__cancel',
    onClick: () => actions.onCancelConnection(),
  });
  connectBanner.append(connectText, connectCancel);

  const inspector = document.createElement('aside');
  inspector.className = 'graph-inspector';
  inspector.hidden = true;
  inspector.setAttribute('aria-label', 'Selected item');

  const inspectorHeader = document.createElement('header');
  inspectorHeader.className = 'graph-inspector__header';
  const inspectorTitle = document.createElement('h3');
  inspectorTitle.className = 'graph-inspector__title';
  const inspectorClose = createIconButton({
    icon: 'close',
    label: 'Close inspector',
    onClick: () => actions.onBackgroundClick(),
    className: 'graph-inspector__close',
  });
  inspectorHeader.append(inspectorTitle, inspectorClose);

  const inspectorBody = document.createElement('div');
  inspectorBody.className = 'graph-inspector__body';
  inspector.append(inspectorHeader, inspectorBody);

  const emptyState = document.createElement('div');
  emptyState.className = 'graph-empty';
  emptyState.hidden = true;
  emptyState.textContent = 'This experiment has no pages yet. Add a webpage to begin.';

  stage.append(toolbar, canvasHost, statusBar, legend, connectBanner, inspector, emptyState);

  const hint = document.createElement('p');
  hint.className = 'graph-hint';
  hint.innerHTML =
    'Drag a page to move it. Select a page, then drag a <span class="graph-hint__plus">+</span> handle onto another page to link them. <kbd>Tab</kbd> reaches every page; <kbd>Enter</kbd> selects; <kbd>Esc</kbd> cancels a link.';

  element.append(header, stage, hint);

  const renderer = createGraphRenderer(canvasHost, {
    onNodeSelected(nodeId) {
      if (currentState?.connectionMode) {
        actions.onConnectNode(nodeId);
      } else {
        actions.onSelectNode(nodeId);
      }
    },
    onEdgeSelected(edge) {
      actions.onSelectEdge(edge);
    },
    onNodeConnected(sourceId, targetId) {
      actions.onConnectNodes(sourceId, targetId);
    },
    onNodeActivated(nodeId) {
      if (currentState?.connectionMode) {
        actions.onConnectNode(nodeId);
      } else {
        actions.onSelectNode(nodeId);
      }
    },
    onCanvasClick() {
      actions.onBackgroundClick();
    },
    onDelete() {
      actions.onDeleteSelection();
    },
    onEscape() {
      actions.onEscape();
    },
  });

  /** @type {import('../../app/app-state.js').AppState|null} */
  let currentState = null;
  /** @type {Map<string, HTMLButtonElement>} */
  const experimentButtons = new Map();
  let switcherSignature = '';
  let inspectorStructureSignature = '';

  /**
   * Rebuilds the experiment switcher when the experiment set changes.
   *
   * @param {import('../../app/app-state.js').AppState} state - Application state.
   * @returns {void}
   */
  function renderSwitcher(state) {
    const signature = state.experiments.map((experiment) => experiment.id).join('|');
    if (signature === switcherSignature) {
      return;
    }
    switcherSignature = signature;
    switcher.replaceChildren();
    experimentButtons.clear();

    state.experiments.forEach((experiment, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'experiment-switcher__button';
      button.setAttribute('aria-pressed', 'false');
      button.dataset.experimentId = experiment.id;
      button.title = experiment.description;

      const dot = document.createElement('span');
      dot.className = 'experiment-switcher__dot';
      dot.setAttribute('aria-hidden', 'true');

      const label = document.createElement('span');
      label.className = 'experiment-switcher__label';
      label.textContent = shortExperimentLabel(index);

      const fullName = document.createElement('span');
      fullName.className = 'visually-hidden';
      fullName.textContent = experiment.name;

      button.append(dot, label, fullName);
      button.addEventListener('click', () => actions.onSetActiveExperiment(experiment.id));
      switcher.append(button);
      experimentButtons.set(experiment.id, button);
    });
  }

  /**
   * Returns labels for pages in the current graph.
   *
   * @param {import('../../domain/graph/graph-model.js').WebGraph} graph - Graph.
   * @returns {Map<string, string>} Label lookup.
   */
  function labelMap(graph) {
    return new Map(graph.nodes.map((node) => [node.id, node.label]));
  }

  /**
   * Builds a chip for one hyperlink, optionally with a remove control.
   *
   * @param {object} options - Chip options.
   * @param {string} options.nodeId - Page to select when clicked.
   * @param {string} options.text - Visible text.
   * @param {boolean} [options.removable] - Whether to show a remove button.
   * @param {() => void} [options.onRemove] - Remove intent.
   * @returns {HTMLElement} Chip element.
   */
  function createLinkChip({ nodeId, text, removable = false, onRemove = null }) {
    const chip = document.createElement('span');
    chip.className = 'link-chip';

    const select = document.createElement('button');
    select.type = 'button';
    select.className = 'link-chip__select';
    select.textContent = text;
    select.addEventListener('click', () => actions.onSelectNode(nodeId));
    chip.append(select);

    if (removable) {
      const remove = createIconButton({
        icon: 'close',
        label: `Remove link ${text}`,
        onClick: onRemove,
        className: 'link-chip__remove',
      });
      chip.append(remove);
    }

    return chip;
  }

  /**
   * Rebuilds the inspector for the current selection.
   *
   * @param {import('../../app/app-state.js').AppState} state - Application state.
   * @param {Map<string, string>} labels - Page label lookup.
   * @returns {void}
   */
  function renderInspector(state, labels) {
    const selectedNode = state.graph?.nodes.find((node) => node.id === state.selectedNodeId);
    const selectedEdge = state.selectedEdge;
    const key = selectedNode
      ? `node:${selectedNode.id}`
      : selectedEdge
        ? `edge:${selectedEdge.source}\u0000${selectedEdge.target}`
        : '';

    if (!key) {
      inspector.hidden = true;
      inspectorBody.replaceChildren();
      inspectorStructureSignature = '';
      return;
    }

    inspector.hidden = false;
    const activeResultsStale = Boolean(
      state.experiments.find((experiment) => experiment.id === state.activeExperimentId)
        ?.resultsStale,
    );
    const connectionSignature = state.connectionMode
      ? `connecting:${state.connectionSourceId ?? ''}`
      : 'idle';
    const structureSignature = [
      key,
      activeResultsStale,
      connectionSignature,
      state.graph?.nodes.map((node) => `${node.id}:${node.label}`).join('|'),
      state.graph?.edges.map((edge) => `${edge.source}>${edge.target}`).join('|'),
    ].join('::');

    if (structureSignature === inspectorStructureSignature) {
      if (selectedNode) {
        const rankingEntry = state.ranking?.find((entry) => entry.nodeId === selectedNode.id);
        const scoreElement = inspectorBody.querySelector('[data-inspector-score]');
        if (scoreElement) {
          scoreElement.textContent = formatScore(rankingEntry?.score ?? Number.NaN);
        }
        const rankElement = inspectorBody.querySelector('[data-inspector-rank]');
        if (rankElement) {
          rankElement.textContent = rankingEntry ? `Rank ${rankingEntry.rank}` : 'Not ranked yet';
        }
      }
      return;
    }
    inspectorStructureSignature = structureSignature;
    inspectorBody.replaceChildren();
    if (selectedNode) {
      inspectorTitle.textContent = selectedNode.label;
      const rankingEntry = state.ranking?.find((entry) => entry.nodeId === selectedNode.id);
      const activeExperiment = state.experiments.find(
        (experiment) => experiment.id === state.activeExperimentId,
      );

      const scoreRow = document.createElement('div');
      scoreRow.className = 'inspector-score';
      const scoreValue = document.createElement('strong');
      scoreValue.dataset.inspectorScore = 'true';
      scoreValue.textContent = formatScore(rankingEntry?.score ?? Number.NaN);
      const rankValue = document.createElement('span');
      rankValue.dataset.inspectorRank = 'true';
      rankValue.textContent = rankingEntry ? `Rank ${rankingEntry.rank}` : 'Not ranked yet';
      scoreRow.append(scoreValue, rankValue);

      const staleBadge = document.createElement('p');
      staleBadge.className = 'stale-badge';
      staleBadge.textContent = 'Results out of date — run PageRank again.';
      staleBadge.hidden = !activeExperiment?.resultsStale;

      const outgoing = state.graph.edges.filter((edge) => edge.source === selectedNode.id);
      const incoming = state.graph.edges.filter((edge) => edge.target === selectedNode.id);

      const isDangling = outgoing.length === 0;
      const danglingNote = document.createElement('p');
      danglingNote.className = 'inspector-note';
      danglingNote.textContent = isDangling
        ? 'No outgoing links. This page is a dead end; the uniform dangling policy lets the surfer jump anywhere.'
        : `${outgoing.length} outgoing ${outgoing.length === 1 ? 'link' : 'links'} · ${incoming.length} incoming ${incoming.length === 1 ? 'link' : 'links'}`;
      danglingNote.classList.toggle('is-warning', isDangling);

      const outgoingGroup = document.createElement('div');
      outgoingGroup.className = 'inspector-group';
      const outgoingHeading = document.createElement('h4');
      outgoingHeading.textContent = 'Links out';
      outgoingGroup.append(outgoingHeading);
      if (outgoing.length === 0) {
        const none = document.createElement('p');
        none.className = 'inspector-empty';
        none.textContent = 'None — this is a dead end.';
        outgoingGroup.append(none);
      } else {
        const list = document.createElement('div');
        list.className = 'link-chip-list';
        for (const edge of outgoing) {
          list.append(
            createLinkChip({
              nodeId: edge.target,
              text: labels.get(edge.target) ?? edge.target,
              removable: true,
              onRemove: () => actions.onDeleteEdge(edge),
            }),
          );
        }
        outgoingGroup.append(list);
      }

      const incomingGroup = document.createElement('div');
      incomingGroup.className = 'inspector-group';
      const incomingHeading = document.createElement('h4');
      incomingHeading.textContent = 'Links in';
      incomingGroup.append(incomingHeading);
      if (incoming.length === 0) {
        const none = document.createElement('p');
        none.className = 'inspector-empty';
        none.textContent = 'No page links here.';
        incomingGroup.append(none);
      } else {
        const list = document.createElement('div');
        list.className = 'link-chip-list';
        for (const edge of incoming) {
          list.append(
            createLinkChip({
              nodeId: edge.source,
              text: labels.get(edge.source) ?? edge.source,
            }),
          );
        }
        incomingGroup.append(list);
      }

      const renameForm = document.createElement('form');
      renameForm.className = 'rename-form';
      const renameLabel = document.createElement('label');
      renameLabel.className = 'rename-form__label';
      renameLabel.textContent = 'Rename page';
      const renameInput = document.createElement('input');
      renameInput.type = 'text';
      renameInput.className = 'rename-form__input';
      renameInput.name = 'page-label';
      renameInput.value = selectedNode.label;
      renameInput.maxLength = 40;
      renameInput.setAttribute('aria-label', 'Page label');
      renameLabel.append(renameInput);
      const renameSave = createButton({
        label: 'Save',
        variant: 'secondary',
        className: 'rename-form__save',
      });
      renameSave.type = 'submit';
      renameForm.append(renameLabel, renameSave);
      renameForm.addEventListener('submit', (event) => {
        event.preventDefault();
        actions.onRenameNode(selectedNode.id, renameInput.value);
      });

      const isChoosingDestination =
        Boolean(state.connectionMode) && state.connectionSourceId === selectedNode.id;
      const createLinkButton = createButton({
        label: isChoosingDestination ? 'Choosing destination…' : 'Create link from this page',
        icon: 'link',
        variant: 'secondary',
        className: 'inspector-actions__link',
        onClick: () => actions.onStartConnection(selectedNode.id),
      });
      if (isChoosingDestination) {
        createLinkButton.disabled = true;
        createLinkButton.setAttribute('aria-describedby', 'inspector-connect-hint');
      }

      const nodeActions = document.createElement('div');
      nodeActions.className = 'inspector-actions';
      nodeActions.append(
        createLinkButton,
        createButton({
          label: 'Delete page',
          icon: 'trash',
          variant: 'danger',
          onClick: () => actions.onDeleteNode(selectedNode.id),
        }),
      );

      const connectionHint = document.createElement('p');
      connectionHint.id = 'inspector-connect-hint';
      connectionHint.className = 'inspector-note inspector-note--connect';
      connectionHint.textContent = isChoosingDestination
        ? 'Now click the destination page in the graph. Press Esc to cancel.'
        : 'Starts link mode for this page. Then click the destination page.';

      inspectorBody.append(
        scoreRow,
        staleBadge,
        danglingNote,
        outgoingGroup,
        incomingGroup,
        renameForm,
        nodeActions,
        connectionHint,
      );
      return;
    }

    inspectorTitle.textContent = 'Hyperlink';
    const edgeLabel = document.createElement('p');
    edgeLabel.className = 'inspector-edge';
    edgeLabel.innerHTML = `<span>${labels.get(selectedEdge.source) ?? selectedEdge.source}</span>${createIcon('arrowRight', { size: 16 }).outerHTML}<span>${labels.get(selectedEdge.target) ?? selectedEdge.target}</span>`;

    const explanation = document.createElement('p');
    explanation.className = 'inspector-note';
    explanation.textContent =
      'A directed hyperlink passes probability from the source page to the target page.';

    const edgeActions = document.createElement('div');
    edgeActions.className = 'inspector-actions';
    edgeActions.append(
      createButton({
        label: 'Delete link',
        icon: 'trash',
        variant: 'danger',
        onClick: () => actions.onDeleteEdge(selectedEdge),
      }),
    );

    inspectorBody.append(edgeLabel, explanation, edgeActions);
  }

  return {
    element,

    /**
     * Renders the workspace from application state.
     *
     * @param {import('../../app/app-state.js').AppState} state - Application state.
     * @returns {void}
     */
    render(state) {
      currentState = state;
      renderSwitcher(state);

      const graph = state.graph ?? { nodes: [], edges: [] };
      const labels = labelMap(graph);
      const activeExperiment = state.experiments.find(
        (experiment) => experiment.id === state.activeExperimentId,
      );
      const ranking = Array.isArray(state.ranking) ? state.ranking : null;
      const scoreMap = ranking
        ? new Map(ranking.map((entry) => [entry.nodeId, entry.score]))
        : null;
      const rankMap = ranking ? new Map(ranking.map((entry) => [entry.nodeId, entry.rank])) : null;
      const danglingIds = new Set(
        graph.nodes
          .filter((node) => !graph.edges.some((edge) => edge.source === node.id))
          .map((node) => node.id),
      );

      title.textContent = activeExperiment?.name ?? 'Network';
      experimentDescription.textContent =
        activeExperiment?.description ?? 'Explore how links shape webpage importance.';

      for (const [id, button] of experimentButtons) {
        const experiment = state.experiments.find((entry) => entry.id === id);
        const active = id === state.activeExperimentId;
        button.setAttribute('aria-pressed', String(active));
        button.classList.toggle('is-active', active);
        button.dataset.state = experiment?.resultsStale
          ? 'stale'
          : experiment?.scores
            ? 'ready'
            : 'empty';
      }

      setDisabled(deleteButton, !state.selectedNodeId && !state.selectedEdge);
      setDisabled(undoButton, !actions.canUndo());
      setPressed(connectButton, state.connectionMode);
      connectButton.classList.toggle('is-active', state.connectionMode);
      addPageButton.dataset.limit = String(graph.nodes.length >= 8);

      renderer.update({
        graph,
        scores: scoreMap,
        ranks: rankMap,
        selectedNodeId: state.selectedNodeId,
        selectedEdge: state.selectedEdge,
        connectionMode: state.connectionMode,
        connectionSourceId: state.connectionSourceId,
      });

      const statusLabels = {
        idle: 'Ready',
        running: 'Running',
        paused: 'Paused',
        converged: 'Converged',
        limit: 'Iteration limit',
        stale: 'Results out of date',
      };
      const resultsStale = Boolean(activeExperiment?.resultsStale);
      const statusText = statusLabels[state.simulationStatus] ?? 'Ready';
      statusChip.textContent =
        state.connectionMode
          ? state.connectionSourceId
            ? `Choosing destination for ${labels.get(state.connectionSourceId) ?? ''}`
            : 'Choosing a link source'
          : resultsStale
            ? 'Results out of date'
            : statusText;
      statusChip.dataset.status = state.connectionMode
        ? 'connecting'
        : resultsStale
          ? 'stale'
          : state.simulationStatus;
      titleStatus.textContent = state.connectionMode
        ? 'Choosing link'
        : resultsStale
          ? 'Out of date'
          : statusText;
      titleStatus.dataset.status = statusChip.dataset.status;
      countChip.textContent = `${graph.nodes.length} ${graph.nodes.length === 1 ? 'page' : 'pages'} · ${graph.edges.length} ${graph.edges.length === 1 ? 'link' : 'links'}`;
      dampingChip.textContent = `d = ${formatDamping(state.pagerankOptions?.dampingFactor)}`;

      connectBanner.hidden = !state.connectionMode;
      if (state.connectionMode) {
        const sourceLabel = state.connectionSourceId
          ? labels.get(state.connectionSourceId) ?? state.connectionSourceId
          : null;
        connectText.textContent = sourceLabel
          ? `Now choose the destination for ${sourceLabel}.`
          : 'Choose the page that contains the new link.';
      }

      emptyState.hidden = graph.nodes.length > 0;
      renderInspector(state, labels);
    },

    destroy() {
      renderer.destroy();
      element.remove();
    },
  };
}
