# Unit tests: mathematics

`tests/unit/math/` contains three files and **49 tests**:

| File | Tests | What it proves |
| --- | --- | --- |
| `matrices.test.js` | 15 | Node order, shape validation, adjacency orientation, raw transition matrix, column sums, stochasticity, matrix-vector multiplication. |
| `vectors.test.js` | 8 | Uniform/teleport vectors, normalisation, probability invariant, dimension errors. |
| `pagerank.test.js` | 26 | Dangling policy, one damped step, hand-computed vectors, convergence boundary, iteration limit, ranking, engine result, determinism. |

## Key cases

- A hand-checked 3-page network: one step gives
  `[0.333333, 0.191667, 0.475]`, two steps
  `[0.453750, 0.191667, 0.354583]`, and the converged fixed point is approximately
  `[0.387789, 0.214811, 0.397400]`.
- A dangling column is all zeros in the raw matrix and `1/n` after the uniform
  policy; the resolved matrix is column-stochastic and the raw input is untouched.
- `hasConverged` is inclusive at exactly the tolerance.
- `d = 0` returns the teleportation vector.
- `converged` is true only for a tolerance stop; the fixed-limit modes report
  `iterations` or `max-iterations`.
- Ranking covers every page once, with a deterministic id tie-break.

## Rules

- Compare floats with `toBeCloseTo(..., 12)`, never `toBe`.
- Assert `error.code`, not message text.
- Do not assert an iteration count unless the graph and options are pinned in that
  test. The shipped experiments pin theirs on purpose.
