# Mathematical engine

This folder is the whole PageRank engine: pure JavaScript modules with no DOM,
no D3, no `document`, and no imports from `src/ui`, `src/visualization` or
`src/app`. That restriction is what lets the mathematics be tested in Node and
presented without reading UI code.

## Conventions

The single source of truth is
[`docs/mathematical-conventions.md`](../../docs/mathematical-conventions.md):

- Matrices are arrays of rows: `matrix[row][column]`.
- Vectors are column vectors stored as one-dimensional arrays.
- `M[i][j]` is the probability of moving from page `j` to page `i`.
- `buildTransitionMatrix` returns the raw matrix; `applyDanglingPolicy` repairs
  dangling columns. Every column of the resolved matrix sums to 1.
- Node order comes from `getNodeIds(graph)` and is never implied.

## Modules

| File | Responsibility |
| --- | --- |
| `matrices/node-order.js` | Canonical page order and zero-matrix helper. |
| `matrices/matrix-shape.js` | Numeric matrix/vector shape assertions. |
| `matrices/adjacency-matrix.js` | Turn the graph into a 0/1 adjacency matrix. |
| `matrices/transition-matrix.js` | Turn the adjacency matrix into the raw transition matrix (`1/outdegree`; dangling columns zero) and check column sums. |
| `vectors/probability-vector.js` | Uniform vectors, normalisation, probability invariant. |
| `operations/matrix-vector-multiplication.js` | Multiply a matrix by a column vector. |
| `pagerank/dangling-pages.js` | Find pages without outgoing links and repair raw columns with the uniform policy (self-link is supported for tests). |
| `pagerank/iteration.js` | One damped PageRank step `r = d·M·r + (1-d)·v`. |
| `pagerank/convergence.js` | L1 distance, tolerance test, iteration-limit test. |
| `pagerank/ranking.js` | Order pages by score, compare two rankings. |
| `pagerank/run-context.js` | Prepare node order, matrices, teleport vector and options once per run. |
| `pagerank/pagerank-engine.js` | Compose the modules into one documented result with history and distances. |

## Replacing one module

Because each function is a named export taking plain arrays and returning plain
arrays, a module can be rewritten in isolation as long as its documented
contract is preserved. `docs/module-interfaces.md` lists the exact contract of
each function and the callers that would notice a change.

Tests live in `tests/unit/math/`; run `npm test`.
