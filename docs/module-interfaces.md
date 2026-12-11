# Module interfaces

The public API of every runtime module, and what it takes to change one safely.
Every function here is implemented and exercised by the application or the test
suite. There are no `ERR_NOT_IMPLEMENTED` placeholders left.

General rules that apply to all modules:

- Named exports only. No default exports in `src/`.
- Plain arrays and plain objects cross module boundaries. No classes, no D3
  selections, no DOM nodes outside presentation modules.
- Functions never mutate their arguments. They return new arrays/objects.
- Errors carry a `code` (see `src/utils/README.md`).
- An undocumented throw is a bug.

## 1. Configuration

### `src/config/pagerank-config.js`

| Export | Contract |
| --- | --- |
| `DEFAULT_DAMPING_FACTOR` | `0.85`. The engine accepts `0 ≤ d < 1`; the UI offers `0.00–0.99` in `0.01` steps. |
| `DEFAULT_MAX_ITERATIONS` | `100`. Hard cap for every mode. |
| `DEFAULT_TOLERANCE` | `1e-9`, L1 distance between consecutive vectors. |
| `MAX_ALLOWED_ITERATIONS` | `10000`. Largest cap accepted by the resolver. |
| `CONVERGENCE_MODE` | Frozen `{ ITERATIONS, TOLERANCE }`. |
| `DANGLING_POLICY_OPTIONS` | Frozen array of `{ id, label, summary }`: `uniform`, `self-link`. |
| `DEFAULT_DANGLING_POLICY` | `'uniform'`, the accepted ADR 0002 policy. |
| `PAGERANK_DEFAULTS` | Frozen defaults, including `danglingPolicy: 'uniform'`. |
| `resolvePagerankOptions(overrides)` | Copies the five known keys over the defaults (unknown keys throw; `undefined` means "use the default"), validates ranges (`dampingFactor ∈ [0,1)`, integer `maxIterations` in `[1, 10000]`, `tolerance ∈ (0,1)`, known mode and policy), returns a frozen object. |

### `src/config/app-config.js`

`APP_CONFIG` is a frozen object: `name`, `version`, `tagline`, `status`,
`statusMessage`, `mountId`, `maxPages` (8), `minPages` (1), `playbackFrameMs`
(520) and `documentation` paths.

## 2. Domain

### `src/domain/graph/graph-model.js`

| Export | Signature | Notes |
| --- | --- | --- |
| `createGraph(nodes, edges)` | `(GraphNode[], GraphEdge[]) → WebGraph` | Validates structure; returns a graph in the given order. |
| `getNodeIds(graph)` | `(WebGraph) → string[]` | Canonical index order for the whole app. |
| `getOutgoingEdges(graph, nodeId)` | `(WebGraph, string) → GraphEdge[]` | Empty array means dangling. |
| `getIncomingEdges(graph, nodeId)` | `(WebGraph, string) → GraphEdge[]` | Used by the inspector. |
| `findNode(graph, nodeId)` | `(WebGraph, string) → GraphNode|null` | Label lookup. |
| `cloneGraph(graph)` | `(WebGraph) → WebGraph` | Deep copy; no shared arrays or objects. |

### `src/domain/graph/graph-validation.js`

| Export | Contract |
| --- | --- |
| `validateGraph(graph)` | Structural rules: at least one node, unique non-empty ids, non-empty labels, known endpoints, no duplicate `(source, target)`. Self-links are structurally allowed; the editor rejects them as a user action. Collects all issues; never throws for invalid data. |
| `validateProjectScope(graph)` | The 6–8 page rule for shipped experiment sets. Kept separate so smaller graphs remain valid in tests and docs. |
| `assertValidGraph(graph)` | Throws `ERR_GRAPH_INVALID` with the collected `issues` when invalid; returns the graph otherwise. |

### `src/domain/experiments/experiment-model.js`

| Export | Signature | Notes |
| --- | --- | --- |
| `createExperiment(spec)` | `({id, name, description, graph, changes?}) → Experiment` | Result fields, including `options`, are `null`; graph and `changes` are copied. |
| `withResults(experiment, result)` | `(Experiment, result) → Experiment` | Returns a copy with scores, ranking, history, distances, iteration count, convergence, options and `resultsStale: false`; input unchanged. |
| `markResultsStale(experiment)` | `(Experiment) → Experiment` | Copy with `resultsStale: true`; scores stay visible. |

### `src/domain/experiments/experiment-validation.js`

| Export | Contract |
| --- | --- |
| `validateExperiment(experiment)` | Checks ids, graph structure and 6–8 page scope, `nodeIds` consistency, ranking completeness, history vector lengths, distances, and that scores have recorded options. Returns `ValidationResult`. |
| `validateExperimentSet(experiments)` | Exactly three experiments, unique ids, one baseline (`id === "baseline"`), identical node order and identical recorded options across all runs. Emits `OPTIONS_MISMATCH` and `NODE_ORDER_MISMATCH`. Returns `ValidationResult`. |

## 3. Mathematical engine

All functions are pure: same input → same output, no I/O, no time, no randomness.

### Shape and order helpers

| Module | Export | Contract |
| --- | --- | --- |
| `matrices/node-order.js` | `assertNodeOrder(graph, nodeIds)` | Returns `true` when `nodeIds` is the graph's exact node set in the given order; throws `ERR_NODE_ORDER_MISMATCH` otherwise. |
| | `createZeroMatrix(size)` | `n × n` array of zeros. |
| `matrices/matrix-shape.js` | `assertNumericMatrix(matrix)` | Returns `true`; throws `TypeError` for non-array, jagged or non-numeric input. |
| | `assertSquareMatrix(matrix)` | Square numeric matrix or `ERR_DIMENSION_MISMATCH`. |
| | `assertNumericVector(vector)` | Non-empty numeric array or `TypeError`. |

### `src/math/matrices/adjacency-matrix.js`

| Export | Contract |
| --- | --- |
| `buildAdjacencyMatrix(graph, nodeIds)` | `n × n` matrix of `0/1`; `A[i][j] = 1` iff `j` links to `i`. Throws `TypeError` for a bad `nodeIds`, `ERR_NODE_ORDER_MISMATCH` if the order does not match the graph. |

### `src/math/matrices/transition-matrix.js`

| Export | Contract |
| --- | --- |
| `buildTransitionMatrix(graph, nodeIds)` | **Raw** `n × n` matrix; non-dangling column `j` distributes `1/outdegree(j)`, dangling columns are all zeros. It does not read `danglingPolicy`; `applyDanglingPolicy` is the sole owner of the repair. |
| `isColumnStochastic(matrix, epsilon = 1e-12)` | `boolean`. Every entry ≥ 0 and every column sums to 1 within `epsilon`. Throws `TypeError` for non-numeric entries, `ERR_DIMENSION_MISMATCH` for a non-square matrix. |
| `columnSums(matrix)` | `number[]` with one sum per column, used by the matrix tables. |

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
| `applyDanglingPolicy(transitionMatrix, danglingIndices, { danglingPolicy })` | Takes the **raw** matrix (dangling columns all zeros) and returns a new column-stochastic matrix; non-dangling columns unchanged, input untouched. Throws for an undecided or unknown policy. |
| `assertDanglingPolicyDecided(options)` | Returns `true` for a known policy; throws `ERR_DANGLING_POLICY_UNDECIDED` when none is set and `ERR_DANGLING_POLICY_UNKNOWN` for an unknown id. |

### `src/math/pagerank/iteration.js`, `convergence.js`, `ranking.js`

| Export | Contract |
| --- | --- |
| `pagerankStep(transitionMatrix, probabilityVector, { dampingFactor, teleportVector })` | One step of `r = d·M·r + (1−d)·v`. Returns a probability vector of the same length. Dimension errors for incompatible shapes. |
| `vectorL1Distance(previous, next)` | `Σ |a[i] − b[i]|`, `≥ 0`. `ERR_DIMENSION_MISMATCH` on length mismatch. |
| `hasConverged(previous, next, { tolerance })` | `distance ≤ tolerance` (inclusive). `RangeError` unless `tolerance ∈ (0,1)`. |
| `reachedIterationLimit(iterationCount, maxIterations)` | `iterationCount >= maxIterations`. Non-negative integer count, positive integer cap. |
| `createRanking(nodeIds, scores)` | `RankingEntry[]`, highest score first, ranks `1..n`, ties broken by `nodeId` ascending. |
| `compareRankings(before, after)` | `RankChange[]` in the order of `after`. `ERR_NODE_SET_MISMATCH` when the page sets differ. |

### `src/math/pagerank/run-context.js`

| Export | Contract |
| --- | --- |
| `createRunContext(graph, options)` | Prepares everything a run needs once: validated graph, node order, adjacency, raw transition, resolved transition, dangling indices, teleportation vector, initial uniform vector and resolved options. Used by full runs, step runs and the matrix view so they cannot disagree. |

### `src/math/pagerank/pagerank-engine.js`

| Export | Contract |
| --- | --- |
| `computePageRank(graph, options)` | Composes the context → iteration → convergence → ranking. Returns `PageRankResult` with `scores`, `ranking`, `iterationHistory`, `distances`, `iterationCount`, `converged`, `convergedBy` and `options`. `converged` is true only for a tolerance stop. |

## 4. Services

| Module | Export | Contract |
| --- | --- | --- |
| `graph-service` | `createGraphFromSpec(spec)` | Plain `{nodes, edges}` → validated `WebGraph`. `ERR_GRAPH_INVALID` with issues. |
| | `addHyperlink(graph, edge)` | Copy with the edge added. `ERR_UNKNOWN_NODE`, `ERR_DUPLICATE_EDGE`. |
| | `removeHyperlink(graph, edge)` | Copy with the edge removed. `ERR_EDGE_NOT_FOUND`. |
| | `applyNetworkModification(graph, { add = [], remove = [] })` | One copy, several edits, in documented order. |
| | `addNode(graph, node)` | Copy with `{id, label}` appended. `ERR_NODE_LIMIT`, `ERR_DUPLICATE_NODE_ID`, `ERR_INVALID_NODE_ID`, `ERR_INVALID_LABEL`. |
| | `renameNode(graph, nodeId, label)` | Copy with a trimmed, non-empty label. |
| | `removeNode(graph, nodeId)` | Copy without the page and all incident links. `ERR_LAST_NODE` when one page remains. |
| | `diffGraphEdges(before, after)` | `{ add, remove }` edge diff, used for experiment change labels. |
| `pagerank-service` | `computeScores(graph, options)` | `PageRankResult`; delegates to `computePageRank`. |
| | `createIterationRun(graph, options)` | `IterationRun` for one-step-at-a-time UI. |
| | `buildMatrixView(graph, options)` | `MatrixView` with adjacency, raw/resolved transition, dangling indices, outdegrees, raw/resolved column sums and options. |
| | `rankScores(nodeIds, scores)` | Ranking for an arbitrary intermediate vector, using the same tie-break as the engine. |
| `experiment-service` | `createExperimentSet(specs)` | Three experiments, results unset. `ERR_EXPERIMENT_SET_INVALID`. |
| | `runExperiment(experiment, options)` | Copy with results. |
| | `runExperimentSet(experiments, options)` | All experiments with identical options. |
| | `compareExperiments(experiments)` | `ExperimentComparison`, including shared options and per-page deltas. `ERR_EXPERIMENTS_NOT_RUN`, `ERR_NODE_SET_MISMATCH`, `ERR_OPTIONS_MISMATCH`. |

## 5. Application

| Module | Export | Contract |
| --- | --- | --- |
| `app/app-state.js` | `INITIAL_STATE` | Frozen template with `status: "ready"` and empty derived fields. Every store gets fresh arrays. |
| | `createAppState(overrides)` | `{ getState, update, subscribe }`. Snapshots are deep-cloned and deeply frozen; unknown fields and malformed arrays are rejected; listener failures are isolated. `subscribe` returns an unsubscribe function. |
| `app/app-controller.js` | `createAppController({ mountElement, state })` | `{ start, destroy }`. Builds the header, graph workspace and the panels below it, subscribes to state, forwards intents to services and owns the `IterationRun` driver and playback timer. `start` is idempotent; `destroy` clears the mount element and all listeners. |

## 6. UI components and panels

Components take data in and emit intent out. They never import `src/math` or
`src/services`.

| Module | Export | Contract |
| --- | --- | --- |
| `ui/components/panel-shell.js` | `createPanel({ id, eyebrow, title, description })` | `{ element, body, setStatus, destroy }`. Status lives in a separate `role="status"` region. `placeholder` remains an optional body message. |
| `ui/components/disclosure.js` | `createDisclosure({ id, title, description })` | `{ element, body, destroy }`. Native `<details>` with a summary button, `aria-expanded` handled by the element itself. |
| `ui/components/mathml.js` | `createMath(markup, options)`, `createPagerankFormula(options)` | MathML elements for accessible formulas; no external math library and no TeX parsing. |
| `ui/components/help-dialog.js` | `createHelpDialog()` | Native `<dialog>` with shortcut and math help; `{ element, open, close, destroy }`. |
| `ui/components/toast.js` | `createToastRegion()` | Polite live region; `{ element, show(message, tone), destroy }`. |
| `ui/components/controls.js` | `createButton`, `createIconButton`, `setPressed`, `setDisabled` | Accessible buttons with optional icon, tooltip and pressed state. |
| `ui/components/icons.js` | `createIcon(name, options)` | Inline SVG icon factory. |
| `ui/panels/graph-panel.js` | `createGraphPanel(actions)` | `{ element, render(state), destroy }`. Toolbar, experiment switcher, renderer host, legend, status and inspector. |
| `ui/panels/simulation-panel.js` | `createSimulationPanel(actions)` | `{ element, render(state), destroy }`. Run/Step/Play/Pause/Replay/Reset plus stopping rule, editable damping factor and metrics. |
| `ui/panels/results-panel.js` | `createResultsPanel(actions)` | `{ element, render(state), destroy }`. Ranked rows and score bars. |
| `ui/panels/comparison-panel.js` | `createComparisonPanel(actions)` | `{ element, render(state), destroy }`. Experiment table with deltas. |
| `ui/panels/matrix-panel.js` | `createMatrixPanel()` | `{ element, render(state), destroy }`. Collapsed mathematical details. |
| `ui/panels/explanation-panel.js` | `createExplanationPanel(actions)` | `{ element, render(state), destroy }`. Nine-step beginner walkthrough in a disclosure; the prose is fixed and its worked numbers come from application state. |

## 7. Visualization

None of these modules may import `src/math`, `src/services` or `src/app`.
They receive already-computed data and emit intent callbacks.

| Module | Export | Contract |
| --- | --- | --- |
| `graph/graph-renderer.js` | `createGraphRenderer(container, options)` | `{ update(view), fit(), resetLayout(), destroy() }`. D3 force layout, arrows, score-scaled circles, dangling ring, selection, four cardinal drag-to-connect handles and reduced-motion handling. `onNodeConnected(sourceId, targetId)` fires when a handle is dropped on another page. Copies nodes/edges because state is frozen. |
| `graph/graph-interactions.js` | `attachGraphInteractions(svgElement, handlers)` | `{ destroy() }`. Emits `onNodeSelected`, `onNodeActivated`, `onEdgeSelected`, `onCanvasClick`, `onEscape` and `onDelete`; the renderer owns drag physics. |
| `matrices/matrix-renderer.js` | `createMatrixRenderer(container, options)` | `{ update(matrix, context), destroy() }`. Accessible table with row/column labels, highlighted columns and optional column sums. |
| `charts/convergence-chart.js` | `createConvergenceChart(container, options)` | `{ update({distances, iterationIndex, tolerance}), destroy() }`. Plots real L1 distances. |
| `charts/ranking-chart.js` | `createRankingChart(container, options)` | `{ update(ranking, {rankChanges, stale, selectedNodeId}), destroy() }`. Score bars and keyboard-selectable rows. |
| `animation/animation-controller.js` | `createAnimationController({ frameDurationMs })` | `{ play(steps, onFrame), pause(), stop(), destroy() }`. Plays pre-computed frames; pause retains the index. |

## 8. Replacing one mathematical module

### Change how the damped step is computed

Rewrite `pagerankStep` in `src/math/pagerank/iteration.js`, keep the
`(matrix, vector, { dampingFactor, teleportVector })` signature and the
probability-vector guarantee, then run the PageRank tests. The engine and the step
driver are the only callers.

### Replace the convergence criterion

Add the criterion in `src/math/pagerank/convergence.js` and select it in the
engine and `createIterationRun` together. Keep `vectorL1Distance` available for
the chart, or update the chart input explicitly. The UI reads `convergedBy`
strings; add a new documented value rather than reusing an existing one.

### Change matrix construction

`buildTransitionMatrix` may be rewritten as long as it returns the **raw** matrix
in `nodeIds` order: `1/outdegree(j)` for non-dangling columns and zeros for
dangling ones. Column-stochasticity is `applyDanglingPolicy`'s job.

### Change the dangling-page policy

Record a new ADR that supersedes 0002, set `danglingPolicy` in the run options,
and implement the branch in `applyDanglingPolicy`. Only policy tests and the
documentation of measured results change; the engine, services and UI pass the
option through.

### Change the tie-break or ranking display order

`createRanking` owns the order. Keep `rank` 1-based and consecutive and `index`
pointing at the canonical node index. The results panel and ranking chart read
`RankingEntry[]` and need no change.

### What would require changing the interface

Changing the vector orientation (row instead of column), dropping `nodeIds`, or
returning objects instead of arrays are **interface changes**. Update
`docs/mathematical-conventions.md` first, then every caller. The architecture
test remains unchanged.

## 9. Callers

| Function | Called by |
| --- | --- |
| `resolvePagerankOptions` | controller, services, engine |
| `validateGraph` | `graph-service`, `experiment-validation` |
| `createRunContext` | `pagerank-engine`, `pagerank-service` |
| `pagerankStep` | `pagerank-engine`, `pagerank-service` (step driver) |
| `createRanking` | `pagerank-engine`, `pagerank-service.rankScores` |
| `compareRankings` | `experiment-service` |
| `computePageRank` | `pagerank-service.computeScores` |
| `createGraphFromSpec` | `experiment-service.createExperimentSet` |
| `createIterationRun` | controller (the driver is held there; panels receive plain vectors through state) |
| `buildMatrixView` | controller (the result is stored in `state.matrixView`) |

No UI module appears in the callers of any `math/` function.
