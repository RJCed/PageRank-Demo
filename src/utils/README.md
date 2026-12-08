# Utilities

Cross-layer helpers only. The folder is deliberately close to empty: a generic
`helpers.js` would invite business logic to leak out of the math, domain and
service modules. There is currently no runtime utility module; the modules that
exist carry their own small helpers next to the code they support.

## Error convention used across the project

Errors carry `code`, and where useful a `functionName` or `issues` array, so the
interface can show a specific message instead of a stack trace.

| Code | Meaning |
| --- | --- |
| `ERR_DIMENSION_MISMATCH` | Matrix/vector sizes are incompatible. |
| `ERR_INVALID_VECTOR` | Probability-vector invariant violated. |
| `ERR_DANGLING_POLICY_UNDECIDED` | A caller passed `danglingPolicy: null`. |
| `ERR_DANGLING_POLICY_UNKNOWN` | The policy id is not in `DANGLING_POLICY_OPTIONS`. |
| `ERR_GRAPH_INVALID` | Graph failed validation. |
| `ERR_UNKNOWN_NODE`, `ERR_DUPLICATE_EDGE`, `ERR_EDGE_NOT_FOUND` | Hyperlink editing errors. |
| `ERR_DUPLICATE_NODE_ID`, `ERR_INVALID_NODE_ID`, `ERR_INVALID_LABEL`, `ERR_NODE_LIMIT`, `ERR_LAST_NODE` | Page creation, rename and delete errors. |
| `ERR_NOT_DANGLING_COLUMN` | The dangling-policy helper was handed a column that is not dangling. |
| `ERR_NODE_SET_MISMATCH` | Two rankings or experiments cover different pages. |
| `ERR_EXPERIMENT_SET_INVALID` | The experiment set is not one baseline plus two modifications with a shared node order. |
| `ERR_EXPERIMENTS_NOT_RUN` | Comparison requested before results exist. |
| `ERR_BASELINE_MISSING` | The experiment set has no baseline experiment. |
| `ERR_INVALID_SCORE` | A score is negative, non-finite or outside 0–1. |
| `ERR_OPTIONS_MISMATCH` | Experiments were run with different resolved options and cannot be compared. |

Add a file here only when a helper is genuinely shared by two or more layers. A
function used by one module belongs in that module.
