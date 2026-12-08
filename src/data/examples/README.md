# Example data

Reserved for small, hand-written data used in documentation and tests.

**Nothing is stored here yet.** Sample networks are intentionally not generated
in this task: an example network that no code can score would be misleading, and
the actual baseline and modification networks belong to roadmap phase 7.

When the engine works, this folder can hold:

- `toy-graph.json` — 2-3 pages used in `docs/mathematical-foundations.md` so the
  documentation and the tests use identical numbers.
- `invalid-graph.json` — a deliberately broken graph for validation tests.

Format (documented in `docs/data-models.md`):

```json
{
  "id": "toy-graph",
  "name": "Two pages, one link",
  "nodes": [{ "id": "page-a", "label": "Page A" }],
  "edges": [{ "source": "page-a", "target": "page-b" }]
}
```
