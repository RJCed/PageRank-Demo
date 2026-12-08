# Testing strategy

## What exists today

Two structural test files, both passing, neither testing mathematics:

| File | Purpose |
| --- | --- |
| `tests/unit/boilerplate.test.js` | Config values (damping 0.85, undecided dangling policy), option validation, the state store, and that a representative sample of placeholders throws `ERR_NOT_IMPLEMENTED`. |
| `tests/unit/architecture.test.js` | Enforces the layer boundaries by scanning static, re-export and dynamic import specifiers after stripping comments, and checks that `src/` has no default exports. |

Everything else in `tests/` is documentation of tests to write. That is
intentional: a mathematical test that passes against a placeholder would be a lie.

## Commands

```bash
npm test           # vitest run, the gate
npm run test:watch # during a phase
```

No coverage provider is installed. `@vitest/coverage-v8` is added only when there is
real implementation to measure; adding it now would report a meaningless number.

CI runs the same gate: `.github/workflows/deploy-pages.yml` executes `npm ci`,
`npm test` and `npm run build` on every push to `main`, every pull request and
manual dispatch. The Pages deploy job runs only from `main` and only after the
build job passes. It does not need Pages to be enabled for the tests to run.

## Structure

```
tests/
  unit/
    boilerplate.test.js        structural, present
    architecture.test.js       structural, present
    math/README.md             planned mathematical tests (+ future *.test.js)
    graph/README.md            planned graph/experiment tests
    experiments/README.md      planned comparison tests
  integration/README.md        planned end-to-end service tests
  fixtures/README.md           shared JSON inputs (empty by design)
```

Naming: `<module>.test.js`, for example
`tests/unit/math/transition-matrix.test.js`. One test file per module under test;
helpers stay inside the file until a second file needs them.

## Rules

1. **Red first.** Every phase starts with the failing test from the matching README
   table. A test written after the code tends to describe what the code does.
2. **Test behaviour, not internals.** Call exported functions with plain arrays.
   Never assert on private helpers or on the number of loops.
3. **Explicit tolerances.** `toBeCloseTo(expected, 12)` for computed values,
   `toBe` only for exact arithmetic on small integers and for structure.
4. **No committed answers.** Fixtures contain inputs only; expected values live in
   the test file, so a wrong implementation cannot "agree" with a stored answer.
5. **No DOM in unit tests.** The math and domain layers are pure. DOM tests arrive
   with phases 9-10, either through `jsdom` or through real-browser checks with the
   Chrome DevTools MCP.
6. **Determinism.** Anything with time, randomness or iteration order in it must be
   made deterministic before it is tested. The engine has none of these.
7. **A test must be able to fail.** When a test passes on the first run against new
   code, temporarily break the code and confirm the test notices.

## Invariants under test

From [mathematical-conventions.md](mathematical-conventions.md). Every one needs at
least one test before its phase is complete.

| Id | Invariant | Test location | Phase |
| --- | --- | --- | --- |
| I1 | `M` is square, `n = nodeIds.length` | `unit/math/transition-matrix.test.js` | 2 |
| I2 | Every column of the resolved `M` sums to 1 ± `1e-12`; a raw matrix with a dangling column is explicitly not stochastic | `unit/math/transition-matrix.test.js` | 2/4 |
| I3 | Every entry of `M` is ≥ 0 | `unit/math/transition-matrix.test.js` | 2 |
| I4 | Every vector length equals `n` | `unit/math/*` dimension cases | 2-5 |
| I5 | `r[i] ≥ 0` and `Σ r[i] = 1 ± 1e-12` | `unit/math/probability-vector.test.js` | 3 |
| I6 | `r(k+1)` is always a probability vector | `unit/math/iteration.test.js` | 5 |
| I7 | Ranking covers all pages, ranks `1..n` | `unit/math/ranking.test.js` | 6 |
| I8 | Comparison deltas sum to 0 ± `1e-9` | `unit/experiments/comparison.test.js` | 7 |
| I9 | Same graph + options ⇒ identical scores | `unit/math/pagerank-engine.test.js` | 5 |

## Failure-path coverage

Every documented error code needs a test that triggers it:

`ERR_DIMENSION_MISMATCH`, `ERR_INVALID_VECTOR`, `ERR_DANGLING_POLICY_UNDECIDED`,
`ERR_GRAPH_INVALID`, `ERR_UNKNOWN_NODE`, `ERR_DUPLICATE_EDGE`,
`ERR_EDGE_NOT_FOUND`, `ERR_NODE_SET_MISMATCH`, `ERR_EXPERIMENTS_NOT_RUN`,
`ERR_EXPERIMENT_SET_INVALID`, `ERR_OPTIONS_MISMATCH`.

Assert on `error.code`, not on the message text, except in the one test that pins
the placeholder message.

## Numerical guidance

| Quantity | Comparison |
| --- | --- |
| Column sums | absolute error ≤ `1e-12` |
| Vector sums | absolute error ≤ `1e-12` |
| Convergence tolerance | the configured value, default `1e-9` |
| Score deltas | `toBeCloseTo(value, 9)` |
| L1 distances | `toBeCloseTo(value, 12)` |
| Displayed rounding | tested in the view layer only, never in the engine |

Do not assert a specific iteration count unless the graph and options are pinned in
that test. Convergence speed is data-dependent; the *criterion* is what matters.

## Planned test suites

The tables live beside the tests, not here:

- `tests/unit/math/README.md` — matrices, multiplication, vectors, dangling pages,
  iteration, convergence, ranking.
- `tests/unit/graph/README.md` — graph model, validation, experiments.
- `tests/unit/experiments/README.md` — comparison and conservation of probability.
- `tests/integration/README.md` — service → engine → domain chains.

## Manual checks that stay manual

- Visual quality of the graph layout and animations (phase 8-10).
- Keyboard navigation across the panel grid.
- Contrast of the dark theme in a real browser.
- Whether the score animation actually communicates change without distracting.
