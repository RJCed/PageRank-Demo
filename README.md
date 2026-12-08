# PageRank Studio

An interactive, browser-only PageRank laboratory. Draw a small web of pages,
add directed hyperlinks, and watch the real PageRank iteration reshape the
ranking. The graph editor is the main surface; the matrices, vectors and
iteration history sit below it in collapsed sections for readers who want the
linear algebra.

The application is built with vanilla ES modules, Vite, D3 and Vitest. There is
no backend, database or frontend framework.

## Quick start

Node 22.12.x, 24.x or 26+ (declared in `engines`); npm.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 111 unit tests
npm run build      # static output in dist/
npm run preview    # serve the built output locally
npm run test:watch # tests in watch mode
```

Open `http://localhost:5173`, not the source `index.html` through a generic
static server. The source imports CSS and the bare `d3` package, which only Vite
resolves; a static server such as Live Server returns the CSS as a module and the
page stays blank. To serve a static build instead, run `npm run build` and serve
`dist/` (or `npm run preview`).

If the checkout lives on a filesystem without symlink support (for example
exFAT), `npm install` fails while creating `node_modules/.bin`; install from a
copy on a symlink-capable filesystem. The application itself has no such
requirement.

## What you can do

- Start from a six-page example network with ten directed links, then add up to
  eight pages, rename them, drag them, and delete them.
- Create links by selecting a page and dragging one of its four cardinal `+`
  handles onto another page. The inspector's `Create link from this page`
  button starts the same mode with the source already chosen; click a
  destination to finish. The toolbar (`Create link`, then pick source and
  target) and the keyboard (`Enter` on a focused page) remain available.
  Duplicate and self-links are rejected with a message.
- Click a page to select it, highlight its incoming and outgoing links, and open
  a compact inspector with incoming/outgoing counts and rename/delete actions.
  A click without movement selects; dragging the page body only moves it.
- Run the whole algorithm, step exactly one matrix-vector multiplication, or
  play the recorded iterations back. Pause keeps the current iteration. Choose a
  tolerance or fixed iteration limit and edit the damping factor (`0.85` by
  default); changing either setting marks earlier scores as out of date.
- Compare the baseline with two link modifications. All three use the same page
  set and the same mathematical settings, and only the highlighted link differs.
- Inspect the adjacency matrix, raw and resolved transition matrices, the
  probability vector, the damped formula typeset with native MathML, every
  recorded iteration and the convergence report.
- Switch between the light theme (default) and dark theme, and use the
  application with a keyboard or a reduced-motion preference.

A graph edit or algorithm-setting change after a run marks earlier scores as stale and requires a fresh run.
The simulation never displays invented scores.

## The example network

The baseline is a small site:

| Page | Role |
| --- | --- |
| Home | Hub that collects links from four pages |
| Blog | Receives links from Home and Docs |
| Docs | Receives links from Home and Store |
| About | Receives a link from Home only |
| Store | Has no incoming links |
| Support | Dangling: it has no outgoing links |

Baseline links: `home→blog`, `home→docs`, `home→about`, `blog→home`,
`blog→support`, `docs→home`, `docs→blog`, `about→home`, `store→home`,
`store→docs`.

The two modifications reuse the same pages, order and options:

1. **Mod 1 — add Home → Support.** Support stops being a dangling page, and the
   teleportation mass it previously received indirectly is partly replaced by
   real link equity.
2. **Mod 2 — remove Home → Docs.** Docs loses its strongest incoming link, so
   its score and rank fall while Blog and About gain.

With the default damping factor `d = 0.85` and tolerance `1e-9`, the verified
runs are:

| Experiment | Iterations | Top three |
| --- | --- | --- |
| Baseline | 47 | Home 0.3309, Blog 0.2033, Docs 0.1556 |
| Mod 1 | 28 | Home 0.3125, Support 0.1952, Blog 0.1792 |
| Mod 2 | 75 | Home 0.3456, Blog 0.2182, About 0.1913 |

The comparison panel computes these numbers at run time; nothing is hardcoded.
Exact values and the educational rationale are in
[`docs/experiment-specification.md`](docs/experiment-specification.md).

## The mathematics

Pages are columns and rows of a column-stochastic matrix. `M[i][j]` is the
probability of moving from page `j` to page `i`; every column sums to 1. A page
with no outgoing links would leave its column empty, so the accepted policy
(ADR 0002) replaces that column with a uniform distribution over all pages.

The damped iteration is:

```
r(k+1) = d · M · r(k) + (1 − d) · v
```

- `r(0)` is the uniform probability vector.
- `d = 0.85` by default.
- `v` is the uniform teleportation vector.
- Convergence is measured with the L1 distance between successive vectors,
  against a tolerance of `1e-9`; a 100-iteration cap is also available.

All operations use native JavaScript arrays. The engine is independent of the
DOM, D3 and the UI. See
[`docs/mathematical-conventions.md`](docs/mathematical-conventions.md) for the
normative rules and
[`docs/mathematical-foundations.md`](docs/mathematical-foundations.md) for the
beginner explanation.

## Architecture

```text
index.html
  └── src/app/main.js
        └── src/app/app-controller.js
              ├── src/ui/panels/*            DOM rendering, intents
              ├── src/visualization/*        D3 graph, charts, animation
              ├── src/services/*             graph, experiment, PageRank use cases
              ├── src/domain/*               graph and experiment models
              └── src/math/*                 matrices, vectors, engine
```

Dependency rules, enforced by `tests/unit/architecture.test.js`:

- `src/math` imports no UI, visualization, service or app module.
- `src/domain` imports no math, service, UI, visualization or app module.
- `src/visualization` imports no math or service module.
- `src/ui` imports no math or service module.
- `src/config` is a leaf of constants that any layer may import.

The graph data is the single source of truth. The renderer derives nodes and
links from it, and every edit replaces the graph immutably. The simulation
stores only real vectors returned by the engine.

## Documentation

| Document | Purpose |
| --- | --- |
| [`docs/README.md`](docs/README.md) | Index, goals, reading order, Graphify notes. |
| [`docs/architecture.md`](docs/architecture.md) | Layers, modules, data flow and dependency rules. |
| [`docs/mathematical-conventions.md`](docs/mathematical-conventions.md) | Normative indexing, orientation, invariants and stopping rules. |
| [`docs/mathematical-foundations.md`](docs/mathematical-foundations.md) | Beginner explanation with worked numbers. |
| [`docs/data-models.md`](docs/data-models.md) | Data shapes crossing module boundaries. |
| [`docs/module-interfaces.md`](docs/module-interfaces.md) | Public API of every runtime module. |
| [`docs/implementation-roadmap.md`](docs/implementation-roadmap.md) | Phases, acceptance evidence and current status. |
| [`docs/testing-strategy.md`](docs/testing-strategy.md) | Test inventory, invariants, tolerances, browser checks. |
| [`docs/visualization-design.md`](docs/visualization-design.md) | Layout, tokens, motion, responsive and accessibility rules. |
| [`docs/experiment-specification.md`](docs/experiment-specification.md) | Baseline, modifications, measured results. |
| [`docs/deployment.md`](docs/deployment.md) | GitHub Pages workflow, setup and troubleshooting. |
| [`docs/decisions/`](docs/decisions/README.md) | Architecture decision records. |
| [`AGENTS.md`](AGENTS.md) | Working rules for contributors and coding agents. |

## Tests and build

Verified on the current code:

```text
Test Files  7 passed (7)
Tests       111 passed (111)
```

The suite covers graph validation and editing, matrix construction and shape
checks, column-stochastic invariants, dangling-page handling, matrix-vector
multiplication, probability vectors, damped iteration, convergence, ranking,
experiment comparison, configuration, state and the layer boundaries.

`npm run build` produces `dist/index.html`, one CSS bundle (~54.6 kB, ~10.4 kB
gzipped) and one JS bundle (~225.0 kB, ~67.1 kB gzipped) from 82 modules.

Browser checks were run in Chrome at 1920×895 and at a 390×844 mobile viewport:
boot, run, step, play/pause/replay, graph edits including drag-to-connect handles,
stale results, experiment switching, matrix details, help, both themes and
horizontal-overflow checks. The console is clean apart from Vite's development
connection messages.

## Known limitations

- The interactive UI is verified manually in a browser; the automated suite is
  unit-level and does not use jsdom. There is no automated drag-and-drop test.
- There is no persistence: a reload restores the shipped baseline.
- There is no undo for score runs, only for graph edits.
- Playback is a replay of recorded vectors. After manual stepping it continues
  from the current step; Replay from a finished run starts at iteration 0.
- At most eight pages by design. The PageRank engine itself handles any size.
- Damping factor and stopping rule are exposed; the teleportation vector is
  always uniform and there is no personalisation or eigenvalue analysis.
