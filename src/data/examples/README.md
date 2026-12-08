# Example data

This folder is currently documentation only. The shipped networks live in
`src/data/experiments/`; small hand-checked graphs used by the tests are defined
inline in the test files, so expected values sit next to the network they
describe.

A file here is worth adding when the same small graph is used by the docs and by
more than one test, for example a three-page graph whose arithmetic appears in
`docs/mathematical-foundations.md`. A teaching fixture may have fewer pages than
the shipped experiments: `validateProjectScope` applies to the experiment set,
not to teaching fixtures.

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
