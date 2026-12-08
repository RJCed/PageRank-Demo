# Test fixtures

Shared, hand-checkable inputs. **Empty by design**: a fixture is added when the
first test needs it, not before.

## Conventions

- JSON only, no JavaScript, so a fixture can also be loaded by the app from
  `src/data/`.
- One fixture per file, named after what it represents:
  `graph-with-dangling-page.json`, `graph-two-pages.json`.
- Small enough to verify by hand in the test file (2-8 pages).
- No expected results inside the fixture. Expected values live in the test, so a
  wrong implementation cannot "agree" with a committed answer.

## Planned fixtures

| File | Purpose | Phase |
| --- | --- | --- |
| `graph-two-pages.json` | Smallest graph with one directed link; used for hand-computed matrix tests. | 2 |
| `graph-dangling.json` | 6 pages, exactly one with no outgoing links. | 4 |
| `graph-invalid-duplicate-edge.json` | Validation failure case. | 1 |
| `experiments-baseline.json` | Baseline network for comparison tests. | 7 |
