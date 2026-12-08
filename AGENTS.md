# Agent instructions — PageRank Studio

## What this project is

An educational, browser-only PageRank application built with vanilla ES
modules, Vite, D3 (visualization only) and Vitest. The app is **complete**: the
graph editor, the mathematical engine and the UI are implemented and verified.
The default network has six pages and ten links; users can grow it to eight.

The main experience is the interactive graph. Mathematical details are real but
sit below the graph in collapsed sections. Do not reorder the page around a
dashboard of cards.

## Ground rules

1. **Do not fake mathematics.** Every displayed score must come from
   `src/math/pagerank/pagerank-engine.js` through the services. Never add a
   plausible-looking placeholder score or a timer that advances numbers without
   a matrix-vector multiplication.
2. **Respect the layer boundaries** enforced by
   `tests/unit/architecture.test.js`:
   - `src/math` must not import `src/ui`, `src/visualization`, `src/services` or
     `src/app`.
   - `src/domain` must not import `src/math`, `src/services`, `src/ui`,
     `src/visualization` or `src/app`.
   - `src/visualization` must not import `src/math` or `src/services`.
   - `src/ui` must not import `src/math` or `src/services`.
   - Data flows `app → ui/services → domain/math`; `src/config` is a leaf of
     constants that any layer may import.
   - The domain layer avoids `math/` even in JSDoc type imports; keep its
     typedefs structural so the documented direction and the runtime graph agree.
3. **Column-vector convention is normative.** `M[i][j]` is the probability of
   moving from page `j` to page `i`; every column sums to 1. Read
   `docs/mathematical-conventions.md` before touching matrix or vector code.
4. **The dangling-page policy is decided**: uniform redistribution over all
   pages, recorded as Accepted in `docs/decisions/0002-dangling-page-policy.md`.
   Do not change it without a new superseding ADR.
5. **The graph is the single source of truth.** Panels render from application
   state; they must not maintain a second graph. Graph edits are immutable and
   invalidate derived results.
6. **No new dependency without a reason recorded in an ADR.** No frontend
   framework, no TypeScript, no math library, no backend.

## Commands

```bash
npm ci             # clean install from package-lock.json
npm install        # dependencies
npm run dev        # Vite dev server, http://localhost:5173
npm test           # Vitest, single run (111 tests)
npm run test:watch # Vitest, watch mode
npm run build      # static build into dist/
npm run preview    # serve the built output
```

Pushing to `main` runs `.github/workflows/deploy-pages.yml`: tests, build, deploy
to GitHub Pages. Pull requests run the same tests without deploying. See
`docs/deployment.md`.

There is no linter or formatter configured (see
`docs/decisions/0001-technology-stack.md`); match the existing style: 2-space
indentation, single quotes, semicolons, trailing commas, ~100 column lines.

## Where things live

| Area | Path |
| --- | --- |
| Bootstrap | `src/app/main.js` |
| Controller and state | `src/app/app-controller.js`, `src/app/app-state.js` |
| DOM panels | `src/ui/panels/`, `src/ui/components/` |
| D3 graph, charts, playback | `src/visualization/` |
| Use cases | `src/services/` |
| Graph and experiment models | `src/domain/` |
| Matrix and PageRank math | `src/math/` |
| Constants | `src/config/` |
| Shipped networks | `src/data/experiments/` |
| Tokens and layout | `src/styles/` |

The shipped experiment JSON files contain networks only. Scores, rankings and
iteration counts are computed at run time and are never committed.

## Verification expectations

- Run `npm test` and `npm run build` before calling a change done.
- For UI changes, check the browser at desktop width and at 390×844. Verify no
  horizontal overflow, the toolbar fits one row on mobile, the inspector works,
  Run/Step/Play/Pause/Replay behave, and the console has no errors.
- The automated suite is unit-level: there is no jsdom drag-and-drop test. Say
  so rather than claiming a UI interaction is automatically tested.
- The full suite currently has 111 tests in 7 files. Update this number and
  `docs/testing-strategy.md` when tests change.

## Documentation upkeep

Documentation is part of the change, not follow-up work. When behaviour, an API,
a data shape or the visual design changes:

- [ ] Update the relevant document under `docs/`.
- [ ] Update `docs/module-interfaces.md` and `docs/data-models.md` for signature
      or shape changes.
- [ ] Record a new decision as an ADR; never rewrite an Accepted record,
      supersede it.
- [ ] Update `README.md` status/features and `docs/experiment-specification.md`
      if the shipped networks or measured results change.
- [ ] Keep `docs/deployment.md` accurate if the workflow changes.
- [ ] Update `docs/README.md` when a document is added or renamed.

## Conventions

- File names: kebab-case (`transition-matrix.js`). Folders: lowercase, plural for
  collections (`matrices`, `panels`).
- Functions and variables: camelCase. Constants: `UPPER_SNAKE_CASE`.
- Named exports only. No default exports anywhere in `src/`.
- JSDoc on exported functions: parameters, return value and `@throws` where the
  error is part of the contract. No `TODO` markers for completed work.
- Errors carry a `code` (see `src/utils/README.md`).
- Configuration lives in `src/config/`; never duplicate the damping factor,
  tolerances or iteration limits elsewhere.
- Unit tests live next to their layer under `tests/unit/<layer>/`.

## Workbench integration

This project uses the `agent-workbench` environment:

- **Shared context:** `agent-workbench context id` →
  `context/projects/github.com-rjced-pagerank-demo/`. Record durable decisions
  with `agent-workbench context note "..."`. The command has no `--file` option:
  every note lands in `decisions/<date>.md` under that project context, so put
  the topic in the note text if it needs to be found later.
- **Graphify:** `graphify-out/` is generated and git-ignored. Build with
  `graphify . --code-only` (the workbench `graph init` wrapper has no code-only
  switch and would demand an LLM key for the Markdown files), update after code
  changes with `graphify update .`, inspect with `graphify query "..."` or
  `graphify importers <file>`. Code-only mode is used because no LLM key is
  configured. See `docs/README.md`.
- **Skills:** use `test-driven-development` for math or behavior changes,
  `code-review-and-quality` before finishing a change.

## Known environment limitation

The checkout at `/data/repos/PageRank-Demo` is on an exFAT mount, which rejects
symlinks. `npm install` therefore fails while creating `node_modules/.bin`
(`EPERM`). Verify tests and builds from a copy on a symlink-capable filesystem
(for example `/tmp`) and keep `package.json` portable rather than adding
environment-specific flags.
