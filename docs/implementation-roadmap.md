# Implementation roadmap

Ten phases, each small enough to land in one sitting and verify on its own. The
rule for every phase: **tests first, implementation second, documentation updated in
the same change**. No phase may leave the app pretending to work.

| Phase | Name | Main modules | Depends on | Status |
| --- | --- | --- | --- | --- |
| 1 | Graph data model and validation | `domain/graph/*`, `services/graph-service.js` | — | Not started |
| 2 | Matrix construction and multiplication | `math/matrices/*`, `math/operations/*` | 1 | Not started |
| 3 | Probability-vector operations | `math/vectors/probability-vector.js` | 2 | Not started |
| 4 | Dangling-page handling | `math/pagerank/dangling-pages.js` + ADR | 2, 3 | Blocked by decision D1 |
| 5 | Damped PageRank iteration | `math/pagerank/iteration.js`, `pagerank-engine.js` | 2, 3, 4 | Not started |
| 6 | Convergence and ranking | `math/pagerank/convergence.js`, `ranking.js`, engine | 5 | Not started |
| 7 | Experiment comparison | `domain/experiments/*`, `services/experiment-service.js`, `src/data/experiments/` | 6 | Not started |
| 8 | Interactive graph editor | `visualization/graph/*`, `ui/panels/graph-panel.js` | 1, 7 | Not started |
| 9 | Mathematical visualization | `visualization/matrices/*`, `visualization/charts/*`, panels | 2-7 | Not started |
| 10 | Animation and visual polish | `visualization/animation/*`, `styles/animations.css` | 8, 9 | Not started |

Phase 0 (boilerplate: architecture, interfaces, documentation, tests, deployment
workflow) is complete. Update the Status column and the README status table at the
end of every phase.

## Open decisions

These block the phases noted. Record the outcome where indicated; do not infer an
answer from the code.

| Id | Decision | Blocks | Record in |
| --- | --- | --- | --- |
| D1 | Dangling-page policy: `uniform` or `self-link` (`teleport` is not distinct with a uniform `v`) | 4 | [`decisions/0002-dangling-page-policy.md`](decisions/0002-dangling-page-policy.md) |
| D2 | The baseline network and both hyperlink modifications (which edges) | 7 | [`experiment-specification.md`](experiment-specification.md) §8 |
| D3 | Page ids and labels | 7 | [`data-models.md`](data-models.md) |
| D4 | Whether the baseline includes a dangling page (follows D1) | 7 | [`experiment-specification.md`](experiment-specification.md) §8 |
| D5 | Repository visibility, then enable GitHub Pages | deployment | [`deployment.md`](deployment.md) |

Unblocked start: phase 1 needs nothing. Phases 8-10 can start once their data
exists, but the mathematical phases come first so nothing is drawn from invented
numbers.

---

## Phase 1 — Graph data model and validation

**Objective:** turn plain data into a trusted graph and reject everything else with
an explainable error.

**Modules:** `domain/graph/graph-model.js`, `domain/graph/graph-validation.js`,
`services/graph-service.js`, `src/data/examples/README.md` (format only).

**Dependencies:** none.

**Deliverables:**

- `getNodeIds`, `getOutgoingEdges`, `cloneGraph`, `createGraph`.
- `validateGraph` returning every structural issue with a stable code, plus
  `validateProjectScope` for the 6-8 page assignment rule.
- `createGraphFromSpec`, `addHyperlink`, `removeHyperlink`,
  `applyNetworkModification` — all immutable.
- One hand-written fixture `tests/fixtures/graph-two-pages.json`.

**Testing:** the graph tests listed in `tests/unit/graph/README.md`; the clone test
must fail if a shallow copy is used.

**Done when:** every validation rule has a test, an invalid graph produces all its
issues in one call, and the architecture test still passes.

---

## Phase 2 — Matrix construction and multiplication

**Objective:** produce `A` and `M` with the documented orientation and multiply `M`
by a vector.

**Modules:** `math/matrices/adjacency-matrix.js`,
`math/matrices/transition-matrix.js`,
`math/operations/matrix-vector-multiplication.js`.

**Dependencies:** phase 1.

**Deliverables:**

- `buildAdjacencyMatrix(graph, nodeIds)`.
- `buildTransitionMatrix(graph, nodeIds)` — raw matrix only; dangling columns stay
  all zeros. It takes no policy and does not repair anything; phase 4 owns that.
- `isColumnStochastic(matrix)` — returns false for a raw matrix with a dangling
  column, true after the phase-4 repair.
- `multiplyMatrixVector(matrix, vector)` with explicit dimension errors.

**Testing:** matrix dimensions for 6/7/8 pages; exact entries for a hand-checked
graph; non-dangling columns sum to 1; a dangling column is all zeros and
`isColumnStochastic` is false; both mismatch errors.

**Done when:** the tests prove the column convention (a transposed implementation
must fail them) and no function mutates its input.

---

## Phase 3 — Probability-vector operations

**Objective:** create and check probability vectors.

**Modules:** `math/vectors/probability-vector.js`.

**Dependencies:** phase 2 (lengths come from the matrix size).

**Deliverables:** `createUniformVector`, `normalizeVector`,
`assertProbabilityVector`.

**Testing:** the phase-3 table in `tests/unit/math/README.md`, including a zero-sum
normalisation and a vector that sums to 1.0000001.

**Done when:** the invariant `Σ r = 1 ± 1e-12` is enforced in one place and used by
the tests of later phases.

---

## Phase 4 — Dangling-page handling

**Objective:** make a graph with dead ends produce a valid transition matrix,
according to a **decided** policy.

**Modules:** `math/pagerank/dangling-pages.js`,
`docs/decisions/0002-dangling-page-policy.md`, `config/pagerank-config.js`.

**Dependencies:** phases 2 and 3, plus the policy decision.

**Deliverables:**

- ADR status changed from Proposed to Accepted, with the chosen id in the code.
- `findDanglingNodes` and `applyDanglingPolicy`; the latter takes the raw matrix
  and is the only function that repairs dangling columns.
- `buildMatrixView` in `pagerank-service`, returning adjacency, raw transition,
  resolved transition and the repaired indices.
- The guard stays and keeps throwing while no policy is set.

**Testing:** one dangling page detected; self-link not dangling; each policy makes
the raw matrix column-stochastic; unrelated columns unchanged; the raw matrix is
not mutated.

**Done when:** a graph with a dangling page yields `isColumnStochastic(M) === true`
and the visible policy name matches the ADR.

---

## Phase 5 — Damped PageRank iteration

**Objective:** implement `r = d·M·r + (1−d)·v` once, in one place.

**Modules:** `math/pagerank/iteration.js`, `math/pagerank/pagerank-engine.js`,
`services/pagerank-service.js`.

**Dependencies:** phases 2-4.

**Deliverables:**

- `pagerankStep` returning a probability vector.
- `computePageRank` composing the modules, producing `PageRankResult` with
  `iterationHistory`.
- `createIterationRun` for one step at a time.
- `computeScores` delegating to the engine.
- `converged` true only for a tolerance stop; `convergedBy` precedence documented
  and tested.

**Testing:** hand-computed two-page step; `d = 0` returns the teleport vector; 100
steps keep the invariant; options are validated once, centrally.

**Done when:** the engine returns the numbers from
`docs/mathematical-foundations.md` for the three-page example, and the interface
still shows placeholders (no UI work in this phase).

---

## Phase 6 — Convergence and ranking

**Objective:** stop for a documented reason and order the pages.

**Modules:** `math/pagerank/convergence.js`, `math/pagerank/ranking.js`,
`math/pagerank/pagerank-engine.js`.

**Dependencies:** phase 5.

**Deliverables:**

- `vectorL1Distance`, `hasConverged`, `reachedIterationLimit`.
- Both stopping modes wired through `convergenceMode`; `maxIterations` always a cap.
- `createRanking`, `compareRankings`.
- `PageRankResult.convergedBy` populated correctly, including `max-iterations`.

**Testing:** the phase-6 table; determinism across two runs; inclusive tolerance
boundary; rank completeness and tie-break.

**Done when:** a run reports a truthful `converged`/`convergedBy` pair and the
ranking covers every page exactly once.

---

## Phase 7 — Experiment comparison

**Objective:** run the baseline and two hyperlink modifications with identical
options and compare them.

**Modules:** `domain/experiments/*`, `services/experiment-service.js`,
`src/data/experiments/*.json`.

**Dependencies:** phase 6.

**Deliverables:**

- Three experiment files (data only, no results).
- `createExperimentSet`, `runExperiment`, `runExperimentSet`,
  `compareExperiments`.
- `validateExperimentSet` enforcing one baseline, two modifications, shared node
  order, identical recorded options.
- Every experiment stores `options`; a comparison with mismatched options is
  rejected with `ERR_OPTIONS_MISMATCH`.
- Modifications may store the optional `changes: { add, remove }` block from
  `docs/experiment-specification.md`, so the graph view can highlight edits.

**Testing:** the tests in `tests/unit/experiments/README.md`; deltas sum to 0;
baseline deltas are 0; different node orders and different options rejected.

**Done when:** the comparison shows a ranking change caused by each modification,
and no result is hard-coded anywhere.

---

## Phase 8 — Interactive graph editor

**Objective:** draw the network and let the user add or remove a hyperlink.

**Modules:** `visualization/graph/graph-renderer.js`,
`visualization/graph/graph-interactions.js`, `ui/panels/graph-panel.js`,
`ui/panels/results-panel.js` (read-only summary).

**Dependencies:** phases 1 and 7.

**Deliverables:**

- D3 force layout with directed arrows, labels and stable node identity, on
  simulation-owned copies. `state.graph` is deeply frozen; layout fields must not
  be written onto it.
- Click-drag from one node to another to add a link; select to remove.
- Invalid edits rejected through the service, with the message shown.
- `state.graph` updated via the controller; no editing logic in the renderer.

**Testing:** manual browser checks (Chrome DevTools MCP); a service-level test for
each edit; no math imports in the visualization layer (architecture test).

**Done when:** editing the graph produces a valid graph object, invalid edits are
refused with a readable reason, and the UI never computes scores itself.

---

## Phase 9 — Mathematical visualization

**Objective:** show the matrices, the vector and the convergence curve.

**Modules:** `visualization/matrices/matrix-renderer.js`,
`visualization/charts/convergence-chart.js`,
`visualization/charts/ranking-chart.js`, matrix/simulation/results panels.

**Dependencies:** phases 2-7.

**Deliverables:**

- Accessible matrix tables with row/column headers matching the column convention,
  fed by `pagerank-service.buildMatrixView` through the controller. The panel and
  renderer never import the service or the math layer.
- Vector column with per-page scores.
- Convergence chart (score per iteration and/or L1 distance) from
  `iterationHistory`.
- Ranking bars from `RankingEntry[]`.
- "Next iteration" stepping through `createIterationRun`.

**Testing:** renderer tests with jsdom (or browser checks) for table structure and
labels; data is passed in, never recomputed; keyboard operation of every control.

**Done when:** a visitor can step an iteration and read the matrix entry that
caused the change, with no numbers produced by the visualization layer.

---

## Phase 10 — Animation and visual polish

**Objective:** make changes legible without slowing the user down.

**Modules:** `visualization/animation/animation-controller.js`,
`styles/animations.css`, panels.

**Dependencies:** phases 8 and 9.

**Deliverables:**

- Animated score transitions (number tween and bar width) driven by pre-computed
  frames.
- Graph emphasis following the current scores.
- Reduced-motion mode that removes movement but keeps state changes visible.
- Consistent focus states, contrast and responsive behaviour.

**Testing:** reduced-motion path; animation never mutates state; pause/stop leave a
consistent frame; no layout shift when values change.

**Done when:** every animation communicates a mathematical change, can be paused,
and disappears under `prefers-reduced-motion`.

---

## Working rules

- One phase per branch/commit series; do not mix phases.
- Start each phase by writing the failing test from the matching README table.
- Update `docs/module-interfaces.md` and `docs/data-models.md` when a signature or
  shape changes; that is part of the phase, not follow-up work.
- After code changes: `npm test`, `npm run build`, then
  `agent-workbench graph update .`.
- Update the status table in `README.md` when a phase lands.
- Keep `notImplemented()` in every function you did not implement. Partial phase
  completion must remain visible.
