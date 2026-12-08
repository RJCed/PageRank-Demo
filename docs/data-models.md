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

Rules: 6-8 nodes in project scope; `id` unique and non-empty; every edge endpoint
exists; no duplicate `(source, target)`; self-links allowed; `nodes` order is the
canonical index order.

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

Issue codes in use or planned: `NODE_COUNT_OUT_OF_RANGE`, `DUPLICATE_NODE_ID`,
`UNKNOWN_NODE`, `DUPLICATE_EDGE`, `INVALID_LABEL`, `MISSING_NODE_IDS`,
`SCORE_LENGTH_MISMATCH`, `INVALID_RANKING`, `EXPERIMENT_COUNT`, `BASELINE_COUNT`,
`NODE_ORDER_MISMATCH`, `VALIDATION_NOT_IMPLEMENTED`.

## 3. PageRank options

```js
/**
 * @typedef {object} PagerankOptions
 * @property {number} dampingFactor      // 0 <= d < 1, default 0.85
 * @property {number} maxIterations      // positive integer, default 100
 * @property {number} tolerance          // positive, default 1e-9
 * @property {string} convergenceMode    // 'iterations' | 'tolerance'
 * @property {string|null} danglingPolicy // null until the decision is accepted
 */
```

Produced by `resolvePagerankOptions(overrides)`; the result is frozen. All
constants come from `src/config/pagerank-config.js`.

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

## 6. Experiment

```js
/**
 * @typedef {object} Experiment
 * @property {string} id
 * @property {string} name
 * @property {string} description
 * @property {WebGraph} graph
 * @property {string[]|null} nodeIds
 * @property {number[]|null} scores
 * @property {number[][]|null} iterationHistory
 * @property {RankingEntry[]|null} ranking
 * @property {number|null} iterationCount
 * @property {boolean|null} converged
 * @property {string|null} convergedBy
 */
```

Example JSON for the planned `src/data/experiments/baseline.json` (the file does
not exist yet) — results omitted, because they are computed at runtime and must
never be committed:

```json
{
  "id": "baseline",
  "name": "Baseline network",
  "description": "Initial six-page network; modification-1 and modification-2 are derived from it.",
  "graph": {
    "nodes": [{ "id": "page-a", "label": "Page A" }],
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
 * @property {Array<{
 *   experimentId: string,
 *   scores: number[],
 *   ranking: RankingEntry[],
 *   scoreDeltas: number[],
 *   rankChanges: RankChange[],
 *   iterationCount: number,
 *   converged: boolean
 * }>} experiments
 */
```

The baseline row is included with zero deltas, which keeps the table rectangular
and makes the comparison self-explanatory.

## 8. Application state

```js
/**
 * @typedef {object} AppState
 * @property {string} status                 // 'boilerplate' | 'ready' | 'error'
 * @property {WebGraph|null} graph
 * @property {Experiment[]} experiments
 * @property {string|null} activeExperimentId
 * @property {number} iterationIndex          // 0 = initial vector
 * @property {string|null} error
 */
```

Initial values are in `INITIAL_STATE`: everything empty, status `"boilerplate"`.

## 9. Iteration run (interface driver)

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
panel can advance one iteration without owning a loop.

## 10. Data files: rules

- `src/data/examples/` holds small illustrative inputs; `src/data/experiments/`
  holds the three experiment definitions.
- Files contain graph data and metadata only — never scores, histories or rankings.
- Each file is loaded through `graph-service.createGraphFromSpec`, never imported as
  a JavaScript module, so validation always runs.
- Fixtures in `tests/fixtures/` follow the same shapes and contain no expected
  outputs; expected values stay in the test file.
