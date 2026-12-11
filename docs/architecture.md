# Architecture

## 1. Shape of the application

The application is a single static page. `index.html` provides one mount element;
`src/app/main.js` creates the state store and the controller; the controller
builds the workspace and hands each panel the state it renders.

The design goal is narrow: **the mathematics must be readable, testable and
replaceable without touching presentation code**, and the interface must be able
to run one iteration at a time instead of only showing a black-box result.

## 2. Layers

```text
index.html
  └── src/app/main.js
        └── src/app/app-controller.js
              ├── src/ui/panels/*          DOM rendering, intents
              ├── src/visualization/*      D3 graph, charts, playback
              ├── src/services/*           use cases
              ├── src/domain/*             graph and experiment models
              └── src/math/*               matrices, vectors, engine
```

Read the arrows as "imports". There are no arrows from the engine back to
presentation, services or the controller.

| Layer | Examples | Responsibility |
| --- | --- | --- |
| Application | `app/main.js`, `app/app-controller.js`, `app/app-state.js` | Compose the page, own mutable application state, translate intents into service calls. |
| Presentation | `ui/panels/*`, `ui/components/*`, `visualization/**` | Render state and emit intents. No mathematics, no service calls. |
| Services | `services/graph-service.js`, `services/pagerank-service.js`, `services/experiment-service.js` | Use cases: validate edits, prepare matrix views, run one or all experiments. |
| Domain | `domain/graph/*`, `domain/experiments/*` | Structural models, validation and immutable result attachment. |
| Engine | `math/matrices/*`, `math/vectors/*`, `math/operations/*`, `math/pagerank/*` | Pure matrix and vector operations, the damped iteration and ranking. |
| Configuration | `src/config/*` | Constants only: limits, damping factor, convergence modes. |
| Data | `src/data/experiments/*.json` | Shipped networks. No scores. |

## 3. Dependency rules

| Layer | May import | Must not import |
| --- | --- | --- |
| `src/config` | nothing | every other project layer |
| `src/domain` | `config` | `math`, `services`, `ui`, `visualization`, `app` |
| `src/math` | `config` (constants only), `domain` (graph shape) | `ui`, `visualization`, `services`, `app` |
| `src/services` | `domain`, `math`, `config` | `ui`, `visualization`, `app` |
| `src/visualization` | `domain` (read-only), `d3` | `math`, `services`, `app` |
| `src/ui` | `visualization`, `domain` (types), `app` (JSDoc types only), `config` | `math`, `services` |
| `src/app` | everything below | — |

Why these particular rules:

- **Math never imports the DOM.** The engine is testable in Node, could move to a
  Web Worker, and cannot accidentally read UI state.
- **Visualization never imports math.** A renderer that could call the engine
  would become a second, invisible place where results are computed. It receives
  arrays that were already computed.
- **UI never imports math or services.** Panels receive state and emit intent; the
  controller is the only module that calls a service.
- **Domain never imports math.** The experiment model describes data; it does not
  know how scores are produced.

The rules are enforced by `tests/unit/architecture.test.js`, which scans static
imports, re-exports and dynamic `import()` of every module after stripping
comments. It also checks that `src/config` imports no project layer. A violation
fails `npm test`, not a code review.

`src/utils` now contains documentation only; the boilerplate
`not-implemented.js` helper was removed when the implementation landed.

## 4. Responsibilities

### Application

| Module | Responsibility |
| --- | --- |
| `app/main.js` | Composition: read the mount element, create state and controller, start. Renders a readable fatal error if startup fails. |
| `app/app-controller.js` | Build the page frame and panels, subscribe to state, push state into panels, forward user actions to services. The only module that knows which panels exist. |
| `app/app-state.js` | One observable state object (graph, experiments, active experiment, iteration index, current vector, scores, matrix view, comparison, error). Deep-cloned, deeply frozen snapshots. No mathematics, no DOM. |

### Configuration

| Module | Responsibility |
| --- | --- |
| `config/app-config.js` | Name, tagline, status, mount id, eight-page limit, playback interval and documentation paths. |
| `config/pagerank-config.js` | Damping factor, iteration cap, tolerance, convergence modes, dangling-policy options, option merging and validation. Single source of truth for mathematical constants. |

### Domain

| Module | Responsibility |
| --- | --- |
| `domain/graph/graph-model.js` | Typedefs for node, edge and graph; canonical node order; incoming/outgoing accessors; immutable graph copy. |
| `domain/graph/graph-validation.js` | Collect every structural problem (unique ids, known endpoints, no duplicate edges) and validate the 6–8 page project scope on creation. Live editing may go down to one page. |
| `domain/experiments/experiment-model.js` | Typedefs for an experiment and its result fields; creation with results unset; attaching results without mutation; stale detection. |
| `domain/experiments/experiment-validation.js` | Validate one experiment and the required three-experiment set (one baseline, two modifications, identical node order, identical recorded options). |

### Mathematical engine

| Module | Responsibility | Depends on |
| --- | --- | --- |
| `math/matrices/node-order.js` | Canonical page order and zero-matrix helper. | graph model |
| `math/matrices/matrix-shape.js` | Numeric matrix/vector shape assertions. | — |
| `math/matrices/adjacency-matrix.js` | 0/1 matrix in the documented target-row/source-column orientation. | graph model |
| `math/matrices/transition-matrix.js` | Raw matrix (`1/outdegree`, zero dangling columns) and the column-sum invariant. It does not read the policy. | adjacency, node order |
| `math/vectors/probability-vector.js` | Uniform and teleportation vectors, normalisation, probability invariant. | — |
| `math/operations/matrix-vector-multiplication.js` | The only matrix-vector multiplication in the project. | shape checks |
| `math/pagerank/dangling-pages.js` | Find pages without outgoing links and repair raw columns with the accepted uniform policy (self-link is also supported for tests). | graph model |
| `math/pagerank/iteration.js` | One damped step `r = d·M·r + (1−d)·v`. | multiplication |
| `math/pagerank/convergence.js` | L1 distance, tolerance test, iteration-limit test. | — |
| `math/pagerank/ranking.js` | Order pages by score; deterministic tie-breaking. | — |
| `math/pagerank/run-context.js` | Shared preparation: node order, adjacency, raw and resolved matrices, teleportation vector. | the above |
| `math/pagerank/pagerank-engine.js` | Compose the modules into `PageRankResult` with history and distances; no formula of its own. | all of the above |

### Services

| Module | Responsibility |
| --- | --- |
| `services/graph-service.js` | Build a validated graph from plain data; add/remove/rename pages and edges immutably; enforce the eight-page limit; apply a modification set. |
| `services/pagerank-service.js` | `computeScores`, `createIterationRun`, `buildMatrixView` and `rankScores`. The iteration driver exposes real vectors one step at a time. |
| `services/experiment-service.js` | Create the three-experiment set, run all experiments with identical options, compare each against the baseline. |

### Presentation

| Module | Responsibility |
| --- | --- |
| `ui/components/icons.js` | Inline SVG icon factory. |
| `ui/components/controls.js` | Button, icon-button and select helpers with accessible labels. |
| `ui/components/panel-shell.js` | Labelled panel frame with a status live region and optional disclosure. |
| `ui/components/disclosure.js` | Accessible expand/collapse section used by the technical details. |
| `ui/components/mathml.js` | Native MathML formula factory for the PageRank recurrence and inline symbols. |
| `ui/components/help-dialog.js` | Native dialog explaining the interface and the math. |
| `ui/components/toast.js` | Short, polite status messages for rejected edits and completed runs. |
| `ui/panels/graph-panel.js` | Graph workspace: toolbar, experiment switcher, renderer host, legend, status and node inspector. |
| `ui/panels/simulation-panel.js` | Run/Step/Play/Pause/Replay/Reset, stopping rule, editable damping factor, iteration count and L1 status. |
| `ui/panels/results-panel.js` | Ranked rows and score bars, synchronised with graph selection. |
| `ui/panels/comparison-panel.js` | Baseline versus the two modifications, score/rank deltas and iteration counts. |
| `ui/panels/matrix-panel.js` | Adjacency, raw/resolved transition matrices, probability vector, formula, history and convergence. |
| `ui/panels/explanation-panel.js` | Nine-step beginner explanation with the current network's own numbers. |
| `visualization/graph/graph-renderer.js` | D3 force-directed drawing, score-scaled nodes, arrow markers, selection, stale states and four cardinal drag-to-connect handles. |
| `visualization/graph/graph-interactions.js` | Pointer, drag, keyboard and link-mode gestures that emit intent callbacks. |
| `visualization/matrices/matrix-renderer.js` | Accessible matrix table. |
| `visualization/charts/ranking-chart.js` | Ordered score bars with selected-row support. |
| `visualization/charts/convergence-chart.js` | Plot of the real iteration history. |
| `visualization/animation/animation-controller.js` | Playback of already-computed frames; pause keeps the index. |

### Styles

`styles/variables.css` (tokens, light and dark) → `styles/layout.css` (shell and
workspace) → `styles/components.css` (panels, toolbar, inspector) →
`styles/animations.css` (motion and reduced-motion) → `styles/main.css` (imports
in that order).

## 5. End-to-end flow

### A full run

```text
User clicks Run PageRank
  → graph-panel emits run intent
  → controller calls experiment-service.runExperimentSet(experiments, options)
      → pagerank-service.computeScores(graph, options) for each experiment
          → run-context builds adjacency + raw/resolved transition matrix
          → engine iterates d·M·r + (1−d)·v until tolerance or cap
      → ranking built from each final vector
  → controller calls compareExperiments(runs)
  → state updated with active results, all experiment results and comparison
  → simulation, results, comparison and matrix panels re-render
  → graph node sizes update from the active final vector
```

### One step

```text
User clicks Step
  → controller creates an IterationRun once (current vector = uniform)
  → each Step calls run.next(), which performs exactly one engine iteration
  → the returned vector and L1 distance are stored in real history
  → reaching the stopping rule marks the run converged or at its limit
```

Playback replays the **recorded** vectors from the last computed history. It does
not invent intermediate scores. Pause stops at the current index; Replay starts
again at iteration 0.

### State channel

No panel calls the engine; no engine module calls the controller. State is the
only channel back to the interface. A graph edit replaces the graph immutably,
sets `resultsStale`, and keeps the previous scores visible with a stale marker
until the user runs again.

## 6. Why this structure and not something else

- **No framework.** The page has six panels and one graph. A framework would add
  a build-time dependency and hide the DOM the student is inspecting. See
  `decisions/0001-technology-stack.md`.
- **Services exist even though they are thin.** They give the controller one place
  to call and give the engine a stable boundary. Removing them would let UI code
  import math directly, which the architecture test forbids for good reason.
- **The engine is split into twelve modules.** A single `pagerank()` function
  would be shorter, but each concern (matrix construction, dangling handling,
  multiplication, damping, convergence) stays replaceable and explainable.
- **Experiment data lives in `src/data/`.** Keeping networks as data, not code,
  means a modification is a diff a human can read.
- **Pages are shared; edges are per experiment.** Adding a page must not silently
  desynchronise the three experiments, so page add/delete/rename applies to all
  three. Edge edits apply only to the active experiment.
