# Utilities

Cross-layer helpers only. This folder is deliberately small: a generic
`helpers.js` would invite business logic to leak out of the math and domain
modules.

| File | Purpose |
| --- | --- |
| `not-implemented.js` | `notImplemented(name)` builds the error every placeholder throws; `isNotImplementedError(error)` detects it. |

## Error convention used across the project

| Code | Meaning |
| --- | --- |
| `ERR_NOT_IMPLEMENTED` | The interface exists, the implementation does not (this boilerplate). |
| `ERR_DIMENSION_MISMATCH` | Matrix/vector sizes are incompatible. |
| `ERR_INVALID_VECTOR` | Probability-vector invariant violated. |
| `ERR_DANGLING_POLICY_UNDECIDED` | The dangling-page decision has not been made. |
| `ERR_GRAPH_INVALID` | Graph failed validation. |
| `ERR_UNKNOWN_NODE`, `ERR_DUPLICATE_EDGE`, `ERR_EDGE_NOT_FOUND` | Hyperlink editing errors. |
| `ERR_NODE_SET_MISMATCH` | Two rankings or experiments cover different pages. |
| `ERR_EXPERIMENT_SET_INVALID` | The experiment set is not one baseline plus two modifications with a shared node order. |
| `ERR_EXPERIMENTS_NOT_RUN` | Comparison requested before results exist. |
| `ERR_OPTIONS_MISMATCH` | Experiments were run with different resolved options and cannot be compared. |

Errors carry `code`, and where useful a `functionName` or `issues` array, so the
interface can show a specific message instead of a stack trace.
