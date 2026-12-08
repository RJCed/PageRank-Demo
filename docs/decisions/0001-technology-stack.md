# 0001 — Technology stack: vanilla ES modules, Vite, D3, Vitest

- Status: Accepted
- Date: 2026-12-08
- Deciders: project author

## Context

The deliverable is an educational, browser-only PageRank demonstration for a
university project. It must be readable during a presentation, modifiable by one
developer, and honest about its mathematics. The browser does all computation; there
is no server, no database, no authentication and no multi-user state.

Constraints that shaped the choice:

- The mathematical code must be inspectable line by line, without a compiler or a
  framework's reactivity layer between the reader and the arrays.
- The whole application must run from a static build.
- Tests must run in Node without a browser.
- Six to eight pages: no performance argument for anything heavier.

## Options

1. **Vanilla ES modules + Vite + D3 + Vitest.** No runtime framework; Vite serves and
   bundles; D3 draws the graph; Vitest shares Vite's resolution.
2. **React/Vue + Vite.** Familiar component model, but introduces JSX/reactivity, a
   larger dependency tree and a second mental model next to the mathematics. Nothing
   in the scope needs component reuse at that level.
3. **No build step at all.** Native modules in the browser, D3 from a CDN. Simplest
   possible setup, but no dependency lockfile, no bundling for offline use, and CSS
   imports stop working.
4. **TypeScript.** Better contracts, but the project brief explicitly asks for
   JavaScript understandable to an intermediate programmer, and JSDoc already
   documents every interface.

## Decision

Option 1. Concretely:

- Plain `index.html` plus ES modules under `src/`.
- Vite 8 for the dev server and the static build; `base: './'` so `dist/` is portable.
- D3 7 as the only runtime dependency, imported only inside `src/visualization/`.
- Vitest 5 for tests, Node environment.
- No linter or formatter: there is no existing convention to enforce yet, and a
  formatter would be one more thing to explain. Style is documented in `AGENTS.md`;
  revisit if the codebase grows beyond one contributor.
- No math library: plain arrays keep the algorithm visible and remove a dependency
  whose behaviour would need explaining.

## Consequences

Easier:

- Every module can be opened and read during a presentation.
- The build has one dependency to reason about; the app ships as static files.
- Math is testable in Node with no DOM.
- Replacing a mathematical module is a local edit (see
  `docs/module-interfaces.md`).

Harder:

- DOM updates are manual; panels must be disciplined about re-rendering.
- No type checking at build time; JSDoc and tests carry that load.
- No linter means style drift is possible; mitigated by the architecture test and
  review.
- Adding a framework later would mean rewriting the shell, not the engine.

## Follow-ups

- Revisit the linter decision when a second contributor joins or the project exceeds
  roughly 3,000 lines.
- If the engine ever needs to run in a Web Worker, the existing "no DOM in math" rule
  already allows it.
