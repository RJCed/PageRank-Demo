# Implementation roadmap

All planned phases are complete. The table below records what each phase
delivered and the evidence that it works. The application is not a mockup: every
score shown in the interface comes from the engine and every graph edit goes
through the domain and service layers.

| Phase | Name | Main modules | Status |
| --- | --- | --- | --- |
| 1 | Graph data model and validation | `domain/graph/*`, `services/graph-service.js` | Complete |
| 2 | Matrix construction and multiplication | `math/matrices/*`, `math/operations/*` | Complete |
| 3 | Probability-vector operations | `math/vectors/probability-vector.js` | Complete |
| 4 | Dangling-page handling | `math/pagerank/dangling-pages.js`, ADR 0002 | Complete — uniform |
| 5 | Damped PageRank iteration | `math/pagerank/iteration.js`, `pagerank-engine.js` | Complete |
| 6 | Convergence and ranking | `math/pagerank/convergence.js`, `ranking.js` | Complete |
| 7 | Experiment comparison | `domain/experiments/*`, `services/experiment-service.js` | Complete |
| 8 | Interactive graph editor | `visualization/graph/*`, `ui/panels/graph-panel.js` | Complete |
| 9 | Mathematical visualization | matrix/chart renderers, technical panels | Complete |
| 10 | Animation and visual polish | `visualization/animation/*`, styles | Complete |
| 11 | Verification and documentation | tests, build, README and docs | Complete |

## Resolved decisions

Every decision that once blocked a phase has an answer. None is inferred from
code at read time.

| Id | Decision | Resolution | Record |
| --- | --- | --- | --- |
| D1 | Dangling-page policy | Uniform redistribution over every page | [ADR 0002](decisions/0002-dangling-page-policy.md), Accepted |
| D2 | Baseline and two modifications | Baseline plus add `Home → Support` and remove `Home → Docs` | [experiment-specification.md](experiment-specification.md) |
| D3 | Page ids and labels | `home, blog, docs, about, store, support` | [data-models.md](data-models.md) |
| D4 | Dangling page in the baseline | Yes — Support has no outgoing links | [experiment-specification.md](experiment-specification.md) |
| D5 | Pages publishing | Workflow exists; enabling Pages is a repository setting | [deployment.md](deployment.md) |

---

## Phase 1 — Graph data model and validation

**Delivered:** `createGraph`, `getNodeIds`, incoming/outgoing accessors,
`cloneGraph`, `validateGraph`, `validateProjectScope`, `assertValidGraph`;
`graph-service` add/remove/rename pages and edges, all immutable, plus the
eight-page cap and the last-page guard.

**Evidence:** 18 tests in `tests/unit/graph/graph.test.js` cover duplicate ids,
unknown endpoints, duplicate edges, invalid labels, node limits and immutability.

## Phase 2 — Matrix construction and multiplication

**Delivered:** `buildAdjacencyMatrix`, `buildTransitionMatrix` (raw, dangling
columns zero), `isColumnStochastic`, `multiplyMatrixVector`, node-order and shape
assertion helpers.

**Evidence:** 15 matrix tests prove the target-row/source-column orientation
(a transposed implementation fails), column sums and dimension errors.

## Phase 3 — Probability-vector operations

**Delivered:** `createUniformVector`, `createTeleportationVector`,
`normalizeVector`, `assertProbabilityVector`.

**Evidence:** 8 vector tests, including zero-sum rejection and the sum-to-one
invariant.

## Phase 4 — Dangling-page handling

**Delivered:** `findDanglingNodes`, `applyDanglingPolicy` with uniform (default)
and self-link modes, `assertDanglingPolicyDecided`, and the resolved matrix in
`buildMatrixView`.

**Evidence:** the baseline's Support page is dangling yet every column of the
resolved matrix sums to 1; the raw matrix is not mutated. ADR 0002 is Accepted.

## Phase 5 — Damped PageRank iteration

**Delivered:** `pagerankStep`, `computePageRank` with `iterationHistory` and L1
`distances`, `createIterationRun` for single steps, `computeScores`.

**Evidence:** the hand-checked three-page network reproduces
`[0.333333, 0.191667, 0.475]` after one step and converges to
`[0.387789, 0.214811, 0.397400]`. `d = 0` returns the teleportation vector.

## Phase 6 — Convergence and ranking

**Delivered:** `vectorL1Distance`, `hasConverged`, `reachedIterationLimit`,
`createRanking`, deterministic tie-breaking, truthful `convergedBy`.

**Evidence:** 26 PageRank tests cover the inclusive tolerance boundary,
iteration-limit stops, rank completeness and determinism.

## Phase 7 — Experiment comparison

**Delivered:** three shipped JSON networks, `createExperimentSet`,
`runExperiment`, `runExperimentSet`, `compareExperiments`,
`validateExperimentSet`, stale-result tracking and shared options.

**Evidence:** 21 experiment tests. Baseline deltas are zero; modification deltas
sum to zero; mismatched node sets or options are rejected. Measured with
`d = 0.85`, tolerance `1e-9`: baseline 47 iterations, modification 1 28,
modification 2 75.

## Phase 8 — Interactive graph editor

**Delivered:** D3 force layout with stable identity, directed arrow markers,
drag, click selection, keyboard selection, link mode with source/target
feedback, rename/delete inspector, add-page limit message, undo, fit and layout
reset, score-scaled nodes, dangling ring, legend and graph status.

**Evidence:** browser checks at 1920×895 and 390×844: add pages to the limit,
reject duplicate/self links, delete and undo, select and inspect neighbours,
switch experiments without losing results.

## Phase 9 — Mathematical visualization

**Delivered:** accessible matrix tables, raw/resolved transition matrices,
probability vector, formula, iteration history, convergence chart, ranking bars,
comparison table and beginner explanation. Technical sections are collapsed by
default.

**Evidence:** run and step show real vectors, distances and iteration counts; the
ranking row and graph node stay synchronised.

## Phase 10 — Animation and visual polish

**Delivered:** light-first token system with dark overrides, graph-first layout,
purposeful transitions, playback speed, pause/replay, reduced-motion rules,
focus-visible states, mobile toolbar, bottom-sheet inspector and no horizontal
overflow.

**Evidence:** Chrome checks in both themes and at 390 px; `prefers-reduced-motion`
removes movement while state changes remain visible.

## Phase 11 — Verification and documentation

**Delivered:** 111 tests in 7 files, a successful production build, updated
README, AGENTS.md, architecture, conventions, data models, module interfaces,
testing strategy, visualization design, experiment specification and deployment
notes.

**Evidence:**

```text
Test Files  7 passed (7)
Tests       111 passed (111)
vite build  ✓ 81 modules transformed
            dist/assets/index-*.css  52.98 kB │ gzip: 10.07 kB
            dist/assets/index-*.js  220.16 kB │ gzip: 65.62 kB
```

## Working rules for future changes

- Start with a failing test for mathematics or behaviour.
- Keep the layer boundaries enforced by `tests/unit/architecture.test.js`.
- Never display a score that did not come from the engine.
- Update `docs/module-interfaces.md` and `docs/data-models.md` when a signature or
  shape changes.
- Run `npm test` and `npm run build` before calling a change done.
- For UI changes, repeat the desktop and 390 px browser checks.
- Update this roadmap and the README when a feature lands or is removed.
