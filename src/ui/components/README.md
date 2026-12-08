# UI components

Small, reusable, presentation-only building blocks. Components take data in and
emit intent out through callbacks; they never import from `src/math` or
`src/services`.

| File | Purpose |
| --- | --- |
| `icons.js` | Inline SVG icon factory with accessible decorative defaults. |
| `controls.js` | Button, icon-button, pressed and disabled helpers with labels and tooltips. |
| `panel-shell.js` | Labelled panel frame with a separate `role="status"` live region. |
| `disclosure.js` | Accessible expand/collapse section with `aria-expanded`/`aria-controls`. |
| `mathml.js` | Native MathML helpers for accessible, dependency-free formula typesetting. |
| `help-dialog.js` | Native `<dialog>` with interface shortcuts and a short math primer. |
| `toast.js` | Polite live region for rejected edits and completed runs. |

Components stay generic. A score badge, matrix cell or experiment selector lives
inside the panel that needs it until a second panel needs the same thing.
