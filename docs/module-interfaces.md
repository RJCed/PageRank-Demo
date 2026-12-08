# Module interfaces

The public API of every module, and what it takes to change one safely. Every
function here exists. Entries marked **implemented** work today; everything else
throws `ERR_NOT_IMPLEMENTED`, and this document defines the contract its
implementation must satisfy.

General rules that apply to all modules:

- Named exports only. No default exports in `src/`.
- Plain arrays and plain objects cross module boundaries. No classes, no D3
  selections, no DOM nodes.
- Functions never mutate their arguments. They return new arrays/objects.
- Errors carry a `code` (see `src/utils/README.md`).
- Every function documents `@throws`; an undocumented throw is a bug.

## 0. Utilities

### `src/utils/not-implemented.js`

| Export | Contract |
| --- | --- |
| `notImplemented(functionName)` | Returns (does not throw) an `Error` with `code: 'ERR_NOT_IMPLEMENTED'`, `functionName`, and a message starting `Not implemented: `. Call sites use `throw notImplemented(...)`. **Implemented.** |
| `isNotImplementedError(error)` | `boolean`; true when `error.code === 'ERR_NOT_IMPLEMENTED'`. **Implemented.** |

## 1. Configuration

### `src/config/pagerank-config.js`

| Export | Contract |
| --- | --- |
| `DEFAULT_DAMPING_FACTOR` | `0.85`. The only place the number appears. |
| `DEFAULT_MAX_ITERATIONS` | `100`. Hard cap for every mode. |
| `DEFAULT_TOLERANCE` | `1e-9`, L1 distance between consecutive vectors. |
| `MAX_ALLOWED_ITERATIONS` | `10000`. Largest cap accepted by the resolver. |
| `CONVERGENCE_MODE` | Frozen `{ ITERATIONS, TOLERANCE }`. |
| `DANGLING_POLICY_OPTIONS` | Frozen array of `{ id, label, summary }`: `uniform`, `self-link`. A `teleport` option is not listed because it would be numerically identical to `uniform` with this project's uniform `v`. |
| `PAGERANK_DEFAULTS` | Frozen defaults; `danglingPolicy: null` on purpose. |
| `resolvePagerankOptions(overrides)` | Copies the five known keys over the defaults (unknown keys throw; `undefined` means "use the default"), validates ranges (`dampingFactor ∈ [0,1)`, integer `maxIterations` in `[1, 10000]`, `tolerance ∈ (0,1)`, known mode and policy), returns a frozen object. Implemented. |

### `src/config/app-config.js`

`APP_CONFIG` is a frozen object: `name`, `version`, `tagline`, `status`,
`statusMessage`, `mountId`, `documentation` (paths used for links).

## 2. Domain

### `src/domain/graph/graph-model.js`

| Export | Signature | Notes |
| --- | --- | --- |
| `createGraph(nodes, edges)` | `(GraphNode[], GraphEdge[]) → WebGraph` | Validates through `graph-validation`; returns a graph in the given order. |
| `getNodeIds(graph)` | `(WebGraph) → string[]` | Canonical index order; the single source of ordering for the whole app. |
| `getOutgoingEdges(graph, nodeId)` | `(WebGraph, string) → GraphEdge[]` | Empty array means dangling page. Never `undefined`. |
| `cloneGraph(graph)` | `(WebGraph) → WebGraph` | Deep copy; no shared arrays or objects. |

Typedefs: `GraphNode`, `GraphEdge`, `WebGraph` (see
[data-models.md](data-models.md)).

### `src/domain/graph/graph-validation.js`

| Export | Contract |
| --- | --- |
| `validateGraph(graph)` | Structural rules only: at least one node, unique non-empty ids, non-empty labels, known edge endpoints, no duplicate `(source, target)`. Collects **all** issues; never throws for invalid data. |
| `validateProjectScope(graph)` | The assignment's 6-8 page rule. Kept separate so two- and three-page graphs remain valid in documentation and unit tests; `validateExperiment` and `validateExperimentSet` require this check too. |

Both return `ValidationResult` and throw `TypeError` only when the argument is not
an object. Rules are listed in the JSDoc and in `tests/unit/graph/README.md`.

### `src/domain/experiments/experiment-model.js`

| Export | Signature | Notes |
| --- | --- | --- |
| `createExperiment(spec)` | `({id, name, description, graph, changes?}) → Experiment` | Result fields, including `options`, are all `null`; graph is copied; `changes` is copied or `null`. |
| `withResults(experiment, result)` | `(Experiment, result) → Experiment` | Returns a copy with scores, ranking, history, status and `result.options` attached; the input is unchanged. |

### `src/domain/experiments/experiment-validation.js`

| Export | Contract |
| --- | --- |
| `validateExperiment(experiment)` | Checks ids, graph structure and 6-8 page scope, `nodeIds` consistency, ranking completeness, history vector lengths, and that scores have recorded `options`. Returns `ValidationResult`. |
| `validateExperimentSet(experiments)` | Exactly three experiments, unique ids, one baseline (`id === "baseline"`), identical node order across all three, identical recorded `options` across all runs. This is the only function that emits `OPTIONS_MISMATCH`; `validateExperiment` checks one record in isolation. Returns `ValidationResult`. |

## 3. Mathematical engine

All functions are pure: same input → same output, no I/O, no time, no randomness.

### `src/math/matrices/adjacency-matrix.js`

| Export | Contract |
| --- | --- |
| `buildAdjacencyMatrix(graph, nodeIds)` | `n x n` matrix of `0/1`; `A[i][j] = 1` iff `j` links to `i`. Throws `TypeError` for a bad `nodeIds`, `RangeError` if `nodeIds` is not exactly the graph's node set. |

### `src/math/matrices/transition-matrix.js`

| Export | Contract |
| --- | --- |
| `buildTransitionMatrix(graph, nodeIds)` | **Raw** `n x n` matrix; non-dangling column `j` distributes `1/outdegree(j)`, dangling columns are all zeros. The result is column-stochastic only when there are no dangling pages. It does not read `danglingPolicy`; `applyDanglingPolicy` is the sole owner of that repair. |
| `isColumnStochastic(matrix, epsilon = 1e-12)` | `boolean`. Every entry ≥ 0 and every column sums to 1 within `epsilon`. Throws `TypeError` for non-numeric entries, `ERR_DIMENSION_MISMATCH` for a non-square matrix. Used by tests and the debug view. |

### `src/math/vectors/probability-vector.js`

| Export | Contract |
| --- | --- |
| `createUniformVector(size)` | `number[]` of length `size`, each `1/size`. `RangeError` for a non-positive or non-integer size. |
| `normalizeVector(vector)` | New vector whose entries sum to 1. `RangeError` on negative entries or zero sum. Input untouched. |
| `assertProbabilityVector(vector, epsilon = 1e-12)` | Returns `true`; throws `ERR_INVALID_VECTOR` with details otherwise. |

### `src/math/operations/matrix-vector-multiplication.js`

| Export | Contract |
| --- | --- |
| `multiplyMatrixVector(matrix, vector)` | `M · v` as `(M·v)[i] = Σ_j M[i][j]·v[j]`. `TypeError` for non-numeric or jagged input; `ERR_DIMENSION_MISMATCH` for a non-square matrix or wrong vector length. |

### `src/math/pagerank/dangling-pages.js`

| Export | Contract |
| --- | --- |
| `findDanglingNodes(graph, nodeIds)` | `number[]` of indices with no outgoing edge, ascending. Self-links count as outgoing. |
| `applyDanglingPolicy(transitionMatrix, danglingIndices, { danglingPolicy })` | Takes the **raw** matrix (dangling columns all zeros) and returns a new column-stochastic matrix; non-dangling columns unchanged, input untouched. `ERR_DANGLING_POLICY_UNDECIDED` without a policy. |
| `assertDanglingPolicyDecided(options)` | Guard. Returns `true` for a known policy; throws `ERR_DANGLING_POLICY_UNDECIDED` when none is set and `TypeError` for an unknown id (including the removed `"teleport"`). **Implemented** — it contains no mathematics. |

### `src/math/pagerank/iteration.js`

| Export | Contract |
| --- | --- |
| `pagerankStep(transitionMatrix, probabilityVector, { dampingFactor, teleportVector })` | One step of `r = d·M·r + (1−d)·v`. Returns a probability vector of the same length. `TypeError` for bad shapes, `ERR_DIMENSION_MISMATCH` for incompatible sizes. |

### `src/math/pagerank/convergence.js`

| Export | Contract |
| --- | --- |
| `vectorL1Distance(previous, next)` | `Σ |a[i] − b[i]|`, `≥ 0`. `ERR_DIMENSION_MISMATCH` on length mismatch. |
| `hasConverged(previous, next, { tolerance })` | `distance ≤ tolerance` (inclusive). `TypeError` for a non-number, `RangeError` unless `tolerance ∈ (0,1)`. |
| `reachedIterationLimit(iterationCount, maxIterations)` | `iterationCount >= maxIterations`. `RangeError` unless `iterationCount` is a non-negative integer and `maxIterations` a positive integer; `0` is valid because the first check happens before any iteration. |

### `src/math/pagerank/ranking.js`

| Export | Contract |
| --- | --- |
| `createRanking(nodeIds, scores)` | `RankingEntry[]`, highest score first, ranks `1..n`, ties broken by `nodeId` ascending. `ERR_DIMENSION_MISMATCH` on length mismatch. |
| `compareRankings(before, after)` | `RankChange[]` in the order of `after`. `ERR_NODE_SET_MISMATCH` when the page sets differ. |

### `src/math/pagerank/pagerank-engine.js`

| Export | Contract |
| --- | --- |
| `computePageRank(graph, options)` | Composes adjacency → **raw** transition → dangling policy → uniform vector → iteration → convergence → ranking. Returns `PageRankResult`; `converged` is true only for a tolerance stop, and `convergedBy` distinguishes `"tolerance"`, `"iterations"` and `"max-iterations"`. Throws `ERR_DANGLING_POLICY_UNDECIDED`, `ERR_GRAPH_INVALID`, `ERR_DIMENSION_MISMATCH`. Contains no formula of its own. |

## 4. Services

| Module | Export | Contract |
| --- | --- | --- |
| `graph-service` | `createGraphFromSpec(spec)` | Plain `{nodes, edges}` → validated `WebGraph`. `ERR_GRAPH_INVALID` with issues. |
| | `addHyperlink(graph, edge)` | Copy with the edge added. `ERR_UNKNOWN_NODE`, `ERR_DUPLICATE_EDGE`. |
| | `removeHyperlink(graph, edge)` | Copy with the edge removed. `ERR_EDGE_NOT_FOUND`. |
| | `applyNetworkModification(graph, { add = [], remove = [] })` | One copy, several edits, applied in the documented order. |
| `pagerank-service` | `computeScores(graph, options)` | `PageRankResult`; delegates to `computePageRank`. |
| | `createIterationRun(graph, options)` | `IterationRun` for one-step-at-a-time UI. |
| | `buildMatrixView(graph, options)` | `MatrixView`: `nodeIds`, `adjacency`, raw `transition`, `resolvedTransition`, `danglingIndices`, `options`. This is the matrix panel's only data path. |
| `experiment-service` | `createExperimentSet(specs)` | Three experiments, results unset. `ERR_EXPERIMENT_SET_INVALID`. |
| | `runExperiment(experiment, options)` | Copy with results. |
| | `runExperimentSet(experiments, options)` | All experiments with identical options. |
| | `compareExperiments(experiments)` | `ExperimentComparison`, including the shared resolved `options`. `ERR_EXPERIMENTS_NOT_RUN`, `ERR_NODE_SET_MISMATCH`, `ERR_OPTIONS_MISMATCH`. |

## 5. Application

| Module | Export | Contract |
| --- | --- | --- |
| `app/app-state.js` | `INITIAL_STATE` | Frozen empty state template; `status: "boilerplate"`. Every store gets fresh arrays. |
| | `createAppState(overrides)` | `{ getState, update, subscribe }`. Snapshots are deep-cloned and deeply frozen; unknown fields and malformed arrays are rejected; listener failures are isolated. `subscribe` returns an unsubscribe function and throws `TypeError` for a non-function. **Implemented.** |
| `app/app-controller.js` | `createAppController({ mountElement, state })` | `{ start, destroy }`. Builds the header plus `<main>` and four panels, subscribes to state, re-renders on change. `start` is idempotent; `destroy` clears the mount element. Throws `TypeError` for missing dependencies. **Implemented as a shell.** |
| `ui/components/panel-shell.js` | `createPanel({ id, title, description, placeholder })` | `{ element, body, setStatus, destroy }`. `setStatus` writes to a separate `role="status"` live region outside the body; title ids carry a per-instance suffix. Presentation only. **Implemented.** |
| `ui/panels/graph-panel.js` | `createGraphPanel()` | `{ element, render(state), destroy }`. **Implemented** as a placeholder shell. |
| `ui/panels/matrix-panel.js` | `createMatrixPanel()` | Same shape. **Implemented** as a placeholder shell. |
| `ui/panels/simulation-panel.js` | `createSimulationPanel()` | Same shape. **Implemented** as a placeholder shell. |
| `ui/panels/results-panel.js` | `createResultsPanel()` | Same shape. **Implemented** as a placeholder shell. |

## 6. Visualization

All of these are interfaces only, and none may import `src/math` or
`src/services`.

| Module | Export | Contract |
| --- | --- | --- |
| `graph/graph-renderer.js` | `createGraphRenderer(container, options)` | `{ render(graph), setScores(Map), destroy() }`. Draws; never computes. Copies nodes/edges into simulation data because the state graph is deeply frozen. |
| `graph/graph-interactions.js` | `attachGraphInteractions(svgElement, handlers)` | `{ destroy() }`. Emits `onEdgeAdded`, `onEdgeRemoved`, `onNodeSelected`; does not change state. |
| `matrices/matrix-renderer.js` | `createMatrixRenderer(container, options)` | `{ update(matrix), destroy() }`. Accessible table with row/column labels. |
| `charts/convergence-chart.js` | `createConvergenceChart(container, options)` | `{ update(iterationHistory), destroy() }`. |
| `charts/ranking-chart.js` | `createRankingChart(container, options)` | `{ update(ranking), destroy() }`. |
| `animation/animation-controller.js` | `createAnimationController(options)` | `{ play(steps, onFrame), pause(), stop(), destroy() }`. Plays pre-computed frames; respects reduced motion. |

## 7. Replacing one mathematical module

Each scenario below changes one concern without touching the interface.

### 7.1 Change how the damped step is computed

1. Rewrite `pagerankStep` in `src/math/pagerank/iteration.js`.
2. Keep the signature `(matrix, vector, { dampingFactor, teleportVector })` and the
   guarantee that the result is a probability vector of the same length.
3. Add/keep the phase-5 tests from `tests/unit/math/README.md`.
4. Nothing else changes: `pagerank-engine` is the only caller, and it passes plain
   arrays.

### 7.2 Replace the convergence criterion

1. Implement a new function in `src/math/pagerank/convergence.js` (for example
   L∞ instead of L1) and select it in the engine.
2. Keep `hasConverged` returning a boolean and `vectorL1Distance` available for the
   chart, or update the chart's input explicitly.
3. The UI reads `convergedBy` strings, so add a new value to the documented set in
   `data-models.md` and `mathematical-conventions.md` rather than reusing an
   existing one.

### 7.3 Change matrix construction

`buildTransitionMatrix` may be rewritten (dense, cached, computed from the
adjacency matrix in one pass) as long as it returns the **raw** matrix in
`nodeIds` order: `1/outdegree(j)` for non-dangling columns and all zeros for
dangling ones. Column-stochasticity is the job of `applyDanglingPolicy`. Tests
that call `multiplyMatrixVector` or the engine keep passing unchanged.

### 7.4 Change the dangling-page policy

1. Record the decision in `docs/decisions/0002-dangling-page-policy.md`.
2. Set `danglingPolicy` in the experiment/run options (not as a new default buried
   in the code; `PAGERANK_DEFAULTS` stays explicit).
3. Implement the branch in `applyDanglingPolicy`, which is the only place that
   turns a raw all-zero column into a stochastic one. The guard
   `assertDanglingPolicyDecided` stays, and `buildTransitionMatrix` keeps its
   policy-free signature.
4. Only phase-4 tests change. The engine, services and UI are unaffected because
   they pass the option through.

### 7.5 Change the tie-break or ranking display order

`createRanking` owns the order. Keep `rank` 1-based and consecutive and keep
`index` pointing at the canonical node index. The results panel and ranking chart
read `RankingEntry[]` and need no change; only the phase-6 tests do.

### 7.6 Replace matrix–vector multiplication

Only `iteration.js` and the phase-2 tests call it. A new implementation (typed
arrays, blocked loops) must preserve `M · v` semantics and the dimension errors.
Nothing above `math/` notices.

### What would require changing the interface

Changing the vector orientation (row instead of column), dropping `nodeIds`, or
returning objects instead of arrays are **interface changes**. They must be made in
`docs/mathematical-conventions.md` first, then across all callers, and the
architecture test remains unchanged. Prefer not to: the current shape is the point.

## 8. Callers

| Function | Called by |
| --- | --- |
| `resolvePagerankOptions` | services, engine, controller |
| `validateGraph` | `graph-service`, `experiment-validation` |
| `buildTransitionMatrix` | `pagerank-engine`, `pagerank-service.buildMatrixView` |
| `applyDanglingPolicy` | `pagerank-engine`, `pagerank-service.buildMatrixView` |
| `pagerankStep` | `pagerank-engine`, `pagerank-service` (step driver) |
| `createRanking` | `pagerank-engine` |
| `compareRankings` | `experiment-service` |
| `computePageRank` | `pagerank-service` |
| `createGraphFromSpec` | phase-7 data loader (controller or `experiment-service`) |
| `createIterationRun` | controller (the returned driver is held there; the panel receives plain vectors through state) |
| `buildMatrixView` | controller (the result is stored in `state.matrixView`; the panel and renderer receive plain data) |

No UI module appears in the callers of any `math/` function.
