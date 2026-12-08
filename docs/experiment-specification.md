# Experiment specification

What the three required experiments are for, what they must contain, and how they
may be compared. Implementation is roadmap phase 7; this document is the
requirement, not a description of existing data.

## 1. Purpose

The educational claim to demonstrate:

> changing one hyperlink changes the ranking, and the new ranking appears after a
> finite, observable number of iterations.

To show that credibly, everything except the hyperlink modification must be held
constant.

## 2. Required set

| Id | Name | Role | Network |
| --- | --- | --- | --- |
| `baseline` | Baseline network | Reference | 6-8 pages, chosen to be interesting but not degenerate |
| `modification-1` | First hyperlink modification | Isolates the effect of one added or removed link | Copy of the baseline graph plus one change |
| `modification-2` | Second hyperlink modification | A different, independently visible effect | Copy of the baseline graph plus one different change |

Rules:

- All three use the **same pages, the same ids and the same node order**. Only edges
  differ.
- Each modification is derived from the baseline, not from the other modification,
  so the two effects can be compared independently.
- Apart from the changed edge, the edge set is identical to the baseline.
- Exactly one hyperlink is added or removed per modification (one variable at a
  time). If a second change is needed to make the effect visible, document why.

## 3. What counts as "the modification"

Allowed:

- Add `{ source, target }` where the edge does not already exist.
- Remove `{ source, target }` where the edge exists.

Not allowed: adding nodes, renaming ids, reordering nodes, removing nodes, changing
the dangling-page policy between runs, changing the damping factor or the stopping
criterion between runs.

The modification is expressed as data, applied through
`graph-service.applyNetworkModification`, and stored as:

- a human-readable `description`, for example
  `"Adds page-b → page-f so that B stops pointing only at C."`;
- optionally a machine-readable `changes: { add: [...], remove: [...] }` block in the
  experiment file, so the UI can highlight the changed edge.

## 4. Data files

`src/data/experiments/<id>.json`, one file per experiment:

```json
{
  "id": "modification-1",
  "name": "First hyperlink modification",
  "description": "Adds a link from B to F.",
  "changes": { "add": [{ "source": "page-b", "target": "page-f" }], "remove": [] },
  "graph": {
    "nodes": [
      { "id": "page-b", "label": "Page B" },
      { "id": "page-f", "label": "Page F" }
    ],
    "edges": [{ "source": "page-b", "target": "page-f" }]
  }
}
```

This is an abridged two-page example, not the shipped baseline; the real file
contains all 6-8 pages and the unchanged edges too.

Constraints:

- **No scores, no rankings, no iteration counts, no histories.** Results are computed
  at runtime and are never committed.
- The `graph` block is complete, not a diff, so the file is readable on its own.
- The `changes` block must agree with the diff between this graph and the baseline;
  a test must verify that agreement in phase 7.

## 5. Run protocol

Every experiment is run with:

1. The same resolved options object (`resolvePagerankOptions` once, reused).
2. The same `danglingPolicy`.
3. The same seed-free deterministic procedure (there is no randomness in the engine).
4. The same canonical node order, taken from the baseline graph.

Recorded with each result: the options actually used, `iterationCount`, `converged`,
`convergedBy`. A comparison of runs with different options is invalid and must be
refused, not silently rendered.

## 6. Comparison output

For the interface, per experiment (baseline row included with zero deltas):

| Field | Meaning |
| --- | --- |
| `scores` | Final PageRank vector per page |
| `ranking` | Pages ordered by score |
| `scoreDeltas` | `score - baselineScore` per page |
| `rankChanges` | `previousRank`, `currentRank`, `rankDelta`, `scoreDelta` per page |
| `iterationCount` | Iterations needed by this network |
| `converged` / `convergedBy` | Whether and why it stopped |

Integrity rules:

- Score deltas sum to 0 within `1e-9` (probability is conserved).
- The baseline row is all zeros.
- A page that moved up has `rankDelta > 0` and a smaller rank number.
- Iteration counts are reported per experiment; they may differ, and that difference
  is itself educational.

## 7. Acceptance criteria for phase 7

- [ ] Three experiment files exist, each valid per `validateExperimentSet`.
- [ ] Every experiment runs and yields a probability vector summing to 1 ± `1e-12`.
- [ ] At least one ranking change occurs in each modification, and it is explained in
      the `description`.
- [ ] `compareExperiments` output satisfies the integrity rules above, proven by
      tests.
- [ ] No result is hard-coded in a data file, a test fixture or the UI.
- [ ] The interface shows the changed edge and the affected pages.

If a modification turns out to produce no visible change, the network, not the
rule, is wrong: choose a different edge and document why.

## 8. Decisions still open

These must be settled before phase 7 is finished:

1. **The exact edges** of the baseline and of both modifications. They are chosen
   once the engine exists, so their effect can be measured instead of guessed.
2. **Whether the baseline contains a dangling page.** This is not a free choice: it
   depends on the dangling-page policy decision
   (`decisions/0002-dangling-page-policy.md`). Including a dangling page makes the
   handling visible; excluding it keeps the first comparison simpler. Record the
   outcome.
3. **Page labels and ids** (for example `page-a`…`page-f`, or topic names such as
   `home`, `blog`, `docs`). Topic names read better in a presentation; ids must stay
   stable and URL-safe.
4. **Exact wording** of each `description`.

None of these may be resolved by inventing data in this boilerplate.

## 9. Non-goals

- More than two modifications.
- Comparing runs with different damping factors or stopping criteria.
- Storing historical runs or user sessions; there is no backend.
- Statistical claims about real websites: the networks are teaching examples.
