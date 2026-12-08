# PageRank Explorer

An interactive educational web application that explains PageRank through linear
algebra: directed graphs, a column-stochastic transition matrix, probability
vectors, repeated matrix-vector multiplication and a damping factor.

> **Status: boilerplate, deployment ready.** The architecture, module interfaces,
> documentation, structural tests and the GitHub Pages workflow exist. The PageRank
> engine does not: every calculation still throws `ERR_NOT_IMPLEMENTED`, and the
> page shows four placeholder panels. Nothing here computes a score yet.

## Quick start

Node 22.12.x, 24.x, or 26+ (declared in `engines`); npm.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # structural tests
npm run build      # static output in dist/
npm run preview    # serve the built output locally
npm run test:watch # tests in watch mode
```

If the checkout lives on a filesystem without symlink support (for example exFAT),
`npm install` fails while creating `node_modules/.bin`; install from a copy on a
symlink-capable filesystem. The application itself has no such requirement.

## Status

| Area | State |
| --- | --- |
| Architecture, module interfaces, documentation | Done |
| CSS tokens, layout, panel shell, state store | Done |
| Structural tests and layer enforcement | Done |
| GitHub Pages workflow | Done — enable Pages to publish |
| Graph model and validation (phase 1) | Not started |
| Matrices and vectors (phases 2-3) | Not started |
| Dangling-page handling (phase 4) | Blocked by decision D1 |
| Iteration, convergence, ranking (phases 5-6) | Not started |
| Experiments and comparison (phase 7) | Not started |
| Graph editor, matrix view, charts, animation (phases 8-10) | Not started |

Progress is tracked per phase, with acceptance criteria and open decisions, in
[`docs/implementation-roadmap.md`](docs/implementation-roadmap.md). This table is
the summary and is updated at the end of every phase.

## Next steps

1. Phase 1: graph model and validation, tests first. Nothing blocks it.
2. Phases 2-3: matrices, multiplication and probability vectors.
3. Decide the dangling-page policy before phase 4 —
   [ADR 0002](docs/decisions/0002-dangling-page-policy.md).
4. Phases 5-7: iteration, convergence, ranking and the three experiments.
5. Phases 8-10: graph editor, matrix view, charts and animation.

## Documentation

| Document | Purpose |
| --- | --- |
| [`docs/README.md`](docs/README.md) | Project goals, reading order, Graphify usage. |
| [`docs/architecture.md`](docs/architecture.md) | Layers, module responsibilities, dependency rules. |
| [`docs/mathematical-conventions.md`](docs/mathematical-conventions.md) | Normative conventions: indexing, orientation, invariants. |
| [`docs/mathematical-foundations.md`](docs/mathematical-foundations.md) | Beginner explanation with worked numbers. |
| [`docs/data-models.md`](docs/data-models.md) | Data shapes crossing module boundaries. |
| [`docs/module-interfaces.md`](docs/module-interfaces.md) | Public API and how to replace one module. |
| [`docs/implementation-roadmap.md`](docs/implementation-roadmap.md) | Phases, progress, acceptance criteria, open decisions. |
| [`docs/testing-strategy.md`](docs/testing-strategy.md) | Planned tests, invariants, tolerances. |
| [`docs/visualization-design.md`](docs/visualization-design.md) | Layout, design tokens, motion, accessibility. |
| [`docs/experiment-specification.md`](docs/experiment-specification.md) | Baseline and the two hyperlink modifications. |
| [`docs/deployment.md`](docs/deployment.md) | Pages workflow, one-time setup, troubleshooting. |
| [`docs/decisions/`](docs/decisions/README.md) | Architecture decision records, including the open decision. |
| [`AGENTS.md`](AGENTS.md) | Instructions for contributors and AI agents. |

## Technology

Vanilla ES modules, Vite 8, D3 7 (visualization only), Vitest 5, npm. No frontend
framework, TypeScript, backend, database or math library. Rationale:
[ADR 0001](docs/decisions/0001-technology-stack.md).

## Repository layout

```
index.html            Mount element and Vite entry
src/app/              Bootstrap, controller, state store
src/config/           App metadata and PageRank constants
src/data/             Example and experiment data (empty until phase 7)
src/domain/           Graph and experiment models, validation
src/math/             PageRank engine: matrices, vectors, iteration, ranking
src/services/         Boundary between the app and domain/math
src/ui/               Panels and the shared panel shell
src/visualization/    D3 renderers, charts, animation
src/styles/           Tokens, layout, components, motion
tests/                Unit, integration and fixture scaffolding
docs/                 Architecture, mathematics, roadmap, ADRs, deployment
.github/workflows/    Test, build and Pages deployment
```

Imports only point downwards: `app → ui/services → domain/math → utils`.
`src/config/` is a leaf of constants and may be imported by any layer. A test in
`tests/unit/architecture.test.js` enforces the boundaries.

## Deployment

`.github/workflows/deploy-pages.yml` runs `npm ci`, `npm test` and `npm run build`
on every push to `main`, every pull request and manual dispatch; the deploy job
publishes `dist/` only from `main`. The test/build job runs even before Pages is
enabled, so a fresh fork still gets CI.

Enable Settings → Pages → Source: **GitHub Actions**, then push. Full setup, the
URL pattern and troubleshooting:
[`docs/deployment.md`](docs/deployment.md).

## Keeping this README current

The status table and "Next steps" are updated at the end of every phase together
with the roadmap's Status column. The checklist is in
[`AGENTS.md`](AGENTS.md#documentation-upkeep).
