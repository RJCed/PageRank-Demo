# Visualization design

## 1. Intent

An educational tool that looks like a serious piece of software: light, calm and
graph-first. The network editor occupies most of the first screen; controls,
ranking, comparison and mathematics follow below in that order. Motion exists
only where it explains a state change.

No decorative assets are used. Everything is typography, spacing, colour tokens
and SVG.

## 2. Layout

Desktop (≥ 900px), one column inside a 1360 px shell:

```text
┌──────────────────────────────────────────────────────────────┐
│ PageRank Studio                         How it works  theme  │
├──────────────────────────────────────────────────────────────┤
│ NETWORK EDITOR                                               │
│ Baseline network                                  READY      │
│ The starting network: …                                      │
│ [Baseline] [Mod 1] [Mod 2]                                   │
│ ┌──────────────────────────────────────────────────────────┐ │
│ │ [+ Add page] [Create link] [undo] [delete] [fit] [reset] │ │
│ │                                                          │ │
│ │              Support                                     │ │
│ │                 ↖                                        │ │
│ │        Home ──► Blog                                     │ │
│ │         ▲  ↕       ▲                                     │ │
│ │       Store     Docs                                     │ │
│ │           About                                          │ │
│ │  6 pages · 10 links   Ready   d = 0.85                   │ │
│ └──────────────────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────────────────┤
│ ALGORITHM                                                    │
│ Run the ranking                                              │
│ [Run PageRank] [Step] [Play] [Reset]                         │
│ iteration · L1 change · status                               │
├──────────────────────────────────────────────────────────────┤
│ RANKING                                                      │
│ Pages by importance                                          │
│ Home   ███████████████████  0.331                            │
│ Blog   ████████████         0.203                            │
├──────────────────────────────────────────────────────────────┤
│ EXPERIMENTS                                                  │
│ Same pages, different links                                  │
├──────────────────────────────────────────────────────────────┤
│ ▸ Mathematical details                                       │
│ ▸ How PageRank works                                         │
└──────────────────────────────────────────────────────────────┘
```

The graph stage is `clamp(420px, 56vh, 650px)` tall, so the workspace dominates a
typical desktop viewport without pushing all controls off-screen. The inspector
appears as an overlay panel inside the workspace instead of taking a permanent
column.

Below 900px the layout becomes a single column: header, graph workspace,
simulation, ranking, comparison, then the collapsed disclosures. The graph keeps
its height; the toolbar wraps to one scrollable row only when needed; the
inspector becomes a bottom sheet. No horizontal page overflow is allowed.

The layout lives in `src/styles/layout.css`. Panels fill the space they are given
and never position themselves against the page.

## 3. Surfaces

| Region | Content |
| --- | --- |
| Header | Name, tagline, help button, theme toggle. Quiet; no large navigation. |
| Graph workspace | Experiment switcher, toolbar, D3 canvas, legend, status, contextual inspector. The only region with a dotted background. |
| Simulation | Run/Step/Play/Pause/Replay/Reset, stopping rule, editable damping factor (`0.85` default), iteration, L1 change, status. |
| Ranking | Ranked rows, score bars, rank movement, selected-row synchronisation. |
| Comparison | Baseline and two modifications, score/rank deltas and iteration counts. |
| Mathematical details | Collapsed disclosure containing adjacency, raw/resolved transition, probability vector, formula, history and convergence. Formulas use native MathML with a serif math face. |
| Explanation | Collapsed nine-step walkthrough: network, transition matrix, starting vector, matrix-vector multiplication, damping, repetition, stopping rule, ranking, and the whole loop in one line. Each step ends with the current network's own values. |

Each panel keeps the same shell (`createPanel`): title, one-line description,
body and a separate `role="status"` live region. Disclosures are native-button
controlled sections with `aria-expanded` and `aria-controls`.

## 4. Design tokens

All values live in `src/styles/variables.css`. Components must not hard-code
colours, spacing or durations.

### Colour

Light is the primary theme. Dark mode is a token override, not a second design.

| Token | Light value | Use |
| --- | --- | --- |
| `--color-bg` | `#f5f5f1` | Page background |
| `--color-surface` | `#ffffff` | Panel surface |
| `--color-surface-raised` | `#f8f8f5` | Toolbar, inspector, inset blocks |
| `--color-border` | `#e2e2da` | Panel and cell borders |
| `--color-text` | `#191b20` | Primary text |
| `--color-text-muted` | `#575d6b` | Descriptions and labels |
| `--color-text-subtle` | `#737a87` | Meta text |
| `--color-primary` | `#2447d8` | Primary actions and outgoing links |
| `--color-secondary` | `#b26212` | Incoming links and warnings |
| `--color-success` | `#16704a` | Converged status |
| `--color-danger` | `#b42318` | Destructive actions and errors |
| `--graph-bg` | `#fbfbf8` | Graph canvas |
| `--graph-edge` | `#a9aeb9` | Hyperlink strokes and arrowheads |
| `--graph-node-out` | `#edf1ff` | Selected page's outgoing neighbours |
| `--graph-node-in` | `#fff4e6` | Selected page's incoming neighbours |

Rules: one primary accent per meaning; never use pure red/green as the only
channel; matrix cells use surface steps, not rainbow scales. Dark overrides keep
the same token names.

### Typography

- System sans stack for prose and labels; mono stack for numbers, matrices and code.
- Scale: `xs .75rem`, `sm .8125rem`, `base .9375rem`, `md 1rem`, `lg 1.125rem`,
  `xl 1.375rem`, `2xl 1.625rem`, `3xl 2rem`.
- Numbers use tabular figures where they change during playback, so digits do not
  jump.

### Spacing and shape

`--space-3xs` … `--space-2xl` (0.25rem → 3.5rem), radii 7/11/17 px, one border
width. Panels use a 1 px border and a very low-contrast shadow; no glassmorphism
and no gradients beyond a subtle surface tint.

### Motion

| Token | Value | Use |
| --- | --- | --- |
| `--motion-fast` | 120ms | Hover, focus, small state changes |
| `--motion-base` | 200ms | Value transitions, bar widths |
| `--motion-slow` | 380ms | Iteration advance, inspector entry |
| `--ease-standard` | `cubic-bezier(.2,0,0,1)` | Default |
| `--ease-emphasized` | `cubic-bezier(.2,.9,.25,1)` | Attention shifts |

Rules:

1. Animate only what changed; never animate a whole panel.
2. One duration per meaning.
3. Animations never block input and never queue up.
4. `prefers-reduced-motion` removes movement but keeps the state change visible.
5. Numbers may crossfade; layout must not jump. Reserve space for the widest value.

## 5. Graph visualization

- D3 force layout with fixed seed positions for the shipped pages, so a reload
  produces a readable, stable arrangement.
- Nodes are circles with the page label and current score; circle radius and border
  encode the score, but the minimum radius keeps small nodes selectable. A legend
  explains the encoding.
- A dashed amber ring marks a dangling page. The ring, the legend text and the
  status line all say "no outgoing links", so colour is not the only channel.
- Directed arrows are separate markers for default, selected, incoming and outgoing
  states. Link direction must never depend on animation.
- Selected page: solid primary stroke; incoming links and neighbours use the amber
  secondary token; outgoing links and neighbours use the primary token.
- Link mode dims unrelated nodes, highlights the source, and shows a helper line
  until a target is chosen. The inspector repeats the instruction, disables its
  `Create link from this page` button and turns the label into
  `Choosing destination…` until the mode ends. Escape cancels without clearing
  the selected page.
- A click without movement selects a page and opens the inspector. A page-body
  drag only moves the page; the renderer does not suppress clicks on pointerdown,
  and D3 suppresses the follow-up click only after real movement.
- Selecting a page reveals four small `+` handles at its top, right, bottom and
  left edges. Dragging any handle draws a dashed connector to the pointer,
  highlights the page under it, and creates the directed link on drop. The four
  handles are one gesture with four entry points, not four different link types.
  The dashed connector starts at the pressed handle, not at the page circle edge.
  It follows the pointer and, over a valid target, stops at that page's boundary
  with the arrowhead visible. It adds no animation of its own, so reduced-motion
  preferences need no special handling.
- Reciprocal links bow to opposite sides of the straight line, so both directions
  stay readable and each arrowhead points into its target. A single link stays
  straight. A self-loop leaves the top of the page and re-enters at the right
  edge with its arrow pointing inward.
- Dragging is smooth and stops the force simulation while the pointer is down.
  "Fit graph" and "Reset layout" are separate: fit changes the viewport, reset
  restarts the seeded layout.
- Scores scale between a documented minimum and maximum; the legend and the ranking
  table carry the exact numbers, so the graph never has to be read as a chart.

## 6. Accessibility

Target: WCAG 2.2 AA.

- Body text and numbers reach 4.5:1 on their surfaces; large headings reach 3:1.
- The graph is not the only representation. Matrices, the score vector and the
  ranking table carry the same information in text.
- The matrix view is a real `<table>` with `<th scope="col">` for source pages and
  `<th scope="row">` for target pages, plus a caption stating the convention.
- Every control is a native `<button>` or `<select>` with an accessible label.
  Icon-only controls have `aria-label` and a visible tooltip.
- Score updates are announced politely through one live region per panel, not one
  per number.
- Focus is visible (`:focus-visible`), and the tab order follows the visual order.
- Graph keyboard support: `Tab` reaches every page, `Enter`/`Space` selects, link
  mode accepts a source then a target, `Escape` cancels, `Delete` removes the
  selection.
- Do not rely on colour alone: rank changes get an arrow and a signed number;
  dangling pages get a ring plus text; stale results get a banner plus a chip.
- Reduced motion is honoured in CSS and in the playback controller.

## 7. D3 usage

- D3 is imported only inside `src/visualization/**`. Never in UI panels, services or
  math.
- `graph-renderer.js` owns the SVG: scales, force simulation, arrows, labels.
- `graph-interactions.js` owns gestures and emits intent; it does not mutate state.
- State graphs are deeply frozen. Copy nodes and edges into simulation-owned objects
  before D3 adds `x`, `y`, `vx` or `vy`; never write layout fields onto
  `state.graph`.
- Charts are separate modules so a panel can show one without the graph.
- The renderer receives the graph, a score array, a label map and selection flags.
  It computes layout, not PageRank.

## 8. Performance

With 6–8 nodes, performance is a non-issue: SVG, no canvas, no virtualisation and
no memoisation. The real risks are animation jank from layout thrash and rerunning
the force simulation on every render. Mitigations: update attributes only, keep the
simulation alive between renders, and stop it once it cools.

## 9. Verification

Checked in Chrome at 1920×895 and at an emulated 390×844 viewport:

- no horizontal overflow;
- graph workspace visible in the first viewport;
- toolbar fits one row on mobile (or scrolls without breaking layout);
- inspector usable as a bottom sheet;
- both themes readable;
- reduced-motion path leaves state changes visible;
- help dialog traps focus and closes on Escape.
