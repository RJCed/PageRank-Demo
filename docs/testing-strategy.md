# Testing strategy

## What exists today

The suite is unit-level and runs in Node through Vitest. It has **111 passing
tests in 7 files**:

| File | Tests | Covers |
| --- | --- | --- |
| `tests/unit/graph/graph.test.js` | 18 | Graph creation, canonical order, validation issues, project scope, immutable editing, page limit, last-page guard. |
| `tests/unit/math/matrices.test.js` | 15 | Node order, shape checks, adjacency orientation, raw transition matrix, column sums, stochasticity, matrix-vector multiplication. |
| `tests/unit/math/vectors.test.js` | 8 | Uniform and teleportation vectors, normalisation, probability invariant, dimension errors. |
| `tests/unit/math/pagerank.test.js` | 26 | Dangling policy (including an explicitly undecided policy), damped step, hand-computed vectors, convergence boundary, iteration limit, ranking, engine results, determinism. |
| `tests/unit/experiments/experiment.test.js` | 21 | Experiment creation, result attachment, stale marking, three-experiment validation, comparison, score deltas, rank changes, mismatched node sets/options. |
| `tests/unit/config-and-state.test.js` | 15 | Damping defaults, option validation, convergence modes, eight-page configuration, state snapshots, immutability, subscribers. |
| `tests/unit/architecture.test.js` | 8 | Layer boundaries, no default exports, config leaf rule, no UI imports of math/services. |

There are no automated DOM tests. UI behaviour is verified manually in Chrome;
see the browser checklist below.

## Commands

```bash
npm test           # vitest run, the gate (111 tests)
npm run test:watch # during development
npm run build      # production build, also part of the gate
```

CI runs the same gate: `.github/workflows/deploy-pages.yml` executes `npm ci`,
`npm test` and `npm run build` on every push to `main`, every pull request and
manual dispatch. The Pages deploy job runs only from `main` and only after the
build job passes. It does not need Pages to be enabled for tests to run.

## Structure

```text
tests/
  unit/
    architecture.test.js       layer boundaries, exports
    config-and-state.test.js   constants, options, state store
    graph/graph.test.js        graph model and editing
    math/matrices.test.js      matrices and multiplication
    math/vectors.test.js       probability vectors
    math/pagerank.test.js      dangling policy, iteration, convergence, ranking
    experiments/experiment.test.js  experiment set and comparison
    .../README.md              notes beside each layer
  integration/README.md        explains why there is no separate integration layer
  fixtures/README.md           fixtures are inline in tests; no JSON files
```

Naming: `<subject>.test.js`, one file per layer/concern. Helpers stay inside the
file until a second file needs them.

## Rules

1. **Test behaviour, not internals.** Call exported functions with plain arrays.
   Never assert on private helpers or on the number of loops.
2. **Explicit tolerances.** `toBeCloseTo(expected, 12)` for computed values,
   `toBe` only for exact arithmetic on small integers and for structure.
3. **No committed answers.** Tests build their own small networks; expected values
   live in the test file, so a wrong implementation cannot "agree" with a stored
   answer.
4. **No DOM in unit tests.** The math and domain layers are pure. Browser checks are
   manual, described below.
5. **Determinism.** The engine has no time or randomness. Ranking ties break on
   node id.
6. **A test must be able to fail.** When a test passes on the first run against new
   code, temporarily break the code and confirm the test notices.

## Invariants under test

From [mathematical-conventions.md](mathematical-conventions.md).

| Id | Invariant | Where |
| --- | --- | --- |
| I1 | `M` is square, `n = nodeIds.length` | `matrices.test.js` |
| I2 | Every column of the resolved `M` sums to 1 ± `1e-12`; a raw matrix with a dangling column is explicitly not stochastic | `matrices.test.js`, `pagerank.test.js` |
| I3 | Every entry of `M` is ≥ 0 | `matrices.test.js` |
| I4 | Every vector length equals `n` | `matrices.test.js`, `vectors.test.js`, `pagerank.test.js` |
| I5 | `r[i] ≥ 0` and `Σ r[i] = 1 ± 1e-12` | `vectors.test.js`, `pagerank.test.js` |
| I6 | `r(k+1)` is always a probability vector | `pagerank.test.js` |
| I7 | Ranking covers all pages, ranks `1..n` | `pagerank.test.js` |
| I8 | Comparison deltas sum to 0 ± `1e-9` | `experiment.test.js` |
| I9 | Same graph + options ⇒ identical scores | `pagerank.test.js` |
| I10 | A graph edit or PageRank option change after a run marks results stale | `experiment.test.js` |

## Failure-path coverage

Thrown error codes asserted in the suite:

`ERR_DIMENSION_MISMATCH`, `ERR_INVALID_VECTOR`, `ERR_GRAPH_INVALID`,
`ERR_DANGLING_POLICY_UNDECIDED`, `ERR_UNKNOWN_NODE`, `ERR_DUPLICATE_EDGE`,
`ERR_NODE_SET_MISMATCH`, `ERR_EXPERIMENTS_NOT_RUN`, `ERR_OPTIONS_MISMATCH`.

Validation issue codes asserted in the suite:

`NODE_COUNT_OUT_OF_SCOPE`, `DUPLICATE_NODE_ID`, `UNKNOWN_NODE`,
`DUPLICATE_EDGE`, `INVALID_LABEL`, `MISSING_NODE_IDS`, `MISSING_OPTIONS`,
`SCORE_LENGTH_MISMATCH`, `INVALID_RANKING`, `EXPERIMENT_COUNT`,
`BASELINE_COUNT`, `NODE_ORDER_MISMATCH`, `OPTIONS_MISMATCH`,
`CHANGES_MISMATCH`.

Not every error code in `src/utils/README.md` has a dedicated test yet; the
remaining ones are exercised indirectly or documented as contract. Add a test
when a code becomes part of user-visible behaviour.

Assert on `error.code` or `issues[].code`, not on message text.

## Numerical guidance

| Quantity | Comparison |
| --- | --- |
| Column sums | absolute error ≤ `1e-12` |
| Vector sums | absolute error ≤ `1e-12` |
| Convergence tolerance | the configured value, default `1e-9` |
| Score deltas | `toBeCloseTo(value, 9)` |
| L1 distances | `toBeCloseTo(value, 12)` |
| Displayed rounding | tested by eye, never in the engine |

Do not assert a specific iteration count unless the graph and options are pinned
in that test. The shipped experiments are pinned on purpose; their verified counts
(47, 28, 75) are recorded in
[experiment-specification.md](experiment-specification.md).

## Browser checklist

Performed in Chrome with the dev server at 1920×895 and an emulated 390×844
mobile viewport:

- Boot with six pages and ten links; no console errors.
- Run: converges in 47 iterations; node sizes, ranking and comparison update.
- Step: one real vector per click; Step disables at the end.
- Play and Pause: playback freezes and resumes at the current iteration; after
  manual stepping, Play continues from the recorded step.
- Change the damping factor from `0.85` to `0.90`: the graph chip, applied
  formula and run metadata update, and the next run converges with the new
  value. Changing it after a run marks the scores stale. An out-of-range value
  or one with more than two decimals is rejected with a visible message and the
  previous value is restored.
- Add pages to eight; the ninth shows the explicit limit message.
- Click a page without moving the pointer: it becomes selected, the inspector
  opens and four `+` handles appear. Drag a page body: it moves without opening
  the inspector.
- Close the inspector, then reselect the same page or hyperlink: the inspector
  body repopulates instead of staying empty.
- With a page selected, press `Create link from this page`: the connect banner
  appears, the button disables and reads `Choosing destination…`, and the
  inspector shows the destination instruction. Click another page to create the
  link. Escape cancels the mode and restores the normal button without clearing
  the selected page.
- Select a page; four `+` handles appear at its cardinal edges. Drag one onto
  another page: the dashed connector starts at the pressed handle, ends at the
  target boundary with a visible arrowhead, the target highlights, and the link
  is created on drop. Dropping on empty space adds
  nothing. Dragging to a page that already receives the link shows the duplicate
  warning. Escape cancels without adding a link or changing the selection.
- Paired links render as two separated arcs, each arrowhead points into its
  target, and single links remain straight.
- Duplicate link and self-link are rejected with a readable message.
- Rename a page with the inspector's Save button: the node, inspector and
  experiment labels update together, and Undo restores the previous name.
- Delete a page removes its links; Undo restores the graph.
- A graph edit shows the stale banner and stale experiment marker; rerun clears it.
- Switching experiments preserves each experiment's links and results.
- Iteration-limit mode stops at 100 and labels the outcome correctly.
- Mathematical details open, matrices match the graph order, history is real.
- Help dialog, theme toggle, keyboard focus and Escape work.
- No horizontal overflow at 390 px; toolbar stays one row; inspector is usable.
- `prefers-reduced-motion` removes movement without hiding state changes.

## Known gaps

- No automated DOM or drag-and-drop test; the browser checklist is manual.
- No coverage provider is installed. Adding one is reasonable, but the current
  suite is deliberately focused on invariants rather than a percentage.
- No integration test directory; the service → engine chain is covered indirectly
  through `experiment.test.js` and `config-and-state.test.js`.
