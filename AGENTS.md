# Agent instructions — PageRank Explorer

## What this project is

An educational, browser-only PageRank demonstration built with vanilla ES
modules, Vite, D3 (visualization) and Vitest. The repository is currently a
**boilerplate**: interfaces, documentation, tooling and a GitHub Pages workflow,
without the PageRank implementation.

## Ground rules

1. **Do not implement the mathematics as a side effect of another task.** The
   roadmap phases in `docs/implementation-roadmap.md` are the only place math
   work belongs, and each phase starts with its tests.
2. **Every placeholder throws.** Never replace `notImplemented(...)` with a
   plausible-looking value. A fake matrix or score is worse than an error.
3. **Respect the layer boundaries** enforced by
   `tests/unit/architecture.test.js`:
   - `src/math` must not import `src/ui`, `src/visualization`, `src/services` or
     `src/app`.
   - `src/domain` must not import `src/math`, `src/services`, `src/ui`,
     `src/visualization` or `src/app`.
   - `src/visualization` must not import `src/math` or `src/services`.
   - `src/ui` must not import `src/math` or `src/services`.
   - Data flows `app → ui/services → domain/math → utils`; `src/config` is a leaf
     of constants that any layer may import.
   - The domain layer avoids `math/` even in JSDoc type imports; keep its typedefs
     structural so the documented direction and the runtime graph agree.
4. **Column-vector convention is normative.** `M[i][j]` = probability of moving
   from page `j` to page `i`; every column sums to 1. Read
   `docs/mathematical-conventions.md` before touching matrix or vector code.
5. **Do not choose the dangling-page policy** without an explicit user decision,
   and then record it in `docs/decisions/0002-dangling-page-policy.md`
   (status: Proposed → Accepted) before implementing it.
6. **No new dependency without a reason recorded in an ADR.** No frontend
   framework, no TypeScript, no math library, no backend.

## Commands

```bash
npm ci             # clean install from package-lock.json
npm install        # dependencies
npm run dev        # Vite dev server, http://localhost:5173
npm test           # Vitest, single run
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

## Documentation upkeep

Documentation is part of the change, not follow-up work. At the end of every phase:

- [ ] Set that phase's **Status** in `docs/implementation-roadmap.md`.
- [ ] Update the status table and **Next steps** in `README.md`.
- [ ] Update `docs/module-interfaces.md` and `docs/data-models.md` if a signature
      or data shape changed.
- [ ] Record a decision as an ADR in `docs/decisions/`; never rewrite an Accepted
      record, supersede it.
- [ ] Update the `docs/README.md` index when a document is added or renamed.
- [ ] Keep `docs/deployment.md` accurate if the workflow or Pages settings change.

## Conventions

- File names: kebab-case (`transition-matrix.js`). Folders: lowercase, plural for
  collections (`matrices`, `panels`).
- Functions and variables: camelCase. Constants: `UPPER_SNAKE_CASE`.
- Named exports only. No default exports anywhere in `src/`.
- JSDoc on every exported function: parameters, return value, `@throws`, and a
  `TODO:` naming the roadmap phase that implements it.
- Errors carry a `code` (see `src/utils/README.md`).
- Configuration lives in `src/config/`; never duplicate the damping factor,
  tolerances or iteration limits elsewhere.
- Unit tests live next to their layer under `tests/unit/<layer>/`; fixtures in
  `tests/fixtures/`.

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
  configured; documentation nodes and LLM community names need semantic
  extraction later. See `docs/README.md`.
- **Skills:** use `test-driven-development` per phase, `code-review-and-quality`
  before finishing a change.

## Known environment limitation

The checkout at `/data/repos/PageRank-Demo` is on an exFAT mount, which rejects
symlinks. `npm install` therefore fails while creating `node_modules/.bin`
(`EPERM`). Verify builds and tests from a copy on a symlink-capable filesystem
(for example `/tmp`) and keep `package.json` portable rather than adding
environment-specific flags.
