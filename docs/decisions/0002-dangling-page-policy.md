# 0002 — Dangling-page policy

- Status: **Proposed — decision required before roadmap phase 4**
- Date: 2026-12-08
- Deciders: project author

## Context

A dangling page has no outgoing hyperlinks. In the transition matrix, its column has
no distribution to describe:

```
M[i][j] = 1 / outdegree(j)   if j links to i
```

With `outdegree(j) = 0` the expression is undefined. Writing zeros makes the column
sum to 0, which breaks the defining invariant of a column-stochastic matrix: the
probability vector stops summing to 1 and drains on every iteration. Every published
score then depends on an undocumented guess.

The choice is therefore mathematical, not cosmetic: the two repairs below give
**different rankings** for the same network. A third textbook repair -- replacing
the column with the teleportation vector `v` -- is not offered as a separate
option, because this project's `v` is uniform (`1/n`), which makes it numerically
identical to option A. It would only differ with a non-uniform `v`, which is out
of scope. The decision must be made once, recorded, and shown in the interface.

## Options

### A. Uniform redistribution (`uniform`)

A dangling page behaves as if it linked to every page equally: `M[i][j] = 1/n`.

- Keeps the matrix column-stochastic and the iteration conservative.
- Simple to explain: "a dead end is treated as a page that links everywhere".
- Slightly flattens the score distribution and can hide the effect of the dead end
  from a student looking only at the final numbers.

### B. Self-link (`self-link`)

The dead-end page keeps the surfer: `M[j][j] = 1`, other entries `0`.

- Keeps the matrix column-stochastic.
- Makes the dangling page a probability trap; with a high damping factor its score
  grows in a way that can look like a bug.
- Easy to demonstrate the sink behaviour interactively.

### Rejected as a separate option: teleport (`teleport`)

Replacing the dangling column with the teleportation vector `v` is the classical
Google-matrix treatment. In this project `v` is uniform, so the column becomes
`1/n` -- exactly option A. Listing it separately would show the student two menu
entries that produce identical rankings, and a phase-4 test could not tell them
apart. A genuinely distinct teleport policy would require a non-uniform `v` and a
new ADR.

## Decision drivers

1. The scores must remain a valid probability distribution (non-negotiable).
2. The choice must be explainable in one sentence during a presentation.
3. The implementation must stay small and testable.
4. The interface must be able to display the affected column and name the policy.
5. The policy must be swappable per run, because comparing policies is itself
   educational.

## Decision

**Not decided yet.** No policy is selected in this repository:

- `PAGERANK_DEFAULTS.danglingPolicy` is `null`;
- `assertDanglingPolicyDecided` throws `ERR_DANGLING_POLICY_UNDECIDED`;
- `buildTransitionMatrix(graph, nodeIds)` returns the raw matrix and leaves
  dangling columns all zeros, so it does not choose anything;
- `applyDanglingPolicy` is the single owner of the repair and is unimplemented.

Nothing in the code, the tests or the data may assume a policy until this section is
filled in.

## How to accept this decision

1. Choose one id from `DANGLING_POLICY_OPTIONS` (`uniform` or `self-link`).
2. Record it here: change the status to Accepted, set the chosen option, add one
   sentence of justification.
3. Set it explicitly in the resolved run options used by the experiment service,
   and let `withResults` record that option set on every experiment. There is no
   per-experiment `danglingPolicy` field, and the policy must not differ between
   runs in one comparison. Do not change `PAGERANK_DEFAULTS` silently.
4. Implement the matching branch in `src/math/pagerank/dangling-pages.js`, keep the
   guard, and add the phase-4 tests.
5. Update `docs/mathematical-conventions.md` §9 and the status table in `README.md`.

## Consequences of accepting

Whichever option is chosen:

- The transition-matrix invariant is restored and can be asserted in tests.
- Experiment results become reproducible and citable.
- The interface must name the policy next to any dangling column.
- If the policy changes later, every recorded score changes with it; treat that as a
  new ADR that supersedes this one.

## References

- `src/config/pagerank-config.js` — `DANGLING_POLICY_OPTIONS`
- `src/math/pagerank/dangling-pages.js` — guard and interfaces
- `docs/mathematical-conventions.md` §9 — the invariant and the options
- `docs/mathematical-foundations.md` §7 — the worked explanation
- `docs/implementation-roadmap.md` phase 4 — when this must land
