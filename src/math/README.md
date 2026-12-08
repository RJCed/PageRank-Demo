# Mathematical engine

This folder is the whole PageRank engine: pure JavaScript modules with no DOM,
no D3, no `document`, and no imports from `src/ui`, `src/visualization` or
`src/app`. That restriction is what lets the mathematics be tested in Node and
presented in a university project setting without reading UI code.

**Status: interfaces only.** Every exported function throws an error with
`code === 'ERR_NOT_IMPLEMENTED'` (see `src/utils/not-implemented.js`), with one
exception: `assertDanglingPolicyDecided` is a real guard that contains no
mathematics and throws `ERR_DANGLING_POLICY_UNDECIDED` when no policy is set. No
matrix is built, no vector is normalised, no iteration runs, no score is computed.

## Conventions

The single source of truth is [`docs/mathematical-conventions.md`](../../docs/mathematical-conventions.md):

- Matrices are arrays of rows: `matrix[row][column]`.
- Vectors are column vectors stored as one-dimensional arrays.
- `M[i][j]` is the probability of moving from page `j` to page `i`.
- `buildTransitionMatrix` returns the raw matrix; `applyDanglingPolicy` repairs
  dangling columns. Every column of the **resolved** matrix sums to 1.
- Node order comes from `getNodeIds(graph)` and is never implied.

## Modules

| File | Responsibility | Roadmap phase |
| --- | --- | --- |
| `matrices/adjacency-matrix.js` | Turn the graph into a 0/1 adjacency matrix. | 2 |
| `matrices/transition-matrix.js` | Turn the adjacency matrix into the **raw** transition matrix (`1/outdegree`; dangling columns zero). The column-sum invariant is asserted on the resolved matrix in phase 4. | 2 |
| `vectors/probability-vector.js` | Uniform / teleportation vectors, normalisation, probability invariant. | 3 |
| `pagerank/dangling-pages.js` | Find pages without outgoing links and repair the raw dangling columns with the chosen policy. **Policy undecided.** | 4 |
| `operations/matrix-vector-multiplication.js` | Multiply a matrix by a column vector. | 2 |
| `pagerank/iteration.js` | One damped PageRank step `r = d·M·r + (1-d)·v`. | 5 |
| `pagerank/convergence.js` | Distance, tolerance test, iteration-limit test. | 6 |
| `pagerank/ranking.js` | Order pages by score, compare two rankings. | 6-7 |
| `pagerank/pagerank-engine.js` | Compose the modules above into one documented result. | 5-6 |

## Replacing one module

Because each function is a named export taking plain arrays and returning plain
arrays, a module can be rewritten in isolation as long as its documented
contract is preserved. `docs/module-interfaces.md` lists the exact contract of
each function and the callers that would notice a change.
