import { describe, expect, it } from 'vitest';

import {
  cloneGraph,
  createGraph,
  findNode,
  getIncomingEdges,
  getNodeIds,
  getOutgoingEdges,
} from '../../../src/domain/graph/graph-model.js';
import { assertValidGraph, validateGraph, validateProjectScope } from '../../../src/domain/graph/graph-validation.js';
import {
  addHyperlink,
  addNode,
  applyNetworkModification,
  createGraphFromSpec,
  diffGraphEdges,
  removeHyperlink,
  removeNode,
  renameNode,
} from '../../../src/services/graph-service.js';

/**
 * Builds a structurally valid graph with the requested number of pages.
 *
 * @param {number} count - Number of pages.
 * @returns {import('../../../src/domain/graph/graph-model.js').WebGraph} Graph.
 */
function chainGraph(count) {
  const nodes = Array.from({ length: count }, (_, index) => ({
    id: `page-${index}`,
    label: `Page ${index}`,
  }));
  const edges = nodes.slice(0, -1).map((node, index) => ({
    source: node.id,
    target: nodes[index + 1].id,
  }));
  return createGraph(nodes, edges);
}

describe('graph model', () => {
  it('creates a graph in canonical order and returns its ids', () => {
    const graph = createGraph(
      [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
      [{ source: 'a', target: 'b' }],
    );
    expect(getNodeIds(graph)).toEqual(['a', 'b']);
  });

  it('copies nodes and edges instead of sharing them with the caller', () => {
    const nodes = [{ id: 'a', label: 'A' }];
    const edges = [];
    const graph = createGraph(nodes, edges);
    nodes[0].label = 'Changed';
    edges.push({ source: 'a', target: 'a' });
    expect(graph.nodes[0].label).toBe('A');
    expect(graph.edges).toEqual([]);
  });

  it('finds outgoing and incoming links in graph order', () => {
    const graph = createGraph(
      [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
        { id: 'c', label: 'C' },
      ],
      [
        { source: 'a', target: 'b' },
        { source: 'c', target: 'b' },
        { source: 'a', target: 'c' },
      ],
    );
    expect(getOutgoingEdges(graph, 'a')).toEqual([
      { source: 'a', target: 'b' },
      { source: 'a', target: 'c' },
    ]);
    expect(getIncomingEdges(graph, 'b')).toEqual([
      { source: 'a', target: 'b' },
      { source: 'c', target: 'b' },
    ]);
    expect(getOutgoingEdges(graph, 'b')).toEqual([]);
    expect(findNode(graph, 'c')).toEqual({ id: 'c', label: 'C' });
    expect(findNode(graph, 'missing')).toBeNull();
  });

  it('clones deeply so editing the copy leaves the original unchanged', () => {
    const graph = createGraph(
      [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
      [{ source: 'a', target: 'b' }],
    );
    const copy = cloneGraph(graph);
    copy.nodes[0].label = 'Changed';
    copy.edges.push({ source: 'b', target: 'a' });
    expect(graph.nodes[0].label).toBe('A');
    expect(graph.edges).toHaveLength(1);
    expect(copy).not.toBe(graph);
  });
});

describe('graph validation', () => {
  it('accepts every structural page count from one upwards', () => {
    expect(validateGraph(chainGraph(1)).valid).toBe(true);
    expect(validateGraph(chainGraph(2)).valid).toBe(true);
    expect(validateGraph(chainGraph(6)).valid).toBe(true);
    expect(validateGraph(chainGraph(9)).valid).toBe(true);
  });

  it('checks the 6-8 page project scope separately', () => {
    expect(validateProjectScope(chainGraph(6)).valid).toBe(true);
    expect(validateProjectScope(chainGraph(8)).valid).toBe(true);
    const small = validateProjectScope(chainGraph(5));
    const large = validateProjectScope(chainGraph(9));
    expect(small.valid).toBe(false);
    expect(small.issues[0].code).toBe('NODE_COUNT_OUT_OF_SCOPE');
    expect(large.valid).toBe(false);
  });

  it('reports duplicate ids, unknown endpoints, duplicate edges and bad labels together', () => {
    const graph = {
      nodes: [
        { id: 'a', label: 'A' },
        { id: 'a', label: '   ' },
        { id: 'b', label: 'B' },
      ],
      edges: [
        { source: 'a', target: 'missing' },
        { source: 'a', target: 'b' },
        { source: 'a', target: 'b' },
      ],
    };
    const result = validateGraph(graph);
    const codes = result.issues.map((entry) => entry.code);
    expect(result.valid).toBe(false);
    expect(codes).toContain('DUPLICATE_NODE_ID');
    expect(codes).toContain('INVALID_LABEL');
    expect(codes).toContain('UNKNOWN_NODE');
    expect(codes).toContain('DUPLICATE_EDGE');
    expect(result.issues.length).toBeGreaterThanOrEqual(4);
  });

  it('accepts a dangling page at the graph layer', () => {
    const graph = createGraph(
      [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
      [{ source: 'a', target: 'b' }],
    );
    expect(validateGraph(graph).valid).toBe(true);
    expect(getOutgoingEdges(graph, 'b')).toEqual([]);
  });

  it('rejects a non-object input as a programmer error', () => {
    expect(() => validateGraph(null)).toThrowError(TypeError);
    expect(() => validateProjectScope('graph')).toThrowError(TypeError);
  });

  it('turns an invalid graph into one error carrying every issue', () => {
    let caught;
    try {
      assertValidGraph({ nodes: [], edges: [] });
    } catch (error) {
      caught = error;
    }
    expect(caught.code).toBe('ERR_GRAPH_INVALID');
    expect(caught.issues.length).toBeGreaterThan(0);
  });
});

describe('graph service', () => {
  it('loads a graph from a specification', () => {
    const graph = createGraphFromSpec({
      nodes: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
      edges: [{ source: 'a', target: 'b' }],
    });
    expect(getNodeIds(graph)).toEqual(['a', 'b']);
  });

  it('adds and removes links immutably', () => {
    const graph = chainGraph(3);
    const added = addHyperlink(graph, { source: 'page-2', target: 'page-0' });
    expect(added.edges).toHaveLength(3);
    expect(graph.edges).toHaveLength(2);
    const removed = removeHyperlink(added, { source: 'page-2', target: 'page-0' });
    expect(removed.edges).toHaveLength(2);
    expect(added.edges).toHaveLength(3);
  });

  it('refuses duplicate links, unknown pages and missing links', () => {
    const graph = chainGraph(3);
    expect(() => addHyperlink(graph, { source: 'page-0', target: 'page-1' })).toThrowError(
      /already exists/,
    );
    expect(() => addHyperlink(graph, { source: 'page-0', target: 'nope' })).toThrowError(
      /does not exist/,
    );
    expect(() => removeHyperlink(graph, { source: 'page-2', target: 'page-0' })).toThrowError(
      /does not exist/,
    );
    try {
      addHyperlink(graph, { source: 'page-0', target: 'page-1' });
    } catch (error) {
      expect(error.code).toBe('ERR_DUPLICATE_EDGE');
    }
  });

  it('applies several edge changes in one copy', () => {
    const graph = chainGraph(3);
    const modified = applyNetworkModification(graph, {
      remove: [{ source: 'page-0', target: 'page-1' }],
      add: [{ source: 'page-2', target: 'page-0' }],
    });
    expect(modified.edges).toEqual([
      { source: 'page-1', target: 'page-2' },
      { source: 'page-2', target: 'page-0' },
    ]);
    expect(graph.edges).toHaveLength(2);
  });

  it('adds pages up to the eight-page limit and keeps the order', () => {
    let graph = chainGraph(7);
    graph = addNode(graph, { id: 'page-7', label: 'New page' });
    expect(getNodeIds(graph)).toEqual([
      'page-0',
      'page-1',
      'page-2',
      'page-3',
      'page-4',
      'page-5',
      'page-6',
      'page-7',
    ]);
    expect(() => addNode(graph, { id: 'page-8', label: 'Too many' })).toThrowError(
      /maximum of 8/,
    );
  });

  it('renames a page and removes a page with its incident links', () => {
    const graph = chainGraph(4);
    const renamed = renameNode(graph, 'page-1', '  Renamed  ');
    expect(renamed.nodes[1].label).toBe('Renamed');
    expect(graph.nodes[1].label).toBe('Page 1');

    const reduced = removeNode(renamed, 'page-1');
    expect(getNodeIds(reduced)).toEqual(['page-0', 'page-2', 'page-3']);
    expect(reduced.edges).toEqual([{ source: 'page-2', target: 'page-3' }]);
  });

  it('refuses to remove the last page', () => {
    const graph = chainGraph(1);
    expect(() => removeNode(graph, 'page-0')).toThrowError(/at least one page/);
  });

  it('diffs two graphs by hyperlink only', () => {
    const before = chainGraph(3);
    const after = applyNetworkModification(before, {
      remove: [{ source: 'page-0', target: 'page-1' }],
      add: [{ source: 'page-2', target: 'page-0' }],
    });
    expect(diffGraphEdges(before, after)).toEqual({
      add: [{ source: 'page-2', target: 'page-0' }],
      remove: [{ source: 'page-0', target: 'page-1' }],
    });
  });
});
