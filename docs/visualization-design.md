# Visualization design

## 1. Intent

An educational tool that looks like a serious piece of software: dark, calm, dense
with information but not busy. The graph is the primary visual element; matrices,
controls and results sit in distinct panels around it. Motion exists only where it
explains a mathematical change.

No decorative assets are planned. Everything is typography, spacing, colour tokens
and SVG.

## 2. Layout

Desktop (≥ 900px), two columns:

```
┌──────────────────────────────────────────────────────────────┐
│ PageRank Explorer                          [ BOILERPLATE ]  │
│ Interactive PageRank through linear algebra                  │
├──────────────────────────────────────────────────────────────┤
│                              │                               │
│   NETWORK                    │   SIMULATION                  │
│   ┌──────────────────────┐   │   iteration 0 / 100           │
│   │                      │   │   [ step ] [ play ] [ reset ] │
│   │   A ──► B            │   │   d = 0.85                    │
│   │   │     │            │   │   vector: 0.33 0.33 0.33      │
│   │   ▼     ▼            │   │                               │
│   │   C ◄───┘            │   ├───────────────────────────────┤
│   │                      │   │   RESULTS                     │
│   └──────────────────────┘   │   1. A   0.4538  (+1)         │
│                              │   2. C   0.3546  (−1)         │
├──────────────────────────────┤   3. B   0.1917               │
│   MATRICES                   │   baseline vs mod 1 vs mod 2   │
│   A  M   with page indices   │                               │
└──────────────────────────────────────────────────────────────┘
```

Below 900px the grid becomes a single column in reading order: network, matrices,
simulation, results.

The grid lives in `src/styles/layout.css` (`grid-template-areas`). Panels never
position themselves; they fill whatever area they are given.

## 3. Panels

| Panel | Primary content | Secondary content | Roadmap |
| --- | --- | --- | --- |
| Network | Directed graph, node labels, edge arrows | Add/remove hyperlink, dangling page marker | 8 |
| Matrices | Adjacency `A`, transition `M` | Column sums (to show the invariant), highlighted dangling column | 9 |
| Simulation | Current iteration, score vector, damping factor | Step / play / reset, convergence status, L1 distance | 5-6, 9 |
| Results | Ranking with scores | Baseline vs modification deltas, iteration counts | 6-7, 9 |

Each panel keeps the same shell (`createPanel`): title, one-line description, body.
The placeholder text inside the body is the honest status message until the phase
lands.

## 4. Design tokens

All values live in `src/styles/variables.css`. Components must not hard-code
colours, spacing or durations.

### Colour

| Token | Value | Use |
| --- | --- | --- |
| `--color-bg` | `#0a0e13` | Page background |
| `--color-surface` / `--color-surface-sunken` | `#111a23` / `#0d151d` | Panel gradient |
| `--color-surface-raised` | `#16212c` | Panel body, matrix cells |
| `--color-border` | `#22303d` | Panel and cell borders |
| `--color-text` | `#e7eef6` | Primary text |
| `--color-text-muted` | `#9fb0c0` | Descriptions, labels |
| `--color-text-subtle` | `#7b8ea1` | Placeholder text, meta. 4.83:1 on `--color-surface-raised`, so it passes WCAG AA for normal text. |
| `--color-accent` / `--color-accent-strong` | `#4cc9b0` / `#74e6c8` | Scores, current iteration, focus |
| `--color-accent-secondary` | `#7c9cf5` | Comparison series, second experiment |
| `--color-warning` | `#e8b44a` | Dangling page, cap reached |
| `--color-danger` | `#f2686b` | Validation errors, failed start |

Rules: one accent per meaning; never colour text with pure red/green pairs (colour
is not the only channel); matrix cells use surface steps, not rainbow scales.

### Typography

- Sans stack for prose and labels; mono stack for numbers, matrices and code.
- Scale: `xs .75rem`, `sm .875rem`, `base 1rem`, `lg 1.125rem`, `xl 1.375rem`,
  `2xl 1.75rem`, `3xl 2.25rem`.
- Numeric columns use `font-variant-numeric: tabular-nums` once implemented, so
  digits do not jump while animating.

### Spacing and shape

`--space-3xs` … `--space-2xl` (0.25rem → 4rem), radii 6/10/16px, one border width.
Panels: 1.5rem padding, 16px radius, subtle inset highlight.

### Motion

| Token | Value | Use |
| --- | --- | --- |
| `--motion-fast` | 120ms | Hover, focus, small state changes |
| `--motion-base` | 220ms | Value transitions, bar widths |
| `--motion-slow` | 420ms | Panel entry, iteration advance |
| `--ease-standard` | `cubic-bezier(.2,0,0,1)` | Default |
| `--ease-emphasized` | `cubic-bezier(.2,.9,.2,1)` | Attention shifts |

Rules:

1. Animate only what changed; never animate the whole panel.
2. One duration per meaning. A score change is `--motion-base`; a new iteration may
   be `--motion-slow`.
3. Animations never block input and never queue up.
4. `prefers-reduced-motion` removes movement but keeps the state change visible
   (instant update plus a static emphasis).
5. Numbers tween; layout does not. Reserve space so nothing jumps.

## 5. Accessibility

Target: WCAG 2.2 AA.

- Contrast: body text and numbers on panel surfaces must reach 4.5:1; large headings
  3:1. The tokens above are chosen for this; verify with a checker in phase 9.
- The graph is not the only representation. Matrices, the score vector and the
  ranking table carry the same information in text.
- The matrix view is a real `<table>` with `<th scope="col">` for source pages and
  `<th scope="row">` for target pages, plus a caption stating the convention.
- Every control is a native `<button>` with a visible label; icons alone are not
  used.
- Score updates are announced politely: a single `aria-live="polite"` region per
  panel, not one per number.
- Focus is always visible (`:focus-visible` outline in `components.css`), and the tab
  order follows the visual order.
- Keyboard equivalents exist for every graph action (select node, pick target, add
  link) in phase 8.
- Do not rely on colour alone: rank changes get an arrow glyph and a sign; dangling
  pages get a label, not only a colour.

## 6. D3 usage

- D3 is imported only inside `src/visualization/**`. Never in UI panels, services or
  math.
- `graph-renderer.js` owns the SVG: scales, force simulation, arrows, labels.
- `graph-interactions.js` owns gestures and emits intent; it does not mutate state.
- State graphs are deeply frozen. Copy nodes and edges into simulation-owned
  objects before D3 adds `x`, `y`, `vx` or `vy`; never write layout fields onto
  `state.graph`.
- Charts are separate modules so a panel can show one without the graph.
- The renderer receives a `WebGraph` and a `Map<nodeId, number>` of scores. If it
  needs a number that is not in those arguments, the design is wrong.

## 7. Performance

With 6-8 nodes, performance is a non-issue: SVG, no canvas, no virtualization, no
memoisation. The only real risks are animation jank from layout thrash and re-running
the force simulation on every render. Mitigations: update attributes only, keep the
simulation alive between renders, and stop it once it cools.

## 8. Build order within the roadmap

Phase numbers encode dependencies; this is the recommended build order, which differs
slightly from the numbering:

1. Phase 9, first slice: matrix table, score vector, ranking table — static, driven by
   real engine results.
2. Phase 8: graph rendering and editing, reusing the data flow from step 1.
3. Phase 9, remaining slices: convergence chart and ranking bars.
4. Phase 10: animation, emphasis, polish, reduced-motion pass.

Cheap correctness first, decoration last. The interface must be understandable with
animations disabled.
