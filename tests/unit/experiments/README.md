# Unit tests: experiments

`tests/unit/experiments/experiment.test.js` contains **21 tests**. They are the
acceptance tests for the project's core claim: a hyperlink change produces a
measurable change in the ranking.

| Area | Coverage |
| --- | --- |
| Creation | Result fields start `null`, graph and changes are copied, invalid metadata throws. |
| Results | `withResults` attaches scores, ranking, history, distances, options and clears staleness; input unchanged. |
| Staleness | `markResultsStale` keeps scores visible but marks them out of date. |
| Set validation | Exactly three, unique ids, one baseline, shared node order, shared options, complete histories and rankings. |
| Comparison | Baseline deltas are zero; score deltas sum to zero; rank deltas match rank movement; iteration counts and convergence status are reported per experiment. |
| Failures | Missing results, mismatched node sets and mismatched options are refused. |

The shipped experiments take 47, 28 and 75 iterations; recorded in
[`docs/experiment-specification.md`](../../../docs/experiment-specification.md).
