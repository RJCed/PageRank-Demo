# Unit tests: graph

`tests/unit/graph/graph.test.js` contains **18 tests** covering the graph model,
validation and immutable editing.

| Area | Coverage |
| --- | --- |
| Creation | Canonical node order, copied nodes/edges, empty-edge graphs. |
| Accessors | Outgoing and incoming edges, `findNode`, empty arrays instead of `undefined`. |
| Validation | Duplicate ids, unknown endpoints, duplicate edges, invalid labels, non-object input, all issues collected in one call. |
| Project scope | Six to eight pages accepted; five or nine rejected with `NODE_COUNT_OUT_OF_SCOPE`. |
| Editing | Add/remove hyperlink, add page, rename, delete page removes incident edges, eight-page cap, last-page guard, deep-copy immutability. |

Relation to experiments: `validateGraph` checks structure only, so small teaching
graphs are valid. `validateExperimentSet` applies the 6–8 page project scope to
the shipped experiments.
