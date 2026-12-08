# Experiment specification

What the three shipped experiments contain, why the chosen links are
educationally useful, and the measured results. The files live in
`src/data/experiments/` and contain networks only; every score is computed at run
time.

## 1. Purpose

The educational claim:

> changing one hyperlink changes the ranking, and the new ranking appears after a
> finite, observable number of iterations.

Everything except the hyperlink modification is held constant: same pages, same
node order, same damping factor, same stopping rule.

## 2. Shipped set

| Id | Name | Role |
| --- | --- | --- |
| `baseline` | Baseline network | Reference: six pages, ten links |
| `modification-1` | Add Home → Support | Turns the dangling page into a linked page |
| `modification-2` | Remove Home → Docs | Removes one of Docs's strongest inbound links |

All three use the same six pages in the same order:

`home, blog, docs, about, store, support`

Labels: Home, Blog, Docs, About, Store, Support.

### Baseline edges

| Source | Target | Teaching role |
| --- | --- | --- |
| Home | Blog | Home's vote is split across three links |
| Home | Docs | Docs receives a link from the strongest page |
| Home | About | About receives only this vote |
| Blog | Home | Reciprocal link back to the hub |
| Blog | Support | Support has one inbound link |
| Docs | Home | Docs votes back |
| Docs | Blog | Blog receives a second vote |
| About | Home | About votes back |
| Store | Home | Store votes for Home but has no inbound links |
| Store | Docs | Store's second vote |

Support has **no outgoing links**, so it is the dangling page that exercises the
uniform redistribution policy. Store has **no incoming links**, which keeps the
bottom of the ranking interesting.

### Modification 1 — add `Home → Support`

Home now splits its vote across four links instead of three. Support stops being
dangling, so the uniform redistribution column disappears. The link is
educationally useful because it shows two effects at once: Support gains a direct
vote from the most important page and moves from fifth to second; the pages that
already shared Home's links lose a little probability.

`changes.add` is `[{ home, support }]`; nothing is removed.

### Modification 2 — remove `Home → Docs`

Docs loses its strongest inbound link and falls from third to fifth. Blog keeps
its links, About keeps its single vote, and Support moves up one place because
probability is redistributed. The link is educationally useful because it is a
pure removal: no page becomes dangling, and the change isolates the effect of one
lost vote.

`changes.remove` is `[{ home, docs }]`; nothing is added.

## 3. Measured results

Run with `d = 0.85`, uniform teleportation, uniform dangling policy, tolerance
`1e-9`, iteration cap 100. All three converged by tolerance.

### Baseline — 47 iterations

| Rank | Page | Score |
| --- | --- | --- |
| 1 | Home | 0.330888 |
| 2 | Blog | 0.203254 |
| 3 | Docs | 0.155573 |
| 4 | About | 0.137135 |
| 5 | Support | 0.129766 |
| 6 | Store | 0.043384 |

### Modification 1 — 28 iterations

| Rank | Page | Score | Change |
| --- | --- | --- | --- |
| 1 | Home | 0.312485 | −0.018403 |
| 2 | Support | 0.195203 | +0.065437, up 3 |
| 3 | Blog | 0.179167 | −0.024087, down 1 |
| 4 | Docs | 0.141435 | −0.014138, down 1 |
| 5 | About | 0.119057 | −0.018078, down 1 |
| 6 | Store | 0.052654 | +0.009270 |

### Modification 2 — 75 iterations

| Rank | Page | Score | Change |
| --- | --- | --- | --- |
| 1 | Home | 0.345570 | +0.014682 |
| 2 | Blog | 0.218209 | +0.014955 |
| 3 | About | 0.191300 | +0.054165, up 1 |
| 4 | Support | 0.137172 | +0.007406, up 1 |
| 5 | Docs | 0.063317 | −0.092256, down 2 |
| 6 | Store | 0.044433 | +0.001049 |

The differing iteration counts are part of the lesson: removing a strong link
makes the vector take longer to settle (75) than adding a link (28).

## 4. Data files

`src/data/experiments/<id>.json`:

```json
{
  "id": "modification-1",
  "name": "Add Home → Support",
  "description": "Home starts linking to Support. …",
  "changes": {
    "add": [{ "source": "home", "target": "support" }],
    "remove": []
  },
  "graph": { "nodes": [], "edges": [] }
}
```

Rules:

- **No scores, rankings, iteration counts or histories in the file.** Results are
  computed at runtime and are never committed.
- The `graph` block is complete, not a diff, so the file is readable on its own.
- `changes` must agree with the diff between this graph and the baseline.
- The three files are imported as JSON modules and validated by
  `createExperimentSet`.

## 5. Run protocol

Every experiment is run with:

1. The same resolved options object (`resolvePagerankOptions` once, reused).
2. The same `danglingPolicy` (`uniform`).
3. The same deterministic procedure (there is no randomness in the engine).
4. The same canonical node order, taken from the baseline graph.

Recorded with each result: the options actually used, `iterationCount`,
`converged`, `convergedBy`, `distances` and `resultsStale`. A comparison of runs
with different options is refused with `ERR_OPTIONS_MISMATCH`.

## 6. Comparison output

The comparison panel and `compareExperiments` expose, per experiment (the baseline
row is included with zero deltas):

| Field | Meaning |
| --- | --- |
| `scores` | Final PageRank vector per page |
| `ranking` | Pages ordered by score |
| `scoreDeltas` | `score - baselineScore` per page |
| `rankChanges` | `previousRank`, `currentRank`, `rankDelta`, `scoreDelta` per page |
| `iterationCount` | Iterations needed by this network |
| `converged` / `convergedBy` | Whether and why it stopped |
| `resultsStale` | Whether the graph or PageRank options changed after the run |

Integrity rules, covered by tests:

- Score deltas sum to 0 within `1e-9` (probability is conserved).
- The baseline row is all zeros.
- A page that moved up has `rankDelta > 0` and a smaller rank number.
- Iteration counts may differ; that difference is itself educational.

## 7. Acceptance evidence

- [x] Three experiment files exist and pass `validateExperimentSet`.
- [x] Every experiment yields a probability vector summing to 1 ± `1e-12`.
- [x] Each modification produces a ranking change, explained in its description.
- [x] `compareExperiments` satisfies the integrity rules, proven in
      `tests/unit/experiments/experiment.test.js`.
- [x] No result is hard-coded in a data file, a test fixture or the UI.
- [x] The interface shows the changed edge and the affected pages.

## 8. Non-goals

- More than two modifications.
- Comparing runs with different damping factors or stopping criteria.
- Storing historical runs or user sessions; there is no backend.
- Statistical claims about real websites: the networks are teaching examples.
