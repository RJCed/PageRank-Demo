/**
 * Graph interactions: delegated pointer and keyboard gestures.
 *
 * The renderer owns the SVG and the force simulation; this module turns DOM
 * events into intents such as "this page was selected" or "this hyperlink was
 * selected". It never changes application state and never computes a score.
 *
 * @module visualization/graph/graph-interactions
 */

/**
 * Handlers the renderer exposes to the interaction layer.
 *
 * @typedef {object} GraphInteractionHandlers
 * @property {(nodeId: string) => void} [onNodeSelected] - Pointer click on a page.
 * @property {(edge: {source: string, target: string}) => void} [onEdgeSelected] - Pointer click on a link.
 * @property {(nodeId: string) => void} [onNodeActivated] - Enter/Space on a focused page.
 * @property {() => void} [onCanvasClick] - Click on empty canvas.
 * @property {() => void} [onDelete] - Delete/Backspace on a focused page.
 * @property {() => void} [onEscape] - Escape anywhere inside the SVG.
 * @property {() => boolean} [isClickSuppressed] - True immediately after a drag.
 */

/**
 * Finds the closest ancestor matching a selector, stopping at the SVG root.
 *
 * @param {Element|null} target - Event target.
 * @param {string} selector - CSS selector.
 * @param {Element} root - Root element that must contain the match.
 * @returns {Element|null} Matching element, or null.
 */
function closestWithin(target, selector, root) {
  if (!(target instanceof Element)) {
    return null;
  }
  const match = target.closest(selector);
  return match && root.contains(match) ? match : null;
}

/**
 * Reads a hyperlink from a data attribute pair.
 *
 * @param {Element} element - Edge element.
 * @returns {{source: string, target: string}|null} Edge, or null when malformed.
 */
function readEdge(element) {
  const source = element.getAttribute('data-source');
  const target = element.getAttribute('data-target');
  return source && target ? { source, target } : null;
}

/**
 * Attaches delegated interactions to a rendered graph.
 *
 * D3 attaches dragging to each node; clicks and keyboard activation are handled
 * here by delegation, so re-rendering a node never stacks listeners.
 *
 * @param {SVGElement} svgElement - Rendered SVG root.
 * @param {GraphInteractionHandlers} handlers - Intent callbacks.
 * @returns {{ destroy: () => void }} Detach handle.
 *
 * @throws {TypeError} If the SVG element is missing.
 */
export function attachGraphInteractions(svgElement, handlers = {}) {
  if (!svgElement || typeof svgElement.addEventListener !== 'function') {
    throw new TypeError('attachGraphInteractions expects an SVG element.');
  }

  function suppressClick() {
    return typeof handlers.isClickSuppressed === 'function' && handlers.isClickSuppressed();
  }

  function handleClick(event) {
    if (suppressClick()) {
      return;
    }
    const node = closestWithin(event.target, '[data-node-id]', svgElement);
    if (node) {
      handlers.onNodeSelected?.(node.getAttribute('data-node-id'));
      return;
    }
    const edgeElement = closestWithin(event.target, '[data-edge-key]', svgElement);
    if (edgeElement) {
      const edge = readEdge(edgeElement);
      if (edge) {
        handlers.onEdgeSelected?.(edge);
      }
      return;
    }
    handlers.onCanvasClick?.();
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape') {
      handlers.onEscape?.();
      return;
    }

    const node = closestWithin(event.target, '[data-node-id]', svgElement);
    if (node) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handlers.onNodeActivated?.(node.getAttribute('data-node-id'));
        return;
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        handlers.onDelete?.();
      }
      return;
    }

    const edgeElement = closestWithin(event.target, '[data-edge-key]', svgElement);
    if (!edgeElement) {
      return;
    }
    const edge = readEdge(edgeElement);
    if (!edge) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handlers.onEdgeSelected?.(edge);
      return;
    }
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      handlers.onDelete?.();
    }
  }

  svgElement.addEventListener('click', handleClick);
  svgElement.addEventListener('keydown', handleKeyDown);

  return {
    destroy() {
      svgElement.removeEventListener('click', handleClick);
      svgElement.removeEventListener('keydown', handleKeyDown);
    },
  };
}
