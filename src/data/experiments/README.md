# Experiment data

The three shipped networks compared by the application:

| File | Experiment |
| --- | --- |
| `baseline.json` | Six pages, ten links; Support is dangling, Store has no inbound links. |
| `modification-1.json` | Baseline plus `home → support`. |
| `modification-2.json` | Baseline minus `home → docs`. |

Each file follows the `Experiment` shape in `docs/data-models.md` with the result
fields omitted, because scores are computed at runtime and must never be
committed. The `graph` block is complete, not a diff; `changes` records the
machine-readable difference from the baseline so the interface can highlight it.

`index.js` imports the JSON modules and freezes them. `experiment-service`
validates the set on startup: one baseline, two modifications, identical page
order and options. The educational rationale and measured results are in
[`docs/experiment-specification.md`](../../../docs/experiment-specification.md).
