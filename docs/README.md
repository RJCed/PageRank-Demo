# Documentation

This folder explains the architecture, the mathematics, the implementation and
the deployment. `README.md` at the repository root is the short version; this is
the detail.

## What the finished application does

- Renders an editable directed network of six to eight webpages as circles and
  arrows.
- Shows the adjacency matrix and both the raw and resolved column-stochastic
  transition matrix.
- Records the probability vector after every real iteration, with the arithmetic
  available in the interface.
- Runs damped PageRank with an editable damping factor (`0.85` by default), a
  tolerance stopping rule and a fixed iteration limit.
- Compares a baseline network with two hyperlink modifications, including score
  and rank changes.
- Handles dangling pages with uniform redistribution, recorded as an accepted
  ADR.

By the end of a session a visitor should be able to:

1. Read a directed graph as an adjacency matrix and explain what each entry means.
2. Explain why the transition matrix must be column-stochastic and check a column
   sum by hand.
3. Interpret a probability vector and the invariant that its entries sum to 1.
4. Trace one iteration of `r = d·M·r + (1 − d)·v` with real numbers.
5. Explain what the damping factor does and why 0.85 is the usual choice.
6. Explain what breaks when a page has no outgoing links, and how uniform
   redistribution repairs it.
7. Describe what changes in the ranking when a hyperlink is added or removed, and
   how many iterations are needed before the scores settle.

## Reading order

| # | Document | Read it when |
| --- | --- | --- |
| 1 | [architecture.md](architecture.md) | You need the layer map, module responsibilities or data flow. |
| 2 | [mathematical-conventions.md](mathematical-conventions.md) | You are about to write any matrix, vector or PageRank code. Normative. |
| 3 | [mathematical-foundations.md](mathematical-foundations.md) | You want the beginner-friendly explanation with worked numbers. |
| 4 | [data-models.md](data-models.md) | You need the exact shape of a graph, result, experiment or comparison. |
| 5 | [module-interfaces.md](module-interfaces.md) | You are implementing, replacing or calling a module. |
| 6 | [implementation-roadmap.md](implementation-roadmap.md) | You are checking what was built and how it was verified. |
| 7 | [testing-strategy.md](testing-strategy.md) | You are writing a test or checking coverage. |
| 8 | [visualization-design.md](visualization-design.md) | You are changing the interface, graph rendering or motion. |
| 9 | [experiment-specification.md](experiment-specification.md) | You are changing the shipped networks or the comparison view. |
| 10 | [deployment.md](deployment.md) | You are publishing to GitHub Pages or a deploy failed. |
| 11 | [decisions/](decisions/README.md) | You need the reasoning behind an architectural choice. |

## Status of this documentation

Every statement here describes the repository as it exists now: the application,
the engine, the tests and the deployment pipeline are implemented. There are no
placeholder modules and no undecided design questions that block the app.

If a document and the code disagree, the code wins — then fix the document in the
same change. The `docs/` tree is not generated.

Progress and acceptance evidence live in
[implementation-roadmap.md](implementation-roadmap.md).

## Generated artifacts: Graphify

`graphify-out/` holds a code knowledge graph (JSON, HTML, report). It is
generated, git-ignored and never duplicated into `docs/`.

```bash
# First build — code-only, no LLM key needed
graphify . --code-only

# After changing code
graphify update .

# Inspect the structure
graphify query "how does the app controller reach the pagerank engine"
graphify importers src/math/pagerank/pagerank-engine.js
graphify outline src/math/pagerank/iteration.js
agent-workbench graph status .
```

Note: `agent-workbench graph init .` runs `graphify .` without a code-only
switch, so it demands an LLM key for the Markdown files. Use `graphify .
--code-only` as shown; that is what the workbench autobuild script does when no
key is present.

The graph is built from the JavaScript modules, so it reflects the real import
graph. Node and edge counts drift as code changes; regenerate rather than quoting
a number. Documentation nodes would need semantic extraction with an LLM key;
that is a deliberate option (set `GEMINI_API_KEY`, then run `graphify .` and
`graphify label .`), not a requirement. Community names are heuristic
placeholders until that runs.

Graphify is a navigation aid, not a source of truth: verify details in the files.
