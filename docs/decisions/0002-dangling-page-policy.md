# 0002 — Dangling-page policy

- Status: **Accepted**
- Date: 2026-12-08
- Deciders: project author

## Context

A dangling page has no outgoing hyperlinks. In the transition matrix, its column
has no distribution to describe:

```
M[i][j] = 1 / outdegree(j)   if j links to i
```

With `outdegree(j) = 0` the expression is undefined. Writing zeros makes the
column sum to 0, which breaks the defining invariant of a column-stochastic
matrix: the probability vector stops summing to 1 and drains on every iteration.

The choice is mathematical, not cosmetic: the two repairs below give different
rankings for the same network. A third textbook repair -- replacing the column
with the teleportation vector `v` -- is not offered separately, because this
project's `v` is uniform (`1/n`), which makes it numerically identical to option
A. It would only differ with a non-uniform `v`, which is out of scope.

## Options considered

### A. Uniform redistribution (`uniform`)

A dangling page behaves as if it linked to every page equally: `M[i][j] = 1/n`.

- Keeps the matrix column-stochastic and the iteration conservative.
- Simple to explain: "a dead end is treated as a page that links everywhere".
- Slightly flattens the score distribution.

### B. Self-link (`self-link`)

The dead-end page keeps the surfer: `M[j][j] = 1`, other entries `0`.

- Keeps the matrix column-stochastic.
- Makes the dangling page a probability trap; with a high damping factor its
  score grows in a way that can look like a bug.
- Useful for demonstrating sink behaviour, but less representative of a real site.

### Rejected as a separate option: teleport (`teleport`)

Replacing the dangling column with the uniform teleportation vector is
numerically identical to option A in this project. Listing it separately would
show two menu entries that produce identical rankings, and a test could not tell
them apart.

## Decision

**Uniform redistribution (`uniform`).**

`PAGERANK_DEFAULTS.danglingPolicy` is `'uniform'`. Every experiment records that
policy in its resolved options, so results can never be compared across
mismatched policies. The mathematical engine still supports `self-link` for
tests and future work, but the application always passes `uniform` explicitly.

The repair is local to dangling columns: every non-dangling column is untouched,
and the raw matrix returned by `buildTransitionMatrix` keeps its zero columns so
the interface can show both versions.

## Rationale

1. It preserves the probability distribution, which is non-negotiable.
2. It is explainable in one sentence during a presentation.
3. It is the least surprising treatment for a beginner: a dead end does not
   become a score magnet or a trap.
4. It keeps the baseline meaningful: Support is a dangling page, and the first
   experiment adds a real link to it. The student can see the policy at work in
   the raw versus resolved matrix.

## Consequences

- `isColumnStochastic(resolvedMatrix)` is true for every shipped network.
- The score vector sums to 1 within tolerance after every iteration.
- The interface names the policy in the math details and in the footer.
- Changing the policy later changes every recorded score; that requires a new ADR
  that supersedes this one.
- Experiment 1 (`Home → Support`) removes the dangling column entirely. This is
  intentional: it teaches that adding one outgoing link changes the matrix and the
  ranking.

## Implementation references

- `src/config/pagerank-config.js` — `DEFAULT_DANGLING_POLICY = 'uniform'`
- `src/math/pagerank/dangling-pages.js` — `findDanglingNodes`,
  `applyDanglingPolicy`, `assertDanglingPolicyDecided`
- `src/math/pagerank/run-context.js` — applies the policy once per run
- `src/services/pagerank-service.js` — `buildMatrixView` exposes raw and resolved
  matrices plus `danglingIndices`
- `tests/unit/math/pagerank.test.js` — policy, column-invariance and non-mutation
  tests
- `docs/mathematical-conventions.md` §9 — normative description
- `docs/mathematical-foundations.md` §7 — beginner explanation
