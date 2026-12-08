# PageRank Explorer

An interactive educational web application that explains PageRank through linear
algebra: directed graphs, column-stochastic transition matrices, probability
vectors, repeated matrix-vector multiplication and a damping factor.

> **Status: boilerplate.** This repository contains the architecture, module
> interfaces, configuration, documentation and test scaffolding — **not** a
> working PageRank implementation. Every mathematical function throws
> `ERR_NOT_IMPLEMENTED` on purpose, except the dangling-policy guard, which is a
> real guard containing no mathematics. The application boots and shows four panels
> whose content is an explicit "not implemented" notice. Nothing here computes a
> score, builds a matrix or ranks a page.

## Purpose

The finished application will let a student see *why* PageRank works instead of
only reading the formula:

- a directed network of six to eight webpages, drawn and editable;
- the adjacency matrix and the column-stochastic transition matrix, side by side;
- the probability vector after every iteration, with the arithmetic visible;
- damped PageRank with `d = 0.85` and a configurable stopping criterion;
- a baseline network compared with two hyperlink modifications, including how the
  ranking moves;
- honest handling of pages that have no outgoing links (a design decision that is
  still open — see `docs/decisions/0002-dangling-page-policy.md`).

## Educational objectives

By the end of a session a visitor should be able to:

1. Read a directed graph as an adjacency matrix and explain what each entry means.
2. Explain why the transition matrix must be column-stochastic and check a column
   sum by hand.
3. Interpret a probability vector and the invariant that its entries sum to 1.
4. Trace one iteration of `r = d·M·r + (1 − d)·v` with real numbers.
5. Explain what the damping factor does and why 0.85 is the usual choice.
6. Explain what breaks when a page has no outgoing links, and how that is handled.
7. Describe what changes in the ranking when a hyperlink is added or removed, and
   how many iterations are needed before the scores settle.

## Current development status

| Area | State |
| --- | --- |
| Repository, Vite, Vitest, CSS architecture | Done |
| Module interfaces and contracts (JSDoc) | Done |
| Documentation and architecture diagrams | Done |
| Graph model and validation | Interface only (roadmap phase 1) |
| Adjacency / transition matrices | Interface only (phase 2) |
| Probability vectors, multiplication | Interface only (phase 2-3) |
| Dangling-page handling | Guard implemented; **policy deliberately undecided** (phase 4) |
| Damped iteration, convergence, ranking | Interface only (phase 5-6) |
| Experiment comparison, baseline networks | Interface only (phase 7) |
| Graph editor, matrix view, charts, animation | Interface only (phase 8-10) |

## Technology stack

| Concern | Choice | Why |
| --- | --- | --- |
| Markup / styling | HTML5, CSS3 with custom properties | No build-time abstraction; readable in a presentation. |
| Language | JavaScript, ES modules | Native modules need no transpiler for this scope. |
| Dev server / build | Vite 8 | Fast local reload, static output, no framework. |
| Package manager | npm | Present on the machine, lockfile committed. |
| Graph visualization | D3.js 7 | Force layout and SVG control without a UI framework. |
| Mathematics | Plain JavaScript arrays | The algorithm stays inspectable and editable. |
| Tests | Vitest 5 | Shares Vite's module resolution, runs in Node. |

No frontend framework, no TypeScript, no backend, no database, no math library.
See `docs/decisions/0001-technology-stack.md`.

## Installation

```bash
npm install
```

If the checkout lives on a filesystem that cannot create symlinks (for example
exFAT), npm fails while creating `node_modules/.bin` with `EPERM`. Move the
project to a symlink-capable filesystem or install from a copy there; the
application itself has no such requirement.

## Development server

```bash
npm run dev
```

Serves the app on <http://localhost:5173>. The page shows the header and the four
placeholder panels. There is no data to display yet, by design.

## Tests

```bash
npm test          # single run
npm run test:watch
```

Two structural test files exist today: they prove the configuration works, that
every placeholder fails loudly, and that the documented layer boundaries hold.
They do not test mathematics, because there is none. Planned mathematical tests
are listed in `tests/unit/math/README.md` and `docs/testing-strategy.md`.

## Production build

```bash
npm run build     # static output in dist/
npm run preview   # serve the built output locally
```

The build uses `base: './'`, so `dist/` can be served from a domain root or any
sub-path.

## Documentation

| Document | Purpose |
| --- | --- |
| [`docs/README.md`](docs/README.md) | Index and reading order. |
| [`docs/architecture.md`](docs/architecture.md) | Layers, module responsibilities, Mermaid diagrams, dependency rules. |
| [`docs/mathematical-foundations.md`](docs/mathematical-foundations.md) | Beginner-friendly explanation of the mathematics with small examples. |
| [`docs/mathematical-conventions.md`](docs/mathematical-conventions.md) | Normative reference: indexing, orientation, invariants, damping, convergence. |
| [`docs/data-models.md`](docs/data-models.md) | Every data shape that crosses a module boundary. |
| [`docs/module-interfaces.md`](docs/module-interfaces.md) | Public API of every module and how to replace one safely. |
| [`docs/implementation-roadmap.md`](docs/implementation-roadmap.md) | Ten small phases with objectives, deliverables and completion criteria. |
| [`docs/testing-strategy.md`](docs/testing-strategy.md) | Planned tests, invariants, tolerances and test data policy. |
| [`docs/visualization-design.md`](docs/visualization-design.md) | Intended layout, dark-theme design tokens, motion and accessibility. |
| [`docs/experiment-specification.md`](docs/experiment-specification.md) | What the baseline and the two hyperlink modifications must demonstrate. |
| [`docs/decisions/`](docs/decisions/README.md) | Architecture decision records, including the open dangling-page decision. |
| [`AGENTS.md`](AGENTS.md) | Instructions for AI agents and new contributors. |

## Repository layout

```
index.html            Mount element and module entry
src/app/              Bootstrap, controller, state store
src/config/           App metadata, PageRank constants (single source of truth)
src/data/             Example and experiment data (empty by design)
src/domain/           Graph and experiment models plus validation
src/math/             PageRank engine: matrices, vectors, iteration, ranking
src/services/         Application entry points to domain and math
src/ui/               Panels and the shared panel shell
src/visualization/    D3 renderers, charts, animation (presentation only)
src/styles/           Tokens, layout, components, motion
tests/                Unit, integration and fixture scaffolding
docs/                 Architecture, mathematics, conventions, roadmap, ADRs
```

Dependencies only ever point downwards: `app → ui/services → domain/math →
utils`. `src/math` never imports UI or visualization code, and a test enforces it.

## What this repository does not contain

- No PageRank implementation, not even a private one.
- No transition matrix, no normalisation, no matrix multiplication.
- No dangling-page policy (the decision is recorded, not made).
- No baseline or modified network data, and no scores.
- No graph editor, matrix view, simulation controls, charts or animations.

That list is the roadmap, not a bug list.
