# Architecture

## 1. Shape of the application

The application is a single static page. `index.html` provides one mount element;
`src/app/main.js` creates the state store and the controller; the controller builds
the panel grid and hands each panel the state it renders.

The design goal is narrow: **the mathematics must be readable, testable and
replaceable without touching presentation code**, and the interface must be able
to run one iteration at a time instead of only a black-box result.

## 2. Layers

```mermaid
flowchart TD
    subgraph Presentation
        UI["UI panels and components<br/>src/ui"]
        VIS["Visualization (D3)<br/>src/visualization"]
    end

    subgraph Application
        CTRL["Application controller<br/>src/app/app-controller.js"]
        STATE["State store<br/>src/app/app-state.js"]
    end

    subgraph Services
        GS["graph-service"]
        ES["experiment-service"]
        PS["pagerank-service"]
    end

    subgraph Domain
        GM["graph-model<br/>graph-validation"]
        EM["experiment-model<br/>experiment-validation"]
    end

    subgraph Engine["Mathematical engine"]
        ENG["pagerank-engine"]
        ADJ["adjacency-matrix"]
        TM["transition-matrix"]
        DANG["dangling-pages"]
        PV["probability-vector"]
        MV["matrix-vector-multiplication"]
        IT["iteration"]
        CV["convergence"]
        RK["ranking"]
    end

    CFG["config<br/>app-config, pagerank-config"]
    U["utils<br/>not-implemented"]

    UI --> CTRL
    CTRL --> STATE
    CTRL --> GS
    CTRL --> PS
    CTRL --> ES
    CTRL --> VIS
    GS --> GM
    ES --> EM
    ES --> PS
    PS --> ENG
    ENG --> ADJ
    ENG --> TM
    ENG --> DANG
    ENG --> PV
    ENG --> MV
    ENG --> IT
    ENG --> CV
    ENG --> RK
    IT --> MV
    CFG -.-> PS
    U -.-> Engine
```

Read the arrows as "imports". There are no arrows from the engine back to
presentation, services or the controller.

```mermaid
flowchart LR
    A["User interface"] --> B["Application controller"]
    B --> C["Network management<br/>graph-service"]
    B --> D["Experiment management<br/>experiment-service"]
    C --> E["Mathematical engine"]
    D --> E
    E --> F["PageRank results"]
    F --> G["Visualization and results UI"]

    style E fill:#16303a,stroke:#4cc9b0,color:#e7eef6
```

This is the same structure as the project brief, with names attached: network
management is `graph-service` + `domain/graph`, experiment management is
`experiment-service` + `domain/experiments`, and results reach the screen through
the controller into `visualization/**` and the panels.

## 3. Dependency rules

| Layer | May import | Must not import |
| --- | --- | --- |
| `src/utils` | nothing | everything else |
| `src/config` | nothing | everything else |
| `src/domain` | `utils` | `math`, `services`, `ui`, `visualization`, `app` |
| `src/math` | `utils`, `config` (constants only), `domain` (types and graph shape) | `ui`, `visualization`, `services`, `app` |
| `src/services` | `domain`, `math`, `config`, `utils` | `ui`, `visualization`, `app` |
| `src/visualization` | `domain` (read-only), `utils`, `d3` | `math`, `services`, `app` |
| `src/ui` | `visualization`, `domain` (types), `app` (JSDoc types only), `config`, `utils` | `math`, `services` |
| `src/app` | everything below | — |

Why these particular rules:

- **Math never imports the DOM.** The engine is testable in Node, works in a Web
  Worker later, and cannot accidentally read UI state.
- **Visualization never imports math.** A renderer that could call
  `computePageRank` would become a second, invisible place where results are
  computed. It receives arrays that were already computed.
- **UI never imports math or services.** Panels receive state and emit intent; the
  controller is the only place that calls a service.
- **Domain never imports math.** The experiment model describes data; it does not
  know how scores are produced.

The rules are enforced by `tests/unit/architecture.test.js`, which scans static
imports, re-exports and dynamic `import()` of every module after stripping comments,
including the leaf rule that `src/utils` and `src/config` import no project layer. A
violation fails `npm test`, not a code review.

JSDoc `import('...')` type references are not runtime dependencies and are not
scanned. They are kept consistent by convention: the domain layer avoids them
entirely, and the UI only references `AppState` this way.

## 4. Responsibilities

### Application

| Module | Responsibility |
| --- | --- |
| `app/main.js` | Composition: read the mount element, create state and controller, start. Renders a readable fatal error if startup fails. |
| `app/app-controller.js` | Build the page frame and panels, subscribe to state, push state into panels, forward future user actions to services. The only module that knows which panels exist. |
| `app/app-state.js` | One observable state object (graph, experiments, active experiment, iteration index, current vector, scores, matrix view, comparison, error). Frozen snapshots, copied array fields. No mathematics, no DOM. |

### Configuration

| Module | Responsibility |
| --- | --- |
| `config/app-config.js` | Name, tagline, status text, mount element id, documentation paths. |
| `config/pagerank-config.js` | Damping factor, iteration cap, tolerance, convergence modes, dangling-policy options, option merging and validation. Single source of truth for mathematical constants. |

### Domain

| Module | Responsibility |
| --- | --- |
| `domain/graph/graph-model.js` | Typedefs for node, edge and graph; canonical node order; outgoing-link accessor; graph copy. |
| `domain/graph/graph-validation.js` | Collect every structural problem in a graph (unique ids, known edge endpoints, no duplicate edges). The 6-8 page rule is the separate `validateProjectScope`, so toy graphs stay valid. |
| `domain/experiments/experiment-model.js` | Typedefs for an experiment and its result fields; creation with results unset; attaching results without mutation. |
| `domain/experiments/experiment-validation.js` | Validate one experiment and the required three-experiment set (one baseline, two modifications, identical node order, identical recorded options). |

### Mathematical engine

| Module | Responsibility | Depends on |
| --- | --- | --- |
| `math/matrices/adjacency-matrix.js` | 0/1 matrix in the documented orientation. | graph model |
| `math/matrices/transition-matrix.js` | Raw matrix (`1/outdegree`, zero dangling columns); column-sum invariant check. It does not read the policy. | adjacency matrix |
| `math/vectors/probability-vector.js` | Uniform and teleportation vectors, normalisation, probability invariant. | — |
| `math/operations/matrix-vector-multiplication.js` | The only matrix-vector multiplication in the project. | — |
| `math/pagerank/dangling-pages.js` | Find pages without outgoing links; apply the chosen policy to the raw matrix; guard the open decision. | graph model |
| `math/pagerank/iteration.js` | One damped step `r = d·M·r + (1−d)·v`. | multiplication |
| `math/pagerank/convergence.js` | L1 distance, tolerance test, iteration-limit test. | — |
| `math/pagerank/ranking.js` | Order pages by score; compare two rankings. | — |
| `math/pagerank/pagerank-engine.js` | Compose the modules above into `PageRankResult`; no formula of its own. | all of the above |

### Services

| Module | Responsibility |
| --- | --- |
| `services/graph-service.js` | Build a validated graph from plain data; add/remove hyperlinks immutably; apply a modification set. |
| `services/pagerank-service.js` | Compute scores for a graph; expose a one-iteration-at-a-time driver and the `MatrixView` (adjacency, raw transition, resolved transition) the matrix panel needs. |
| `services/experiment-service.js` | Create the three-experiment set, run all experiments with identical options, compare each against the baseline. |

### Presentation

| Module | Responsibility |
| --- | --- |
| `ui/components/panel-shell.js` | Labelled panel frame shared by all panels. |
| `ui/panels/*.js` | One panel each: network, matrices, simulation, results. Receive state, render, never compute. The matrix panel receives `MatrixView` through the controller; it never imports the service. |
| `visualization/graph/graph-renderer.js` | D3 force-directed drawing of a graph. |
| `visualization/graph/graph-interactions.js` | Pointer and drag gestures that emit intent callbacks. |
| `visualization/matrices/matrix-renderer.js` | Accessible matrix table. |
| `visualization/charts/convergence-chart.js` | Plot of the iteration history. |
| `visualization/charts/ranking-chart.js` | Ordered score bars. |
| `visualization/animation/animation-controller.js` | Playback of already-computed frames. |

### Styles

`styles/variables.css` (tokens) → `styles/layout.css` (shell and grid) →
`styles/components.css` (panel and header) → `styles/animations.css` (motion) →
`styles/main.css` (imports in that order).

## 5. End-to-end flow (target design)

```mermaid
sequenceDiagram
    participant User
    participant UI as Panel
    participant Ctrl as Controller
    participant Svc as pagerank-service
    participant Eng as pagerank-engine
    participant State as State store

    User->>UI: click "next iteration"
    UI->>Ctrl: intent (step)
    Ctrl->>Svc: createIterationRun(graph, options)  (once, at run start)
    Svc->>Eng: compose matrices and iteration modules
    Eng-->>Svc: initial run state
    Svc-->>Ctrl: IterationRun driver
    Ctrl->>Ctrl: run.next()  (one iteration)
    Ctrl->>State: update({iterationIndex, currentVector, ...})
    State-->>UI: new state
    UI->>UI: render vector and animate change
```

No panel calls the engine; no engine module calls the controller. State is the
only channel back to the interface.

## 6. Why this structure and not something else

- **No framework.** The page has four panels and one graph. A framework would add
  a build-time dependency and hide the DOM the student is inspecting. See
  `decisions/0001-technology-stack.md`.
- **Services exist even though they are thin.** They give the controller one place
  to call and give the engine a stable boundary. Removing them would let UI code
  import math directly, which the architecture test forbids for good reason.
- **The engine is split into nine modules.** A single `pagerank()` function would
  be shorter, but the assignment requires each concern (matrix construction,
  dangling handling, multiplication, damping, convergence) to be replaceable and
  explainable on its own.
- **Experiment data lives in `src/data/`.** Keeping networks as data, not code,
  means a modification is a diff a human can read.

## 7. Where each future feature belongs

| Future feature | File(s) to touch |
| --- | --- |
| Validate a graph | `domain/graph/graph-validation.js` |
| Build matrices | `math/matrices/*.js` |
| Normalise vectors | `math/vectors/probability-vector.js` |
| Handle dangling pages | `math/pagerank/dangling-pages.js` + the ADR |
| Damped step | `math/pagerank/iteration.js` |
| Convergence | `math/pagerank/convergence.js` |
| Ranking | `math/pagerank/ranking.js` |
| Baseline and modified networks | `src/data/experiments/*.json` |
| Comparison logic | `services/experiment-service.js` + `math/pagerank/ranking.js` |
| Graph editor | `visualization/graph/graph-interactions.js`, `ui/panels/graph-panel.js` |
| Matrix view | `visualization/matrices/matrix-renderer.js`, `ui/panels/matrix-panel.js`, `services/pagerank-service.js` (`buildMatrixView`) |
| Simulation controls | `ui/panels/simulation-panel.js`, `services/pagerank-service.js` |
| Charts and animation | `visualization/charts/*.js`, `visualization/animation/*.js` |
