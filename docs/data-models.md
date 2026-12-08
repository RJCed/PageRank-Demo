# Data models

Every shape that crosses a module boundary, in one place. JSDoc `@typedef`s in the
source are authoritative for editors; this document is the human-readable contract.

Conventions used throughout:

- Field names are camelCase; ids are strings.
- `null` means **not measured yet**. It is never a stand-in for zero.
- Every score array is interpreted through an explicit `nodeIds` array in the same
  order. There is no implicit ordering.
- No model contains DOM nodes, D3 selections or CSS classes.

## 1. Graph

```js
/**
 * @typedef {object} GraphNode
 * @property {string} id
 * @property {string} label
 * @property {string} [url]
 */

/**
 * @typedef {object} GraphEdge
 * @property {string} source
 * @property {string} target
 */

/**
 * @typedef {object} WebGraph
 * @property {GraphNode[]} nodes
 * @property {GraphEdge[]} edges
 */
```

JSON form (used by `src/data/experiments/*.json` later):

```json
{
  "nodes": [
    { "id": "page-a", "label": "Page A" },
    { "id": "page-b", "label": "Page B" }
  ],
  "edges": [{ "source": "page-a", "target": "page-b" }]
}
```

Structural rules (`validateGraph`): at least one node; `id` unique and non-empty;
every edge endpoint exists; no duplicate `(source, target)`; self-links allowed;
`nodes` order is the canonical index order. The assignment's 6-8 page requirement
is a separate project rule (`validateProjectScope`) so two- and three-page graphs
remain usable in documentation and unit tests.

## 2. Validation

```js
/**
 * @typedef {object} ValidationIssue
 * @property {string} code
 * @property {string} message
 * @property {string} [field]
 */

/**
 * @typedef {object} ValidationResult
 * @property {boolean} valid
 * @property {ValidationIssue[]} issues
 */
```

Validation returns issues instead of throwing, so the interface can list them all.
A caller that must stop on invalid input throws itself, using the issue codes.

Issue codes in use or planned: `NODE_COUNT_OUT_OF_SCOPE`, `DUPLICATE_NODE_ID`,
`UNKNOWN_NODE`, `DUPLICATE_EDGE`, `INVALID_LABEL`, `MISSING_NODE_IDS`,
`SCORE_LENGTH_MISMATCH`, `INVALID_RANKING`, `EXPERIMENT_COUNT`, `BASELINE_COUNT`,
`NODE_ORDER_MISMATCH`, `MISSING_OPTIONS`, `OPTIONS_MISMATCH`,
`VALIDATION_NOT_IMPLEMENTED`.

## 3. PageRank options

```js
/**
 * @typedef {object} PagerankOptions
 * @property {number} dampingFactor       // 0 <= d < 1, default 0.85
 * @property {number} maxIterations       // integer 1..10000, default 100
 * @property {number} tolerance           // (0, 1), default 1e-9
 * @property {string} convergenceMode     // 'iterations' | 'tolerance'
 * @property {string|null} danglingPolicy // null until the decision is accepted
 */
```

Produced by `resolvePagerankOptions(overrides)`; the result is frozen. Only the
five documented keys are accepted: unknown keys throw, and `undefined` means
"use the default", so a partially filled form object is safe to spread. All
constants come from `src/config/pagerank-config.js`.

`tolerance` is capped below 1 on purpose. L1 distances between probability
vectors are at most 2, so a larger tolerance would report convergence before the
first real comparison.

## 4. PageRank result

```js
/**
 * @typedef {object} PageRankResult
 * @property {string[]} nodeIds
 * @property {number[]} scores
 * @property {RankingEntry[]} ranking
 * @property {number[][]} iterationHistory  // [iteration][pageIndex]
 * @property {number} iterationCount
 * @property {boolean} converged
 * @property {string} convergedBy          // 'tolerance' | 'iterations' | 'max-iterations'
 * @property {PagerankOptions} options
 */
```

`iterationHistory[0]` is the initial uniform vector, so
`iterationHistory.length === iterationCount + 1`.

`converged` is true only when the L1 tolerance was met. A fixed-iteration run is a
valid finished run, but a fixed limit does not establish convergence, so it
reports `converged: false`, `convergedBy: "iterations"`. Tolerance mode that hits
the safety cap reports `converged: false`, `convergedBy: "max-iterations"`.
Renderers must label the outcome from `convergedBy`, never from `converged` alone.

## 5. Ranking

```js
/**
 * @typedef {object} RankingEntry
 * @property {string} nodeId
 * @property {number} index       // position in nodeIds
 * @property {number} score
 * @property {number} rank        // 1..n, 1 = highest score
 */

/**
 * @typedef {object} RankChange
 * @property {string} nodeId
 * @property {number} previousRank
 * @property {number} currentRank
 * @property {number} rankDelta   // previousRank - currentRank
 * @property {number} scoreDelta  // currentScore - previousScore
 */
```

`nodeId` and `index` are both stored on purpose: `nodeId` survives a re-ordered
graph, `index` maps straight into matrices and vectors.

The domain layer stores the same row as `ExperimentRankingEntry`. It is
redeclared rather than imported so `domain/` does not depend on `math/`, not even
through a JSDoc type reference.

## 6. Experiment

```js
/**
 * @typedef {object} Experiment
 * @property {string} id
 * @property {string} name
 * @property {string} description
 * @property {WebGraph} graph
 * @property {{ add: GraphEdge[], remove: GraphEdge[] }|null} changes
 * @property {string[]|null} nodeIds
 * @property {number[]|null} scores
 * @property {number[][]|null} iterationHistory
 * @property {RankingEntry[]|null} ranking
 * @property {number|null} iterationCount
 * @property {boolean|null} converged
 * @property {string|null} convergedBy
 * @property {PagerankOptions|null} options
 */
```

`changes` is the optional machine-readable diff against the baseline. The
baseline has `null`; a modification may record `{ add, remove }` so the graph view
can highlight the changed edge without diffing the two graphs itself.

`options` records the resolved options that produced the scores. It is `null`
until the experiment has run, and every experiment in a compared set must store an
identical object; otherwise the comparison is invalid (`ERR_OPTIONS_MISMATCH`).
This is what makes the three experiments an honest A/B comparison.

Example JSON excerpt for the planned `src/data/experiments/baseline.json` (the file
does not exist yet). It is deliberately a two-page excerpt: the shipped baseline
must have 6-8 pages, but a short example stays readable and remains structurally
valid. Results are omitted because they are computed at runtime and must never be
committed:

```json
{
  "id": "baseline",
  "name": "Baseline network",
  "description": "Illustrative excerpt; modification-1 and modification-2 are derived from it.",
  "graph": {
    "nodes": [
      { "id": "page-a", "label": "Page A" },
      { "id": "page-b", "label": "Page B" }
    ],
    "edges": [{ "source": "page-a", "target": "page-b" }]
  }
}
```

Why each result field is nullable: an experiment can exist before it is run, and
the interface must distinguish "not run" from "score of zero".

## 7. Experiment comparison

```js
/**
 * @typedef {object} ExperimentComparison
 * @property {string} baselineId
 * @property {PagerankOptions} options
 * @property {Array<{
 *   experimentId: string,
 *   scores: number[],
 *   ranking: RankingEntry[],
 *   scoreDeltas: number[],
 *   rankChanges: RankChange[],
 *   iterationCount: number,
 *   converged: boolean,
 *   convergedBy: string
 * }>} experiments
 */
```

The baseline row is included with zero deltas, which keeps the table rectangular
and makes the comparison self-explanatory. `options` appears once because a valid
comparison uses one resolved option set for all runs.

## 8. Matrix view

```js
/**
 * @typedef {object} MatrixView
 * @property {string[]} nodeIds
 * @property {number[][]} adjacency            // A[i][j] = 1 iff j links to i
 * @property {number[][]} transition           // raw; dangling columns are zero
 * @property {number[][]} resolvedTransition   // after the dangling policy
 * @property {number[]} danglingIndices
 * @property {PagerankOptions} options
 */
```

Returned by `pagerank-service.buildMatrixView`. Both transition matrices are
present on purpose: the raw one shows the zero column, the resolved one shows the
repair. The controller passes the object to the matrix panel, which passes the
individual matrices to `visualization/matrices/matrix-renderer.js`.

## 9. Application state

```js
/**
 * @typedef {object} AppState
 * @property {string} status                 // 'boilerplate' | 'ready' | 'error'
 * @property {WebGraph|null} graph
 * @property {Experiment[]} experiments
 * @property {string|null} activeExperimentId
 * @property {number} iterationIndex          // 0 = initial vector
 * @property {number[]|null} currentVector    // vector at iterationIndex
 * @property {number[]|null} scores           // final scores of the last run
 * @property {MatrixView|null} matrixView      // matrices for the matrix panel
 * @property {ExperimentComparison|null} comparison
 * @property {string|null} error
 */
```

Initial values are in `INITIAL_STATE`: everything empty, status `"boilerplate"`.
Snapshots are deep-cloned and deeply frozen on every update, so a panel cannot
mutate official state by keeping a reference to `graph`, `experiments`,
`matrixView`, a vector or a nested matrix. The freeze is intentional: D3 must
copy nodes and edges into simulation-owned objects before adding `x`, `y`, `vx` or
`vy`. The `IterationRun` driver is
held by the controller, not by the store: it is behaviour, not state.

## 10. Iteration run (interface driver)

```js
/**
 * @typedef {object} IterationRun
 * @property {string[]} nodeIds
 * @property {() => number[]} current
 * @property {() => number[][]} history
 * @property {() => boolean} isFinished
 * @property {() => {vector: number[], iterationCount: number, converged: boolean, convergedBy: string}} next
 * @property {() => void} reset
 */
```

Returned by `pagerank-service.createIterationRun`. It exists so the simulation
panel can advance one iteration without owning a loop. `next()` returns the same
`converged`/`convergedBy` semantics as `PageRankResult`.

## 11. Data files: rules

- `src/data/examples/` holds small illustrative inputs; `src/data/experiments/`
  holds the three experiment definitions.
- Files contain graph data and metadata only — never scores, histories or rankings.
- Each file is loaded through `graph-service.createGraphFromSpec`, never imported as
  a JavaScript module, so validation always runs.
- Fixtures in `tests/fixtures/` follow the same shapes and contain no expected
  outputs; expected values stay in the test file.
