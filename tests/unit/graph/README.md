# Planned unit tests: graph and experiments

No graph test exists yet. These tests define the validation contract that
`graph-validation.js` and `experiment-validation.js` must satisfy.

## Graph model (`createGraph`, `getNodeIds`, `getOutgoingEdges`, `cloneGraph`)

| Test | Expected |
| --- | --- |
| `getNodeIds` | Returns ids in `nodes` order, unmodified. |
| `getOutgoingEdges(graph, 'a')` | Only edges whose `source` is `a`, in graph order. |
| Page with no outgoing edges | Empty array, not `undefined`, no throw. |
| `cloneGraph` | Deep copy: editing the copy's edges leaves the original unchanged. |
| Mutating the original after cloning | Clone unaffected (no shared arrays or objects). |

## Graph validation

| Test | Expected |
| --- | --- |
| 2, 6, 7 and 8 pages | `validateGraph` is `valid: true` with an empty `issues` array (structure only). |
| 5 or 9 pages | `validateProjectScope` is `valid: false`, code `NODE_COUNT_OUT_OF_SCOPE`; `validateGraph` still accepts them when the rest is well formed. |
| Duplicate node id | `valid: false`, code `DUPLICATE_NODE_ID`, `field` names the node. |
| Edge with unknown `source` or `target` | `valid: false`, code `UNKNOWN_NODE`, `field` names the edge. |
| Duplicate edge | `valid: false`, code `DUPLICATE_EDGE`. |
| Empty or whitespace-only label | `valid: false`, code `INVALID_LABEL`. |
| Non-object input | `TypeError` (programmer error, not user error). |
| Multiple problems at once | All reported in one call, not just the first. |
| A dangling page | `valid: true` at this layer; handling happens in the math layer. |

## Experiments

| Test | Expected |
| --- | --- |
| `createExperiment` | All result fields are `null`, graph copied, `changes` copied or `null`. |
| `withResults` | Returns a new object; the input experiment is unchanged. |
| Missing `id` / `name` / `description` | `TypeError`. |
| `validateExperiment` with `scores` but no `nodeIds` | `valid: false`, code `MISSING_NODE_IDS`. |
| `validateExperiment` with `scores` but `options: null` | `valid: false`, code `MISSING_OPTIONS`. |
| Scores length mismatch | `valid: false`, code `SCORE_LENGTH_MISMATCH`. |
| Ranking with duplicate ranks | `valid: false`, code `INVALID_RANKING`. |
| `validateExperimentSet` with 2 or 4 experiments | `valid: false`, code `EXPERIMENT_COUNT`. |
| Two baselines / no baseline | `valid: false`, code `BASELINE_COUNT`. |
| Experiments with different node orders | `valid: false`, code `NODE_ORDER_MISMATCH`. |
| Experiments with different recorded options | `valid: false`, code `OPTIONS_MISMATCH`. |
