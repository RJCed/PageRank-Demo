# Planned unit tests: mathematics

No mathematical test exists yet. These are the tests to write, phase by phase,
with the invariant each one protects. Write them **before** the implementation
(TDD): every test here must fail with `ERR_NOT_IMPLEMENTED` today.

## Phase 2 — matrices and multiplication (`adjacency-matrix`, `transition-matrix`, `matrix-vector-multiplication`)

| Test | Expected |
| --- | --- |
| Adjacency matrix of a known 3-page graph | Exact 0/1 matrix with the documented row/column orientation. |
| Adjacency matrix dimensions | `n x n`, `n === nodeIds.length`, for 6, 7 and 8 pages. |
| Unknown node id in `nodeIds` | `RangeError`, no partial matrix returned. |
| Transition matrix of a graph without dangling pages | Non-dangling columns sum to 1 and `isColumnStochastic(M)` is `true` for epsilon `1e-12`. |
| Raw transition matrix with a dangling page | The dangling column is all zeros, every other column still sums to 1, and `isColumnStochastic(M)` is `false`. |
| Column interpretation | For page `j` with 2 outgoing links, the two `M[i][j]` entries are `0.5`; the rest are `0`. |
| Multiplication with a known matrix and vector | Exact expected vector. |
| Multiplication with a non-square matrix | `ERR_DIMENSION_MISMATCH`. |
| Multiplication with `vector.length !== matrix[0].length` | `ERR_DIMENSION_MISMATCH`. |

## Phase 3 — probability vectors

| Test | Expected |
| --- | --- |
| `createUniformVector(7)` | Seven entries of `1/7`, sum within `1e-12` of 1. |
| `createUniformVector(0)` / `-1` / `2.5` | `RangeError`. |
| `normalizeVector([1, 1, 2])` | `[0.25, 0.25, 0.5]`; input array unchanged. |
| `normalizeVector([0, 0])` | `RangeError` (zero sum). |
| `assertProbabilityVector` on a valid vector | Returns `true`. |
| `assertProbabilityVector` on `[0.5, 0.6]` | `ERR_INVALID_VECTOR`. |
| `assertProbabilityVector` on `[-0.1, 1.1]` | `ERR_INVALID_VECTOR`. |

## Phase 4 — dangling pages

| Test | Expected |
| --- | --- |
| Graph with one page that has no outgoing links | `findDanglingNodes` returns exactly its index. |
| Page with only a self-link | Not reported as dangling. |
| Selected policy applied to a raw dangling column | Column sums to 1; the other columns are byte-for-byte unchanged; the raw input is not mutated. |
| `applyDanglingPolicy` with `danglingPolicy: null` | `ERR_DANGLING_POLICY_UNDECIDED`. |
| Every policy in `DANGLING_POLICY_OPTIONS` | Produces a column-stochastic matrix on the same graph; `uniform` and `self-link` produce different columns, so the test can tell them apart. |

## Phase 5 — damped iteration

| Test | Expected |
| --- | --- |
| One step on a known 2x2 matrix | Matches the hand-computed result. |
| Step output is a probability vector | Sum is 1 within `1e-12`; all entries non-negative. |
| `dampingFactor: 0` | Result equals the teleportation vector. |
| `resolvePagerankOptions({ dampingFactor: 1 })` | `RangeError`; a non-number throws `TypeError`. |
| 100 steps on a small graph | Vector stays a probability vector (no drift, no negatives). |

## Phase 6 — convergence and ranking

| Test | Expected |
| --- | --- |
| `vectorL1Distance([0.5, 0.5], [0.5, 0.5])` | `0`. |
| `vectorL1Distance([1, 0], [0, 1])` | `2`. |
| Length mismatch | `ERR_DIMENSION_MISMATCH`. |
| `hasConverged` at exactly the tolerance | `true` (inclusive boundary). |
| `reachedIterationLimit(100, 100)` | `true`; `(99, 100)` and `(0, 100)` are `false`. |
| `reachedIterationLimit(-1, 100)` | `RangeError`; `0` is valid because the first check precedes every iteration. |
| Stopping outcome | `converged: true` only for `"tolerance"`; fixed-limit mode reports `"iterations"` with `converged: false`; tolerance mode at the cap reports `"max-iterations"`. |
| Ranking of `[0.2, 0.5, 0.3]` | Ranks `1, 2, 3` map to indices `1, 2, 0`. |
| Ranking with a tie | Deterministic: lower node id first. |
| Ranking completeness | `ranking.length === nodeIds.length`, ranks `1..n` with no gaps. |
| `compareRankings` | `rankDelta = previousRank - currentRank`; `scoreDelta` matches the score difference. |
