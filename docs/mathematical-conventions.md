# Mathematical conventions

Normative reference. If code and this document disagree, the code is wrong — then
fix the code or change this document in the same commit.

Everything below assumes **column vectors** and matrices stored as **arrays of
rows**.

## 1. Graph

- A page is a node with a unique string `id` and a display `label`.
- A hyperlink is a directed edge `{ source, target }`; `source` contains the link.
- Self-links are allowed. Duplicate `(source, target)` pairs are not.
- The assignment's published networks have 6 to 8 pages. Structural validation
  (`validateGraph`) accepts any number from 1 upwards; the 6-8 rule lives in
  `validateProjectScope` and applies to the three experiments, not to the
  two-page worked examples used in documentation and unit tests.
- **Canonical order** is the order of `graph.nodes`. It defines matrix indices,
  vector entries and ranking ties for the whole application. It is obtained once
  through `getNodeIds(graph)` and passed explicitly to every function; nothing
  infers or sorts it implicitly.

`nodeIds[k]` is the page at index `k`. Every function that takes `nodeIds` also
takes data in that same order.

## 2. Matrix representation

A matrix is `number[][]`, indexed `matrix[row][column]`, rows first:

```
M = [ [ M[0][0], M[0][1], ... ],
      [ M[1][0], M[1][1], ... ],
      ... ]
```

Every matrix in this project is square (`n x n`, `n = nodeIds.length`). A
rectangular matrix is a programming error, reported as `ERR_DIMENSION_MISMATCH`.

## 3. Vector orientation

A vector is `number[]`, a **column vector**: `vector[i]` is the entry for the
page at index `i`.

```
    [ v[0] ]
v = [ v[1] ]
    [ v[2] ]
```

Storing it as a one-dimensional array does not make it a row vector. All formulas,
all function signatures and all documentation use the column-vector reading.

## 4. Matrix-vector multiplication order

`multiplyMatrixVector(matrix, vector)` computes `M · v`, never `v · M`:

```
(M · v)[i] = Σ_j M[i][j] · v[j]
```

The matrix is always the first argument. This is the only multiplication
primitive in the project; no code inlines its own loop.

## 5. Adjacency matrix

`A[i][j] = 1` when there is a hyperlink **from** page `j` **to** page `i`,
otherwise `0`.

Row index = target, column index = source. This matches the transition matrix, so
`A` can be turned into `M` column by column without transposing. Example for
`[a, b]` with the single link `a → b`:

```
A = [ [0, 0],     // row a: nobody links to a
      [1, 0] ]    // row b: a links to b
```

The adjacency matrix is not normalised: entries are only 0 or 1.

## 6. Transition matrix

`M[i][j]` is the probability of moving **from** page `j` **to** page `i`:

```
M[i][j] = 1 / outdegree(j)   if j links to i
M[i][j] = 0                  otherwise
```

`buildTransitionMatrix` returns the **raw** matrix: a dangling page has no
outgoing link, so its column is all zeros. The raw matrix is therefore
column-stochastic only when the graph has no dangling page. `applyDanglingPolicy`
is the only function that repairs those columns, and the result is the matrix
used by the iteration.

Consequences, which must be asserted in tests:

- After the dangling policy, **every column sums to 1** (within `1e-12`).
- Every entry is non-negative.
- Column `j` describes where a surfer on page `j` can go next; row `i` collects
  the probability of arriving at page `i`.
- A page with two outgoing links contributes `0.5` to each of the two rows of the
  pages it links to.

The column sum is the invariant that makes `M · r` a probability vector when `r`
is one. `isColumnStochastic(matrix)` checks it.

## 7. Probability vectors

A probability vector `r` satisfies:

- `r[i] ≥ 0` for every `i`;
- `Σ_i r[i] = 1` within `1e-12`;
- `r.length === nodeIds.length`.

The initial vector is uniform: `r₀[i] = 1/n`. The **teleportation vector** `v` is
also uniform in this project (`v[i] = 1/n`), and it is created by
`createUniformVector(n)`; both uses are documented at that call site.

`null` is not a probability vector. It means "not measured yet" and must never be
treated as all zeros.

## 8. Damped PageRank

```
r(k+1) = d · M · r(k) + (1 − d) · v
```

| Symbol | Meaning | Source |
| --- | --- | --- |
| `r(k)` | PageRank probability vector after iteration `k` | `createUniformVector` for `k = 0` |
| `r(k+1)` | Vector after one more iteration | `pagerankStep` |
| `M` | Column-stochastic matrix after the dangling policy | `buildTransitionMatrix` → `applyDanglingPolicy` |
| `d` | Damping factor, `0 ≤ d < 1` | `DEFAULT_DAMPING_FACTOR` = `0.85` |
| `v` | Teleportation probability vector, uniform | `createUniformVector` |
| `1 − d` | Teleport probability, `0.15` at the default | derived from `d` |

Read as: with probability `d` follow a random outgoing link, with probability
`1 − d` jump to a page drawn from `v`. `d` is never hard-coded outside
`src/config/pagerank-config.js`.

The iteration is a plain matrix-vector multiplication followed by a weighted
addition. That is the whole algorithm for this project; no eigenvalue analysis and
no convergence proof are required.

## 9. Dangling pages — uniform redistribution

A **dangling page** has no outgoing hyperlinks. Its column has no defined
distribution: every entry would be `0`, so the column sums to `0`, `M` stops being
column-stochastic, and probability leaks out of the system on every iteration.

The accepted policy is recorded in
`docs/decisions/0002-dangling-page-policy.md`:

| Id | Column for a dangling page `j` | Effect | Status |
| --- | --- | --- | --- |
| `uniform` | `M[i][j] = 1/n` for all `i` | Surfer jumps to a uniformly random page. Keeps `M` stochastic; slightly flattens scores. | **Accepted and used by the app** |
| `self-link` | `M[j][j] = 1`, all other entries `0` | Surfer stays on the page. Keeps `M` stochastic; entrenches dangling pages. | Supported by the engine for tests and future work |

`teleport` is not a third option here. It would replace the column with the
teleportation vector `v`, and this project's `v` is uniform (`1/n`), so the result
would be numerically identical to `uniform`. A distinct teleport policy would
require a non-uniform `v`, which is out of scope.

Rules that hold for the accepted policy:

- `buildTransitionMatrix` leaves a dangling column all zeros; it does not read the
  policy.
- `applyDanglingPolicy` is the only place that turns that column into a valid
  distribution; it never mutates its input.
- The raw matrix is kept for display, so the student can see the problem being
  solved next to the repaired one.
- Every run records `danglingPolicy` in its resolved options; the interface names
  the policy in the mathematical details and the footer.
- `DEFAULT_DANGLING_POLICY` is `'uniform'`, and `assertDanglingPolicyDecided` still
  throws `ERR_DANGLING_POLICY_UNDECIDED` if a caller explicitly passes `null`.

## 10. Normalisation and precision

- Normalisation divides by the sum of entries; it never mutates its input.
- Do not re-normalise the result of every iteration "to be safe". If the formula
  and the matrix are correct, the sum stays 1 up to rounding error. Re-normalising
  would hide a bug.
- Comparisons use an explicit epsilon, never equality on floats:
  - column sums: `1e-12` absolute;
  - vector sums: `1e-12` absolute;
  - convergence: the configured `tolerance` (`1e-9` by default);
  - displayed values: rounded for display only, never stored rounded.
- Report L1 distance, not squared error, in the interface: it is the quantity the
  tolerance is defined on.

## 11. Stopping criteria

Two criteria exist; both must remain supported.

| Mode | Constant | Stops when | Reported as |
| --- | --- | --- | --- |
| Tolerance | `CONVERGENCE_MODE.TOLERANCE` | `L1(r(k), r(k+1)) ≤ tolerance` | `converged: true`, `convergedBy: "tolerance"` |
| Iterations | `CONVERGENCE_MODE.ITERATIONS` | `iterationCount ≥ maxIterations` | `converged: false`, `convergedBy: "iterations"` |

Rules:

- `converged` is true **only** when the tolerance was met. A fixed-limit run is a
  finished run, not a converged one.
- `maxIterations` is always a hard cap, including in tolerance mode. Hitting the cap
  in tolerance mode reports `converged: false`, `convergedBy: "max-iterations"`.
- Precedence: check the configured criterion first, then the cap. Tolerance mode
  therefore reports `"tolerance"` when both happen on the same step.
- `tolerance` is in `(0, 1)`: L1 distances between probability vectors are at most
  2, so a larger value would "converge" before the first meaningful comparison.
- `maxIterations` is an integer in `[1, 10000]`; 100 is the default.
- `iterationCount` counts completed iterations; the initial vector is iteration 0.
- `iterationHistory[0]` is the initial uniform vector, `iterationHistory[k]` the
  vector after `k` iterations. Its length is `iterationCount + 1`.
- The tolerance test compares consecutive vectors, not the distance to an unknown
  limit.
- The boundary is inclusive: distance exactly equal to the tolerance counts as
  converged.

## 12. Ranking

- Sort by score descending.
- Ties are broken by `nodeId` ascending, so output is deterministic.
- `rank` is 1-based, unique and consecutive: `1..n`. Ties still get different rank
  numbers because the tie-break is deterministic; the interface may draw them as
  equal.
- `RankingEntry.index` is the position in the canonical node order, which lets the
  UI map a ranking row back to a graph node without a lookup by id.

`compareRankings(before, after)` reports, per page:

- `rankDelta = previousRank − currentRank` (positive = moved up);
- `scoreDelta = currentScore − previousScore`.

## 13. Invariants the code must satisfy

| Id | Invariant | Enforced by |
| --- | --- | --- |
| I1 | `M` is square, `n = nodeIds.length` | `buildTransitionMatrix` tests |
| I2 | Every column of the **resolved** `M` sums to 1 ± `1e-12`; raw dangling columns are explicitly not stochastic | `isColumnStochastic` |
| I3 | Every entry of `M` is ≥ 0 | `isColumnStochastic` |
| I4 | Every vector length equals `n` | dimension checks |
| I5 | `r[i] ≥ 0` and `Σ r[i] = 1 ± 1e-12` | `assertProbabilityVector` |
| I6 | `r(k+1)` stays a probability vector for all `k` | iteration tests |
| I7 | Ranking covers all `n` pages with ranks `1..n` | `createRanking` tests |
| I8 | Comparison deltas sum to 0 ± `1e-9` | experiment tests |
| I9 | Same graph + same options ⇒ identical scores | determinism tests |

## 14. Out of scope

- Eigenvalues, the Perron–Frobenius theorem and convergence proofs.
- Sparse-matrix storage, blocking, or performance work beyond `n ≤ 8`.
- Personalised PageRank, weighted links, click data, or time decay.
- Any behaviour that requires a server: the whole computation runs in the browser.
