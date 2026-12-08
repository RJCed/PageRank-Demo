# Example data

Reserved for small, hand-written data used in documentation and tests.

**Nothing is stored here yet.** Sample networks are intentionally not generated
in this task: an example network that no code can score would be misleading, and
the actual baseline and modification networks belong to roadmap phase 7.

When the engine works, this folder can hold:

- `toy-graph.json` — a two- or three-page graph used in
  `docs/mathematical-foundations.md`, so the documentation and the tests use
  identical numbers. It is below the assignment's 6-8 page scope; that is allowed
  because `validateGraph` checks structure only and `validateProjectScope` is
  applied to the shipped experiments.
- `invalid-graph.json` — a deliberately broken graph for validation tests.

Format (documented in `docs/data-models.md`). A graph file is exactly
`{ nodes, edges }`; the `{ id, name, description, graph }` envelope belongs to an
experiment file. Both edge endpoints must be declared as nodes:

```json
{
  "nodes": [
    { "id": "page-a", "label": "Page A" },
    { "id": "page-b", "label": "Page B" }
  ],
  "edges": [{ "source": "page-a", "target": "page-b" }]
}
```
