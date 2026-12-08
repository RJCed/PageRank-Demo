# Documentation

This folder explains the architecture, the mathematics and the plan. Read in this
order:

| # | Document | Read it when |
| --- | --- | --- |
| 1 | [architecture.md](architecture.md) | You need the layer map, module responsibilities or the Mermaid diagrams. |
| 2 | [mathematical-conventions.md](mathematical-conventions.md) | You are about to write any matrix, vector or PageRank code. Normative. |
| 3 | [mathematical-foundations.md](mathematical-foundations.md) | You want the beginner-friendly explanation with worked numbers. |
| 4 | [data-models.md](data-models.md) | You need the exact shape of a graph, result, experiment or comparison. |
| 5 | [module-interfaces.md](module-interfaces.md) | You are implementing or replacing a module. |
| 6 | [implementation-roadmap.md](implementation-roadmap.md) | You are picking the next piece of work. |
| 7 | [testing-strategy.md](testing-strategy.md) | You are writing a test or choosing a tolerance. |
| 8 | [visualization-design.md](visualization-design.md) | You are building the interface or an animation. |
| 9 | [experiment-specification.md](experiment-specification.md) | You are building the baseline/modified networks or the comparison view. |
| 10 | [decisions/](decisions/README.md) | You need the reasoning behind a choice, or the open decision. |

## Status of this documentation

Every statement here describes the repository **as it exists now**: interfaces,
not implementations. Where a document describes future behaviour it says so and
names the roadmap phase.

If a document and the code disagree, the code wins — then fix the document in the
same change. The `docs/` tree is not generated.

## Generated artifacts: Graphify

`graphify-out/` holds a code knowledge graph (JSON, HTML, report). It is
generated, git-ignored and **never duplicated into `docs/`**.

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
switch, so it demands an LLM key for the 27 Markdown files. Use `graphify .
--code-only` as shown; that is what the workbench autobuild script does when no
key is present.

The graph is built from the JavaScript modules, so it reflects the real import
graph: 160 nodes and 308 edges were extracted from the boilerplate. Documentation
nodes would need semantic extraction with an LLM key; that is a deliberate future
option (set `GEMINI_API_KEY`, then run `graphify .` and `graphify label .`), not a
requirement. Community names are heuristic placeholders until that runs, because
the `claude` CLI on this machine reports an unrecognised model.

The graph complements source reading; verify exact implementation details in the
files.

Graphify is a navigation aid, not a source of truth: verify details in the files.
