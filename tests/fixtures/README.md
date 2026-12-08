# Test fixtures

There are no JSON fixture files. The tests build their small networks inline with
`createGraph`, so the expected values sit next to the graph they describe and a
wrong implementation cannot "agree" with a stored answer.

If a graph is reused by several test files and by the documentation, add one JSON
file here with the same shape as `src/data/examples/`:

```json
{
  "nodes": [
    { "id": "page-a", "label": "Page A" },
    { "id": "page-b", "label": "Page B" }
  ],
  "edges": [{ "source": "page-a", "target": "page-b" }]
}
```

Rules:

- Inputs only; never expected scores, rankings or iteration counts.
- Small enough to verify by hand (2–4 pages).
- One graph per file, named after what it represents.
