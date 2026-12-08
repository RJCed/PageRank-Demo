# UI components

Small, reusable, presentation-only building blocks. Components take data in and
emit intent out through callbacks; they never import from `src/math` or
`src/services`.

| File | Status | Purpose |
| --- | --- | --- |
| `panel-shell.js` | Implemented | Labelled panel frame (title, description, body slot, `role="status"` live region) shared by the four panels. |

Planned components, to be added only when a second panel actually needs them:

- Score badge with animated value transition (phase 10).
- Matrix cell with numeric formatting (phase 9).
- Experiment selector (phase 7).
- Legend for graph node colours (phase 9).

Do not create these before their phase: each one is currently solvable with a
few lines inside its own panel.
