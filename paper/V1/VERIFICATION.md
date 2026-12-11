# Verification Report — PageRank Studio Paper

Date: 11 December 2026  
Repository: <https://github.com/RJCed/PageRank-Demo/>  
Inspected commit: `c35d2b48f1c9f7f9496a4c73fa49b03a1f66ecb1` (`c35d2b4`)  
Paper directory: `paper/`

## 1. Source inspection

The paper was written after inspecting the repository, not from the live site or
the README alone. The following were read or searched:

- `README.md`, `package.json`, `vite.config.js`, `vitest.config.js`
- `src/math/` (adjacency, transition, probability vector, matrix-vector
  multiplication, dangling policy, damped iteration, convergence, ranking,
  engine, run context)
- `src/domain/` (graph model and validation, experiment model and validation)
- `src/services/` (graph, PageRank and experiment services)
- `src/config/` (damping factor, tolerance, iteration limits, page limit)
- `src/ui/` and `src/visualization/` (display of matrices, vectors, iterations,
  controls, graph rendering)
- `src/data/experiments/baseline.json`,
  `src/data/experiments/modification-1.json`,
  `src/data/experiments/modification-2.json`
- `tests/unit/` (all seven test files)
- `docs/mathematical-foundations.md`, `docs/mathematical-conventions.md`,
  `docs/experiment-specification.md`, `docs/architecture.md`,
  `docs/testing-strategy.md`, `docs/data-models.md`, `docs/deployment.md`
- `docs/decisions/0001-technology-stack.md` and
  `docs/decisions/0002-dangling-page-policy.md`
- `.github/workflows/deploy-pages.yml`

The live application at <https://rjced.github.io/PageRank-Demo/> was opened in
Chrome DevTools, the baseline was run, and the screenshot in
`figures/pagerank-studio.png` was captured from that live page. No screenshot was
fabricated.

## 2. Commands executed

The repository checkout is on an exFAT mount, which cannot create the symlinks
required by `node_modules/.bin`. Installation and execution were therefore
performed in a copy at `/tmp/pr-verify`, as the project's `AGENTS.md` recommends.

| Command | Working directory | Result |
| --- | --- | --- |
| `npm install` | `/tmp/pr-verify` | Succeeded; dependencies installed |
| `npm ci` | `/tmp/pr-verify` | Succeeded from `package-lock.json` |
| `npm test` | `/tmp/pr-verify` | 7 test files passed, 111 tests passed |
| `npm run build` | `/tmp/pr-verify` | Succeeded; Vite 8.4.1, 82 modules transformed, `dist/` produced |
| `latexmk -pdf main.tex` | `paper/` | Succeeded; 6-page A4 PDF produced |

No application source code was modified. Only the new `paper/` directory was
added.

## 3. Paper checks

- **Main paper page count:** 5 pages (pages 1–5), excluding the appendix and
  references. This meets the 2–5 page requirement.
- **Total PDF page count:** 7 pages, A4 (210 × 297 mm).
- **Appendix and references:** the appendix begins on page 6 and the references
  on page 7; they are outside the main page count.
- **Formatting:** 12 pt body text, Times-compatible NewTX fonts (TeX Gyre
  Termes), 1.5 line spacing, 1-inch margins, A4.
- **LaTeX compilation:** `latexmk -pdf main.tex` exits successfully.
- **Citations:** 8 bibliography entries and 8 distinct citation keys; every entry
  is cited and every citation resolves. `main.log` contains no undefined
  citation or reference warnings.
- **Layout:** no overfull or underfull box warnings in the final run.
- **Tables:** Tables 1–2 fit the text width; both were checked visually in the
  compiled PDF.
- **Figure:** Figure 1 is the genuine live-application screenshot described above.
- **Placeholders:** only the author/course/instructor/institution/submission
  fields in the title block are placeholders, because those details are not
  available in the repository. They are bracketed in `main.tex` and documented in
  `README.md`.

### Length note

The paper was condensed to 5 pages of main content at 12 pt with 1.5 spacing and
1-inch margins. Times New Roman itself is not installed on this system, so the
paper uses the Times-compatible NewTX/TeX Gyre Termes family. Detailed test and
reproducibility material and the application screenshot are in the appendix, which
does not count toward the 2–5 page limit.

## 4. Numerical verification

The three shipped networks were loaded from `src/data/experiments/` and passed
through `computePageRank` with the paper's settings: `d = 0.85`, uniform
teleportation, uniform dangling policy, tolerance `1e-9`, iteration cap `100`.
The results were compared with the documented tables and the values used in the
paper.

| Configuration | Iterations | `convergedBy` | Final L1 change | Result |
| --- | ---: | --- | ---: | --- |
| Baseline | 47 | `tolerance` | `8.096 × 10^-10` | Scores and ranking match Table 1 |
| Experiment 1 (add Home→Support) | 28 | `tolerance` | `7.126 × 10^-10` | Scores and ranking match Table 2 |
| Experiment 2 (remove Home→Docs) | 75 | `tolerance` | `7.828 × 10^-10` | Scores and ranking match Table 2 |

All three final score vectors sum to `1.000000000000` within floating-point
precision. No run stopped at the iteration cap.

The manual three-page example was checked against the engine: starting from
`r0 = (1/3, 1/3, 1/3)`, the first two vectors are exactly
`(0.33333, 0.19167, 0.47500)` and `(0.45375, 0.19167, 0.35458)`, matching
equations (9) and the following sentence of the paper.

## 5. Discrepancy found during inspection

`README.md` states that duplicate and self-links are rejected. The implementation
rejects duplicate links (`ERR_DUPLICATE_EDGE`), but the graph model and
`addHyperlink` service accept a self-link; a two-page test graph accepted
`a → a` in inspection. No shipped experiment contains a self-link. The paper
reports the implementation behavior and records the discrepancy in a footnote,
rather than repeating the outdated README claim.

## 6. Not verified / unavailable

- **Automated browser or end-to-end UI tests:** the repository has none. The 111
  tests are unit-level; the paper says so explicitly.
- **Real-world search-engine behavior:** outside the project's scope. The
  experiments are deterministic educational networks, not traffic measurements.
- **Formal eigenvalue or convergence proof:** not implemented and not claimed.
- **Author/course/instructor/institution/submission date:** not present in the
  repository; left as placeholders.

## 7. Deliverables

```text
paper/main.tex
paper/references.bib
paper/main.pdf
paper/figures/pagerank-studio.png
paper/README.md
paper/VERIFICATION.md
```
