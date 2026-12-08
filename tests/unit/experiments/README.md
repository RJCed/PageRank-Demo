# Planned tests: experiment comparison

These tests cover the comparison layer once phases 6 and 7 exist. They are the
acceptance tests for the project's core claim: a hyperlink change produces a
measurable change in the ranking.

| Test | Expected |
| --- | --- |
| Baseline run | Scores sum to 1; ranking covers every page. |
| Modification run with the same options | Same node order as the baseline; ids match exactly. |
| `compareExperiments` baseline row | Every `scoreDelta` and `rankDelta` is `0`. |
| Added hyperlink | Score of the link target increases; deltas sum to 0 across pages (probability is conserved). |
| Removed hyperlink | Score of the former target decreases. |
| Determinism | The same graph and options produce identical scores in two runs. |
| Iteration limit vs tolerance | Both stop correctly; a run stopped by `max-iterations` reports `converged: false`. |
| Missing results | `ERR_EXPERIMENTS_NOT_RUN`, never a silent zero. |
| Different node sets | `ERR_NODE_SET_MISMATCH`. |
| Different recorded options | `ERR_OPTIONS_MISMATCH`; never compare a 0.85 run with a 0.9 run. |

## Timing and tolerance rules

- Compare floats with an explicit epsilon (`toBeCloseTo(value, 12)`), never `toBe`.
- Compare complete score vectors when checking conservation: the sum of deltas is
  `0` within `1e-9`.
- Never assert a specific iteration count unless the graph and options are fixed
  in the test; assert the stopping criterion instead.
