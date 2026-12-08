/**
 * Directed graph renderer (D3).
 *
 * Presentation only: it receives a validated graph and draws it. It must not
 * import from `src/math` and must not compute scores, matrices or rankings.
 *
 * The graph arrives deeply frozen from application state. D3 mutates its
 * simulation data (x, y, vx, vy), so the renderer copies nodes and edges into
 * simulation-owned objects and never writes layout fields onto the state graph.
 *
 * @module visualization/graph/graph-renderer
 */

import * as d3 from 'd3';

import { attachGraphInteractions } from './graph-interactions.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const MIN_RADIUS = 25;
const MAX_RADIUS = 35;
const BASE_RADIUS = 28;
const CONNECT_HANDLE_OFFSET = 13;
const CONNECT_HANDLE_SIDES = ['top', 'right', 'bottom', 'left'];

let rendererCount = 0;

/**
 * Handle returned by {@link createGraphRenderer}.
 *
 * @typedef {object} GraphRenderer
 * @property {(view: GraphView) => void} update - Draws or updates the network.
 * @property {() => void} fit - Fits the graph inside the viewport.
 * @property {() => void} resetLayout - Releases dragged positions and restarts the layout.
 * @property {() => void} destroy - Removes the SVG and stops the simulation.
 */

/**
 * Everything the renderer needs for one frame.
 *
 * @typedef {object} GraphView
 * @property {import('../../domain/graph/graph-model.js').WebGraph} graph - Network to draw.
 * @property {Map<string, number>|null} scores - PageRank score per page id.
 * @property {Map<string, number>|null} ranks - Rank per page id.
 * @property {string|null} selectedNodeId - Selected page.
 * @property {{source: string, target: string}|null} selectedEdge - Selected link.
 * @property {boolean} connectionMode - True while choosing link endpoints.
 * @property {string|null} connectionSourceId - Chosen link source.
 * @property {boolean} [animate] - Whether score transitions may animate.
 */

/**
 * Options accepted by the renderer.
 *
 * @typedef {object} GraphRendererOptions
 * @property {(nodeId: string) => void} [onNodeSelected]
 * @property {(edge: {source: string, target: string}) => void} [onEdgeSelected]
 * @property {(nodeId: string) => void} [onNodeActivated]
 * @property {(sourceId: string, targetId: string) => void} [onNodeConnected]
 * @property {() => void} [onCanvasClick]
 * @property {() => void} [onDelete]
 * @property {() => void} [onEscape]
 */

/**
 * Truncates a label to a readable length.
 *
 * @param {string} label - Full label.
 * @param {number} [maxLength] - Maximum characters before the ellipsis.
 * @returns {string} Display label.
 */
function truncateLabel(label, maxLength = 10) {
  const value = String(label);
  return value.length > maxLength ? `${value.slice(0, maxLength - 1)}…` : value;
}

/**
 * Formats a score for the node.
 *
 * @param {number|null|undefined} score - Score to format.
 * @returns {string} Three-decimal score or an em dash.
 */
function formatNodeScore(score) {
  return typeof score === 'number' && Number.isFinite(score) ? score.toFixed(3) : '—';
}

/**
 * Creates a D3 force-directed renderer inside a container.
 *
 * @param {HTMLElement} container - Element that receives the SVG canvas.
 * @param {GraphRendererOptions} [options] - Rendering options and intent callbacks.
 * @returns {GraphRenderer} Renderer handle.
 *
 * @throws {TypeError} If the container is missing.
 */
export function createGraphRenderer(container, options = {}) {
  if (!container || typeof container.appendChild !== 'function') {
    throw new TypeError('createGraphRenderer requires a container element.');
  }

  rendererCount += 1;
  const markerPrefix = `pagerank-arrow-${rendererCount}`;
  const motionQuery =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

  const prefersReducedMotion = () => Boolean(motionQuery?.matches);

  let width = Math.max(container.clientWidth || 0, 320);
  let height = Math.max(container.clientHeight || 0, 320);
  let destroyed = false;
  let suppressClick = false;
  let fitTimer = null;
  let newEdgeTimer = null;
  let hasFit = false;
  let userAdjustedView = false;
  /** @type {null | {sourceId: string, pointerId: number|string, targetId: string|null, startX: number, startY: number, x: number, y: number}} */
  let connectionDrag = null;

  /** @type {Map<string, any>} */
  const nodeCache = new Map();
  /** @type {any[]} */
  let nodes = [];
  /** @type {any[]} */
  let links = [];
  let linkKeys = new Set();
  let newNodeIds = new Set();
  let newEdgeKeys = new Set();
  /** @type {GraphView} */
  let view = {
    graph: { nodes: [], edges: [] },
    scores: null,
    ranks: null,
    selectedNodeId: null,
    selectedEdge: null,
    connectionMode: false,
    connectionSourceId: null,
  };

  const svg = d3
    .select(container)
    .append('svg')
    .attr('class', 'graph-canvas')
    .attr('role', 'group')
    .attr('aria-label', 'Interactive network graph. Use Tab to move between pages.')
    .attr('preserveAspectRatio', 'xMidYMid meet');

  svg.append('title').text('Interactive network graph');
  svg
    .append('desc')
    .text(
      'Directed graph of webpages and hyperlinks. Pages are circles; arrows point from the linking page to the linked page.',
    );

  const defs = svg.append('defs');
  for (const name of ['default', 'muted', 'in', 'out', 'selected']) {
    const marker = defs
      .append('marker')
      .attr('id', `${markerPrefix}-${name}`)
      .attr('viewBox', '0 0 10 10')
      .attr('refX', 9)
      .attr('refY', 5)
      .attr('markerWidth', 10)
      .attr('markerHeight', 10)
      .attr('markerUnits', 'userSpaceOnUse')
      .attr('orient', 'auto-start-reverse')
      .attr('class', `arrow-head arrow-head--${name}`);
    marker.append('path').attr('d', 'M0 0 L10 5 L0 10 Z');
  }

  const viewport = svg.append('g').attr('class', 'graph-viewport');
  const linkLayer = viewport.append('g').attr('class', 'graph-links');
  const nodeLayer = viewport.append('g').attr('class', 'graph-nodes');
  const connectLayer = viewport.insert('g', () => nodeLayer.node()).attr('class', 'graph-connect');

  const connectPreview = connectLayer
    .append('g')
    .attr('class', 'connect-drag')
    .style('display', 'none');
  connectPreview.append('path').attr('class', 'connect-drag__line').attr('fill', 'none');
  connectPreview.append('circle').attr('class', 'connect-drag__dot').attr('r', 4.5);

  const zoom = d3
    .zoom()
    .scaleExtent([0.35, 2.4])
    .filter((event) => {
      if (event.type === 'wheel') {
        return event.ctrlKey || event.metaKey;
      }
      return !event.button;
    })
    .on('zoom', (event) => {
      if (event.sourceEvent) {
        userAdjustedView = true;
      }
      viewport.attr('transform', event.transform.toString());
    });

  svg.call(zoom);
  svg.on('dblclick.zoom', null);

  const linkForce = d3
    .forceLink()
    .id((node) => node.id)
    .distance((link) => (link.sourceId === link.targetId ? 70 : 118))
    .strength(0.34);

  const simulation = d3
    .forceSimulation()
    .force('link', linkForce)
    .force('charge', d3.forceManyBody().strength(-560).distanceMax(560))
    .force('center', d3.forceCenter(width / 2, height / 2))
    .force('x', d3.forceX(width / 2).strength(0.045))
    .force('y', d3.forceY(height / 2).strength(0.045))
    .force('collide', d3.forceCollide((node) => node.radius + 22).iterations(2))
    .alphaDecay(0.028)
    .velocityDecay(0.36)
    .on('tick', ticked);

  const interactions = attachGraphInteractions(svg.node(), {
    onNodeSelected: (nodeId) => options.onNodeSelected?.(nodeId),
    onEdgeSelected: (edge) => options.onEdgeSelected?.(edge),
    onNodeActivated: (nodeId) => options.onNodeActivated?.(nodeId),
    onCanvasClick: () => options.onCanvasClick?.(),
    onDelete: () => options.onDelete?.(),
    onEscape: () => options.onEscape?.(),
    isClickSuppressed: () => suppressClick,
  });

  /**
   * Stops the drag-to-connect gesture without creating a link.
   *
   * @returns {void}
   */
  function stopConnectionDrag() {
    window.removeEventListener('pointermove', moveNodeConnection);
    window.removeEventListener('pointerup', endNodeConnection);
    window.removeEventListener('pointercancel', endNodeConnection);
    window.removeEventListener('keydown', handleConnectionKeydown, true);
    window.removeEventListener('blur', cancelConnectionDrag);
    connectionDrag = null;
    connectPreview.style('display', 'none');
    svg.classed('graph--drag-connect', false);
    svg.node().style.touchAction = '';
    nodeLayer
      .selectAll('g.node')
      .classed('node--connect-source', false)
      .classed('node--connect-target', false)
      .classed('node--connect-candidate', false);
  }

  /**
   * Returns the page under a graph-space point, excluding the source page.
   *
   * @param {number} x - Graph-space x.
   * @param {number} y - Graph-space y.
   * @param {string} sourceId - Page the drag started from.
   * @returns {string|null} Target page id.
   */
  function connectionTargetAt(x, y, sourceId) {
    let match = null;
    let best = Infinity;
    for (const node of nodes) {
      if (node.id === sourceId) {
        continue;
      }
      const distance = Math.hypot(node.x - x, node.y - y);
      if (distance <= node.radius + 16 && distance < best) {
        match = node;
        best = distance;
      }
    }
    return match ? match.id : null;
  }

  /**
   * Draws the temporary link from the pressed + handle to the pointer or target edge.
   *
   * @returns {void}
   */
  function drawConnectionPreview() {
    if (!connectionDrag) {
      return;
    }
    const validTarget = Boolean(connectionDrag.targetId);
    let endX = connectionDrag.x;
    let endY = connectionDrag.y;
    if (connectionDrag.targetId) {
      const target = nodeCache.get(connectionDrag.targetId);
      if (target) {
        const dx = endX - connectionDrag.startX;
        const dy = endY - connectionDrag.startY;
        const distance = Math.hypot(dx, dy);
        const trim = Math.min(target.radius + 8, distance);
        const ratio = distance > 0 ? (distance - trim) / distance : 0;
        endX = connectionDrag.startX + dx * ratio;
        endY = connectionDrag.startY + dy * ratio;
      }
    }

    connectPreview.style('display', null);
    connectPreview.classed('is-valid', validTarget);
    connectPreview.classed('is-invalid', !validTarget);
    connectPreview
      .select('path.connect-drag__line')
      .attr('d', `M${connectionDrag.startX},${connectionDrag.startY} L${endX},${endY}`)
      .attr('marker-end', `url(#${markerPrefix}-${validTarget ? 'out' : 'muted'})`);
    connectPreview
      .select('circle.connect-drag__dot')
      .attr('cx', connectionDrag.x)
      .attr('cy', connectionDrag.y);
  }

  /**
   * Updates the target highlight while the pointer moves.
   *
   * @param {PointerEvent} event - Pointer move event.
   * @returns {void}
   */
  function moveNodeConnection(event) {
    if (!connectionDrag || event.pointerId !== connectionDrag.pointerId) {
      return;
    }
    event.preventDefault();
    const [x, y] = d3.pointer(event, viewport.node());
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      return;
    }
    connectionDrag.x = x;
    connectionDrag.y = y;
    const targetId = connectionTargetAt(x, y, connectionDrag.sourceId);
    if (targetId !== connectionDrag.targetId) {
      connectionDrag.targetId = targetId;
      nodeLayer
        .selectAll('g.node')
        .classed('node--connect-target', (node) => node.id === targetId);
    }
    drawConnectionPreview();
  }

  /**
   * Finishes the drag-to-connect gesture and creates the link on a valid drop.
   *
   * @param {PointerEvent} event - Pointer up or cancel event.
   * @returns {void}
   */
  function endNodeConnection(event) {
    if (!connectionDrag || event.pointerId !== connectionDrag.pointerId) {
      return;
    }
    const { sourceId } = connectionDrag;
    let targetId = null;
    if (event.type === 'pointerup') {
      const [x, y] = d3.pointer(event, viewport.node());
      targetId = connectionTargetAt(x, y, sourceId);
    }
    stopConnectionDrag();
    setTimeout(() => {
      suppressClick = false;
    }, 0);
    if (targetId) {
      options.onNodeConnected?.(sourceId, targetId);
    }
  }

  /**
   * Starts dragging from one of a selected page's four plus handles.
   *
   * @param {PointerEvent} event - Pointer down event.
   * @param {any} node - Source simulation node.
   * @returns {void}
   */
  function beginNodeConnection(event, node) {
    if (connectionDrag || view.connectionMode || event.button !== 0) {
      return;
    }
    if (event.isPrimary === false) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();

    const [x, y] = d3.pointer(event, viewport.node());
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      return;
    }

    connectionDrag = {
      sourceId: node.id,
      pointerId: event.pointerId ?? 'mouse',
      targetId: null,
      startX: x,
      startY: y,
      x,
      y,
    };
    suppressClick = true;
    svg.classed('graph--drag-connect', true);
    svg.node().style.touchAction = 'none';
    nodeLayer
      .selectAll('g.node')
      .classed('node--connect-source', (item) => item.id === node.id)
      .classed('node--connect-candidate', (item) => item.id !== node.id);
    drawConnectionPreview();

    window.addEventListener('pointermove', moveNodeConnection, { passive: false });
    window.addEventListener('pointerup', endNodeConnection);
    window.addEventListener('pointercancel', endNodeConnection);
    window.addEventListener('keydown', handleConnectionKeydown, true);
    window.addEventListener('blur', cancelConnectionDrag);
  }

  /**
   * Cancels a connection drag when the window loses focus.
   *
   * @returns {void}
   */
  function cancelConnectionDrag() {
    if (!connectionDrag) {
      return;
    }
    stopConnectionDrag();
    setTimeout(() => {
      suppressClick = false;
    }, 0);
  }

  /**
   * Cancels a connection drag with Escape without changing the selection.
   *
   * @param {KeyboardEvent} event - Key event.
   * @returns {void}
   */
  function handleConnectionKeydown(event) {
    if (event.key !== 'Escape' || !connectionDrag) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    cancelConnectionDrag();
  }

  /**
   * Places the four connection handles just outside each page circle.
   *
   * @returns {void}
   */
  function positionConnectHandles() {
    nodeLayer
      .selectAll('g.node')
      .selectAll('g.node__connect')
      .attr('transform', function placeHandle(node) {
        const side = this.getAttribute('data-connect-handle');
        const offset = node.radius + CONNECT_HANDLE_OFFSET;
        if (side === 'top') {
          return `translate(0,${-offset})`;
        }
        if (side === 'right') {
          return `translate(${offset},0)`;
        }
        if (side === 'bottom') {
          return `translate(0,${offset})`;
        }
        return `translate(${-offset},0)`;
      });
  }

  /**
   * Recomputes node radii from the score range.
   *
   * @returns {void}
   */
  function applyRadiusScale() {
    const values = nodes
      .map((node) => node.score)
      .filter((score) => typeof score === 'number' && Number.isFinite(score));
    const min = values.length ? Math.min(...values) : 0;
    const max = values.length ? Math.max(...values) : 0;

    for (const node of nodes) {
      if (typeof node.score !== 'number' || !Number.isFinite(node.score)) {
        node.radius = BASE_RADIUS;
      } else if (max === min) {
        node.radius = (MIN_RADIUS + MAX_RADIUS) / 2;
      } else {
        const ratio = (node.score - min) / (max - min);
        node.radius = MIN_RADIUS + ratio * (MAX_RADIUS - MIN_RADIUS);
      }
    }
  }

  /**
   * Returns the deterministic initial position for a new page.
   *
   * @param {number} index - Page index.
   * @param {number} count - Page count.
   * @returns {{x: number, y: number}} Position.
   */
  function initialPosition(index, count) {
    if (count <= 1) {
      return { x: width / 2, y: height / 2 };
    }
    const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
    const radius = Math.min(width, height) * 0.27;
    return {
      x: width / 2 + Math.cos(angle) * radius,
      y: height / 2 + Math.sin(angle) * radius,
    };
  }

  /**
   * Builds simulation-owned node objects from the frozen graph.
   *
   * @returns {boolean} True when the node set or order changed.
   */
  function syncNodes() {
    const previousIds = nodes.map((node) => node.id).join('\u0000');
    const nextIds = view.graph.nodes.map((node) => node.id);
    const count = nextIds.length;
    newNodeIds = new Set();

    const nextNodes = view.graph.nodes.map((node, index) => {
      let simulationNode = nodeCache.get(node.id);
      if (!simulationNode) {
        const position = initialPosition(index, count);
        simulationNode = {
          id: node.id,
          x: position.x,
          y: position.y,
          fx: null,
          fy: null,
          radius: BASE_RADIUS,
          score: null,
          rank: null,
        };
        nodeCache.set(node.id, simulationNode);
        newNodeIds.add(node.id);
      }
      const hasOutgoing = view.graph.edges.some((edge) => edge.source === node.id);
      simulationNode.label = node.label;
      simulationNode.index = index;
      simulationNode.dangling = !hasOutgoing;
      simulationNode.score = view.scores?.get(node.id) ?? null;
      simulationNode.rank = view.ranks?.get(node.id) ?? null;
      return simulationNode;
    });

    for (const id of [...nodeCache.keys()]) {
      if (!nextIds.includes(id)) {
        nodeCache.delete(id);
      }
    }

    nodes = nextNodes;
    applyRadiusScale();
    return previousIds !== nextIds.join('\u0000');
  }

  /**
   * Builds simulation-owned link objects from the frozen graph.
   *
   * @returns {boolean} True when the edge set changed.
   */
  function syncLinks() {
    const nextKeys = view.graph.edges.map((edge) => `${edge.source}\u0000${edge.target}`);
    const previousKeys = [...linkKeys];
    newEdgeKeys = new Set(nextKeys.filter((key) => !linkKeys.has(key)));

    links = view.graph.edges.map((edge, index) => ({
      key: nextKeys[index],
      sourceId: edge.source,
      targetId: edge.target,
      source: edge.source,
      target: edge.target,
    }));
    linkKeys = new Set(nextKeys);
    return (
      previousKeys.length !== nextKeys.length ||
      previousKeys.some((key, index) => key !== nextKeys[index])
    );
  }

  /**
   * Returns the path for one link, trimmed to the circle boundaries.
   *
   * @param {any} link - Simulation link.
   * @returns {string} SVG path data.
   */
  function linkPath(link) {
    const source = link.source;
    const target = link.target;
    if (!source || !target || typeof source.x !== 'number') {
      return '';
    }
    if (source.id === target.id) {
      // Leave the top and re-enter the right edge so the arrow points inward.
      const r = source.radius;
      const startX = source.x;
      const startY = source.y - r - 4;
      const endX = source.x + r + 4;
      const endY = source.y - 4;
      return `M${startX},${startY} C${source.x + 62},${source.y - r - 62} ${source.x + 62},${source.y + r + 10} ${endX},${endY}`;
    }

    const dx = target.x - source.x;
    const dy = target.y - source.y;
    const distance = Math.hypot(dx, dy) || 1;
    const ux = dx / distance;
    const uy = dy / distance;
    const startX = source.x + ux * (source.radius + 3);
    const startY = source.y + uy * (source.radius + 3);
    const endX = target.x - ux * (target.radius + 11);
    const endY = target.y - uy * (target.radius + 11);

    const reciprocal = links.some(
      (other) => other.sourceId === target.id && other.targetId === source.id,
    );
    if (reciprocal) {
      // Both directions bow to their own left, which puts the two arcs on
      // opposite sides of the straight line and keeps both arrowheads readable.
      const controlX = (startX + endX) / 2 - uy * 20;
      const controlY = (startY + endY) / 2 + ux * 20;
      return `M${startX},${startY} Q${controlX},${controlY} ${endX},${endY}`;
    }
    return `M${startX},${startY} L${endX},${endY}`;
  }

  /**
   * Updates every link path and node position after a simulation tick.
   *
   * @returns {void}
   */
  function ticked() {
    linkLayer
      .selectAll('path')
      .attr('d', (link) => linkPath(link));
    nodeLayer
      .selectAll('g.node')
      .attr('transform', (node) => `translate(${node.x},${node.y})`);
  }

  /**
   * Returns the marker id for the current visual state of a link.
   *
   * @param {any} link - Link.
   * @returns {string} Marker URL.
   */
  function markerFor(link) {
    let name = 'default';
    if (view.selectedEdge) {
      const selectedKey = `${view.selectedEdge.source}\u0000${view.selectedEdge.target}`;
      if (link.key === selectedKey) {
        name = 'selected';
      }
    }
    if (view.selectedNodeId) {
      if (link.sourceId === view.selectedNodeId) {
        name = 'out';
      } else if (link.targetId === view.selectedNodeId) {
        name = 'in';
      } else if (!view.selectedEdge) {
        name = 'muted';
      }
    }
    return `url(#${markerPrefix}-${name})`;
  }

  /**
   * Applies selection and connection classes to links.
   *
   * @returns {void}
   */
  function applyLinkState() {
    const selectedEdgeKey = view.selectedEdge
      ? `${view.selectedEdge.source}\u0000${view.selectedEdge.target}`
      : null;
    const inNeighbours = new Set(
      view.selectedNodeId
        ? links.filter((link) => link.targetId === view.selectedNodeId).map((link) => link.sourceId)
        : [],
    );
    const outNeighbours = new Set(
      view.selectedNodeId
        ? links.filter((link) => link.sourceId === view.selectedNodeId).map((link) => link.targetId)
        : [],
    );

    linkLayer
      .selectAll('g.edge')
      .attr('class', (link) => {
        const classes = ['edge'];
        if (link.key === selectedEdgeKey) {
          classes.push('edge--selected');
        }
        if (view.selectedNodeId) {
          if (link.sourceId === view.selectedNodeId) {
            classes.push('edge--out');
          } else if (link.targetId === view.selectedNodeId) {
            classes.push('edge--in');
          } else {
            classes.push('edge--muted');
          }
        }
        if (view.connectionSourceId && link.sourceId === view.connectionSourceId) {
          classes.push('edge--source');
        }
        if (newEdgeKeys.has(link.key)) {
          classes.push('edge--new');
        }
        const sourceNeighbour = inNeighbours.has(link.sourceId);
        const targetNeighbour = outNeighbours.has(link.targetId);
        if (sourceNeighbour || targetNeighbour) {
          classes.push('edge--active-neighbour');
        }
        return classes.join(' ');
      })
      .attr('aria-label', (link) => {
        const source = nodeCache.get(link.sourceId);
        const target = nodeCache.get(link.targetId);
        return `Link from ${source?.label ?? link.sourceId} to ${target?.label ?? link.targetId}`;
      });

    linkLayer
      .selectAll('path.edge__line')
      .attr('marker-end', (link) => markerFor(link));
  }

  /**
   * Applies selection and connection classes to nodes.
   *
   * @returns {void}
   */
  function applyNodeState() {
    const inNeighbours = new Set(
      view.selectedNodeId
        ? links.filter((link) => link.targetId === view.selectedNodeId).map((link) => link.sourceId)
        : [],
    );
    const outNeighbours = new Set(
      view.selectedNodeId
        ? links.filter((link) => link.sourceId === view.selectedNodeId).map((link) => link.targetId)
        : [],
    );

    nodeLayer
      .selectAll('g.node')
      .attr('class', (node) => {
        const classes = ['node'];
        if (node.dangling) {
          classes.push('node--dangling');
        }
        if (node.id === view.selectedNodeId) {
          classes.push('node--selected');
        } else if (view.selectedNodeId) {
          if (inNeighbours.has(node.id)) {
            classes.push('node--in');
          } else if (outNeighbours.has(node.id)) {
            classes.push('node--out');
          } else {
            classes.push('node--muted');
          }
        }
        if (view.selectedEdge) {
          if (node.id === view.selectedEdge.source || node.id === view.selectedEdge.target) {
            classes.push('node--edge-endpoint');
          }
        }
        if (view.connectionMode) {
          classes.push('node--connectable');
          if (node.id === view.connectionSourceId) {
            classes.push('node--source');
          }
        }
        return classes.join(' ');
      })
      .attr('aria-label', (node) => {
        const score =
          typeof node.score === 'number' ? `PageRank ${node.score.toFixed(4)}` : 'No PageRank yet';
        const rank = typeof node.rank === 'number' ? `Rank ${node.rank}. ` : '';
        const dangling = node.dangling ? ' No outgoing links.' : '';
        return `${node.label}. ${rank}${score}.${dangling} Click to inspect.`;
      })
      .attr('aria-pressed', (node) => (node.id === view.selectedNodeId ? 'true' : 'false'));
  }

  /**
   * Applies score text, rank badges and radius transitions.
   *
   * @param {boolean} animate - Whether radius changes may animate.
   * @returns {void}
   */
  function applyScores(animate) {
    const duration = animate && !prefersReducedMotion() ? 320 : 0;

    nodeLayer
      .selectAll('g.node')
      .select('circle.node__body')
      .transition()
      .duration(duration)
      .attr('r', (node) => node.radius);

    nodeLayer
      .selectAll('g.node')
      .select('circle.node__halo')
      .transition()
      .duration(duration)
      .attr('r', (node) => node.radius + 6);

    nodeLayer
      .selectAll('g.node')
      .select('circle.node__dead-ring')
      .transition()
      .duration(duration)
      .attr('r', (node) => node.radius + 5);

    nodeLayer
      .selectAll('g.node')
      .select('text.node__score')
      .text((node) => formatNodeScore(node.score))
      .style('opacity', (node) => (typeof node.score === 'number' ? null : 0));

    nodeLayer
      .selectAll('g.node')
      .select('text.node__label')
      .attr('y', (node) => (typeof node.score === 'number' ? -4 : 4));

    nodeLayer
      .selectAll('g.node')
      .select('g.node__rank')
      .style('display', (node) =>
        typeof node.rank === 'number' && view.scores ? null : 'none',
      );

    nodeLayer
      .selectAll('g.node')
      .select('g.node__rank text')
      .text((node) => (typeof node.rank === 'number' ? String(node.rank) : ''));

    simulation.force('collide', d3.forceCollide((node) => node.radius + 22).iterations(2));
    positionConnectHandles();
  }

  /**
   * Draws nodes, preserving simulation positions across updates.
   *
   * @returns {void}
   */
  function renderNodes() {
    const selection = nodeLayer
      .selectAll('g.node')
      .data(nodes, (node) => node.id);

    selection.exit().remove();

    const enter = selection
      .enter()
      .append('g')
      .attr('class', 'node')
      .attr('role', 'button')
      .attr('tabindex', 0)
      .attr('data-node-id', (node) => node.id)
      .attr('transform', (node) => `translate(${node.x},${node.y})`)
      .classed('node--entering', (node) => newNodeIds.has(node.id));

    enter.append('circle').attr('class', 'node__halo');
    enter.append('circle').attr('class', 'node__dead-ring');
    enter.append('circle').attr('class', 'node__body');
    enter.append('text').attr('class', 'node__label').attr('text-anchor', 'middle');
    enter
      .append('text')
      .attr('class', 'node__score')
      .attr('text-anchor', 'middle')
      .attr('y', 13);

    const rankGroup = enter.append('g').attr('class', 'node__rank');
    rankGroup.append('circle').attr('r', 9);
    rankGroup.append('text').attr('text-anchor', 'middle').attr('dy', '0.34em');

    const handles = enter
      .append('g')
      .attr('class', 'node__connect-handles')
      .attr('aria-hidden', 'true');
    for (const side of CONNECT_HANDLE_SIDES) {
      const handle = handles
        .append('g')
        .attr('class', `node__connect node__connect--${side}`)
        .attr('data-connect-handle', side)
        .attr('role', 'presentation');
      handle.append('circle').attr('r', 9);
      handle.append('path').attr('d', 'M-3.5 0H3.5M0 -3.5V3.5');
      handle.append('title').text((node) => `Drag to create a link from ${node.label}`);
      handle.on('pointerdown', function onHandlePointerDown(event, node) {
        beginNodeConnection(event, node);
      });
    }

    if (!prefersReducedMotion()) {
      enter
        .style('opacity', 0)
        .transition()
        .duration(260)
        .style('opacity', 1);
    }

    const merged = enter.merge(selection);
    merged.attr('data-node-id', (node) => node.id);
    merged.select('text.node__label').text((node) => truncateLabel(node.label));
    merged
      .select('g.node__rank')
      .attr('transform', (node) => `translate(${node.radius * 0.7},${-node.radius * 0.7})`);

    const drag = d3
      .drag()
      .clickDistance(5)
      .filter(
        (event) =>
          !event.ctrlKey &&
          !event.button &&
          !(event.target instanceof Element && event.target.closest('[data-connect-handle]')),
      )
      .on('start', (event, node) => {
        userAdjustedView = true;
        if (!event.active) {
          simulation.alphaTarget(0.12).restart();
        }
        node.fx = node.x;
        node.fy = node.y;
        nodeLayer
          .selectAll('g.node')
          .filter((item) => item.id === node.id)
          .classed('node--dragging', true);
      })
      .on('drag', (event, node) => {
        node.fx = event.x;
        node.fy = event.y;
      })
      .on('end', (event, node) => {
        if (!event.active) {
          simulation.alphaTarget(0);
        }
        node.fx = node.x;
        node.fy = node.y;
        nodeLayer
          .selectAll('g.node')
          .filter((item) => item.id === node.id)
          .classed('node--dragging', false);
      });

    merged.call(drag);
    applyScores(false);
    applyNodeState();
  }

  /**
   * Draws links, preserving keys across updates.
   *
   * @returns {void}
   */
  function renderLinks() {
    const selection = linkLayer
      .selectAll('g.edge')
      .data(links, (link) => link.key);

    selection.exit().remove();

    const enter = selection
      .enter()
      .append('g')
      .attr('class', 'edge')
      .attr('data-edge-key', (link) => link.key)
      .attr('data-source', (link) => link.sourceId)
      .attr('data-target', (link) => link.targetId)
      .attr('role', 'button')
      .attr('tabindex', 0);

    enter
      .append('path')
      .attr('class', 'edge__line')
      .attr('fill', 'none');
    enter
      .append('path')
      .attr('class', 'edge__hit')
      .attr('fill', 'none');

    enter.each(function addTitle(link) {
      d3.select(this)
        .append('title')
        .text(() => {
          const source = nodeCache.get(link.sourceId);
          const target = nodeCache.get(link.targetId);
          return `${source?.label ?? link.sourceId} → ${target?.label ?? link.targetId}`;
        });
    });

    const merged = enter.merge(selection);
    merged.attr('data-source', (link) => link.sourceId);
    merged.attr('data-target', (link) => link.targetId);
    merged.select('title').text((link) => {
      const source = nodeCache.get(link.sourceId);
      const target = nodeCache.get(link.targetId);
      return `${source?.label ?? link.sourceId} → ${target?.label ?? link.targetId}`;
    });

    applyLinkState();
    ticked();

    if (newEdgeKeys.size > 0) {
      if (newEdgeTimer) {
        clearTimeout(newEdgeTimer);
      }
      newEdgeTimer = setTimeout(() => {
        newEdgeKeys = new Set();
        applyLinkState();
      }, prefersReducedMotion() ? 0 : 900);
    }
  }

  /**
   * Applies a full view model to the SVG.
   *
   * @param {GraphView} nextView - View to draw.
   * @returns {void}
   */
  function update(nextView) {
    if (destroyed) {
      return;
    }
    view = {
      ...nextView,
      scores: nextView.scores ?? null,
      ranks: nextView.ranks ?? null,
      selectedNodeId: nextView.selectedNodeId ?? null,
      selectedEdge: nextView.selectedEdge ?? null,
      connectionMode: Boolean(nextView.connectionMode),
      connectionSourceId: nextView.connectionSourceId ?? null,
    };
    svg.classed('graph--connect-mode', view.connectionMode);

    const measuredWidth = Math.max(container.clientWidth || 0, 320);
    const measuredHeight = Math.max(container.clientHeight || 0, 320);
    if (measuredWidth !== width || measuredHeight !== height) {
      width = measuredWidth;
      height = measuredHeight;
      simulation.force('center', d3.forceCenter(width / 2, height / 2));
      simulation.force('x', d3.forceX(width / 2).strength(0.045));
      simulation.force('y', d3.forceY(height / 2).strength(0.045));
    }

    svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('width', '100%')
      .attr('height', '100%')
      .attr(
        'aria-label',
        `Network graph with ${view.graph.nodes.length} pages and ${view.graph.edges.length} hyperlinks.`,
      );

    const nodesChanged = syncNodes();
    const linksChanged = syncLinks();
    const structureChanged = nodesChanged || linksChanged;

    simulation.nodes(nodes);
    linkForce.links(links);
    if (structureChanged) {
      simulation.alpha(newNodeIds.size > 0 ? 0.9 : 0.55).restart();
    }
    renderNodes();
    renderLinks();

    applyScores(!structureChanged);
    applyNodeState();
    applyLinkState();

    if (!hasFit && nodes.length > 0) {
      hasFit = true;
      // The first render happens before the browser has laid out the stage, so
      // the measured canvas can still be the 320px fallback. Fit after layout,
      // then once more after the force layout has stopped spreading nodes.
      requestAnimationFrame(() => {
        fit(false);
        if (fitTimer) {
          clearTimeout(fitTimer);
        }
        fitTimer = setTimeout(() => {
          if (!userAdjustedView) {
            fit(true);
          }
        }, prefersReducedMotion() ? 120 : 900);
      });
    } else if (structureChanged && newNodeIds.size > 0) {
      if (fitTimer) {
        clearTimeout(fitTimer);
      }
      fitTimer = setTimeout(() => fit(true), prefersReducedMotion() ? 40 : 520);
    }
  }

  /**
   * Fits every node inside the viewport.
   *
   * @param {boolean} [animate=true] - Whether to animate the transform.
   * @returns {void}
   */
  function fit(animate = true) {
    if (destroyed || nodes.length === 0) {
      return;
    }
    const minX = Math.min(...nodes.map((node) => node.x - node.radius)) - 54;
    const maxX = Math.max(...nodes.map((node) => node.x + node.radius)) + 54;
    const minY = Math.min(...nodes.map((node) => node.y - node.radius)) - 54;
    const maxY = Math.max(...nodes.map((node) => node.y + node.radius)) + 54;
    const graphWidth = Math.max(maxX - minX, 1);
    const graphHeight = Math.max(maxY - minY, 1);
    const scale = Math.min(width / graphWidth, height / graphHeight, 1.35);
    const transform = d3.zoomIdentity
      .translate(width / 2 - scale * ((minX + maxX) / 2), height / 2 - scale * ((minY + maxY) / 2))
      .scale(scale);

    const shouldAnimate = animate && !prefersReducedMotion();
    if (shouldAnimate) {
      svg.transition().duration(480).call(zoom.transform, transform);
    } else {
      svg.call(zoom.transform, transform);
    }
  }

  /**
   * Releases dragged positions and restarts the force layout.
   *
   * @returns {void}
   */
  function resetLayout() {
    for (const node of nodes) {
      node.fx = null;
      node.fy = null;
    }
    nodes.forEach((node, index) => {
      const target = initialPosition(index, nodes.length);
      node.x = target.x;
      node.y = target.y;
      node.vx = 0;
      node.vy = 0;
    });
    userAdjustedView = false;
    simulation.alpha(1).restart();
    if (fitTimer) {
      clearTimeout(fitTimer);
    }
    fitTimer = setTimeout(() => fit(true), prefersReducedMotion() ? 80 : 760);
  }

  const resizeObserver =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => {
          if (destroyed) {
            return;
          }
          const nextWidth = Math.max(container.clientWidth || 0, 320);
          const nextHeight = Math.max(container.clientHeight || 0, 320);
          if (nextWidth === width && nextHeight === height) {
            return;
          }
          width = nextWidth;
          height = nextHeight;
          simulation.force('center', d3.forceCenter(width / 2, height / 2));
          simulation.force('x', d3.forceX(width / 2).strength(0.045));
          simulation.force('y', d3.forceY(height / 2).strength(0.045));
          simulation.alpha(0.3).restart();
          if (hasFit) {
            if (fitTimer) {
              clearTimeout(fitTimer);
            }
            fitTimer = setTimeout(() => fit(false), prefersReducedMotion() ? 40 : 420);
          }
        })
      : null;
  resizeObserver?.observe(container);

  return {
    update,
    fit,
    resetLayout,
    destroy() {
      destroyed = true;
      stopConnectionDrag();
      interactions.destroy();
      resizeObserver?.disconnect();
      simulation.stop();
      if (fitTimer) {
        clearTimeout(fitTimer);
      }
      if (newEdgeTimer) {
        clearTimeout(newEdgeTimer);
      }
      svg.remove();
    },
  };
}
