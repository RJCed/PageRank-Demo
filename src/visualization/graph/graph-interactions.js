/**
 * Graph interactions: selection, dragging and hyperlink editing gestures.
 *
 * Interactions produce intent (`onEdgeAdded`, `onNodeSelected`) and leave the
 * state change to the controller and services. This module must not import from
 * `src/math`.
 *
 * @module visualization/graph/graph-interactions
 */

import { notImplemented } from '../../utils/not-implemented.js';

/**
 * Callbacks the renderer exposes to the interaction layer.
 *
 * @typedef {object} GraphInteractionHandlers
 * @property {(edge: import('../../domain/graph/graph-model.js').GraphEdge) => void} [onEdgeAdded]
 * @property {(edge: import('../../domain/graph/graph-model.js').GraphEdge) => void} [onEdgeRemoved]
 * @property {(nodeId: string) => void} [onNodeSelected]
 */

/**
 * Attaches pointer and drag interactions to a rendered graph.
 *
 * @param {SVGElement} svgElement - Rendered SVG root.
 * @param {GraphInteractionHandlers} handlers - Intent callbacks.
 * @returns {{ destroy: () => void }} Detach handle.
 *
 * @throws {Error} With `code === 'ERR_NOT_IMPLEMENTED'` in this boilerplate.
 *
 * TODO: Implement in roadmap phase 8.
 */
export function attachGraphInteractions(svgElement, handlers) {
  throw notImplemented('attachGraphInteractions');
}
