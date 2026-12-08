# Deployment (GitHub Pages)

The application is static and runs entirely in the browser, so GitHub Pages can
host it. This document covers the workflow, the one-time repository setting, and
what to check when a deploy goes wrong.

## Why the default setup works

- `vite.config.js` sets `base: './'`, so the built `dist/index.html` references
  `./assets/...`. A project site lives under a sub-path
  (`https://<user>.github.io/PageRank-Demo/`) and loads correctly.
- There is no client-side router, so no `404.html` fallback is needed. Add one if a
  router is introduced later.
- No backend, database, environment variables or secrets are involved.

## What is deployed

`.github/workflows/deploy-pages.yml` runs on:

| Trigger | Build + test | Deploy |
| --- | --- | --- |
| Push to `main` | yes | yes |
| Pull request | yes | no |
| Manual dispatch on `main` | yes | yes |

The build job installs from the committed lockfile (`npm ci`), runs `npm test`,
builds with `npm run build`, and uploads `dist/` as the Pages artifact on `main`
only. The deploy job then publishes that artifact. A red test suite therefore
blocks the release.

The workflow deliberately does **not** call `actions/configure-pages`: that action
queries the Pages API and fails while Pages is disabled, which would stop the tests
from running. `base: './'` means the build needs nothing from it. Tests and builds
therefore work on a fresh fork before Pages is enabled.

Node 24 is used in CI: Vite 8 requires Node 20.19+/22.12+, and Vitest 5 requires
22.12, 24 or 26+. `package.json` declares the same range in `engines`.

The repository root cannot be served directly: it holds the Vite dev entry
(`/src/app/main.js`) and `dist/` is git-ignored. Only the built artifact is
published.

## One-time setup

1. Make the repository public (Pages on the Free plan requires a public repo), or
   use a plan that allows private Pages. The test/build jobs do not require this
   step; only deployment does.
2. Settings → Pages → Build and deployment → **Source: GitHub Actions**.
3. Push to `main`, or run the workflow manually from the Actions tab.

No branch, secret or `gh-pages` branch is required.

## Verify a deployment

1. Open the URL printed by the `deploy` job, normally
   `https://<user>.github.io/PageRank-Demo/`.
2. The page should show the header, the six-page graph and the ranking controls
   with no console errors. Run PageRank once to confirm the deployed bundle
   computes and renders scores.
3. Confirm the asset URLs are relative (`./assets/...`) in the served HTML.

Local equivalent before pushing:

```bash
npm run build
npm run preview
```

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| Blank page, 404s for `/assets/...` | `base` was changed to an absolute path | Keep `base: './'` in `vite.config.js`; rebuild. |
| Deploy job skipped | Triggered by a pull request, or a manual run on a non-`main` branch | Merge to `main`, or dispatch the workflow on `main`. |
| `Resource not accessible by integration` | Pages permissions missing | Confirm `contents: read`, `pages: write` and `id-token: write` on the **deploy** job; re-run. |
| Deploy job fails because Pages is not enabled | The repository setting was never switched on | Settings → Pages → Source: **GitHub Actions**, then re-run. The test/build job is independent and should still be green. |
| `npm ci` fails | Lockfile out of sync with `package.json` | Run `npm install` locally, commit `package-lock.json`. |
| Workflow warns an action is outdated | Action major version moved on | Bump the tag (`checkout`, `setup-node`, `upload-pages-artifact`, `deploy-pages`); the structure stays the same. For stricter supply-chain control, pin a commit SHA instead of a major tag and let Dependabot update it. |
| Site loads but the graph is empty | An experiment failed validation, or JavaScript is disabled | Check the browser console; the app shows a readable fatal error when startup fails. |

## Alternative: deploy from a branch

If Actions are unavailable, build locally and publish `dist/` to a `gh-pages`
branch, then set Pages → Source to that branch:

```bash
npm run build
npx gh-pages -d dist          # adds a dev dependency only if you keep using it
```

Add an empty `.nojekyll` file in that branch so Jekyll does not process the build.
The Actions route is preferred: it tests before publishing and needs no extra
dependency.

## Related

- [README](../README.md) — features and quick start.
- [implementation-roadmap.md](implementation-roadmap.md) — completed phases and evidence.
- [AGENTS.md](../AGENTS.md) — documentation upkeep rules.
