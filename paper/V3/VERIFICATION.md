# Verification Report — PageRank Studio Paper (V3)

Date: 11 December 2026
Repository: <https://github.com/RJCed/PageRank-Demo/>
Base commit inspected: `66b07f4` (paper first verified at `c35d2b4`)
Paper directory: `paper/V3/` (V1 in `paper/V1/` is the untouched original)

## Page counts (compiled PDF, A4)

| Part | Pages | Page numbers |
| --- | ---: | --- |
| Main content (Sections 1–7) | **5** | 1–5 |
| Appendix A | 1 | 6 |
| References | 1 | 7 |
| **Total** | **7** | |

Main paper is within the 2–5 page limit; appendix and references are excluded.
Verified by locating "Reproducibility and Verification Notes" (Appendix A) on
page 6 and the "References" list on page 7 of the compiled PDF; the
Conclusion ends on page 5. (The appendix screenshot, Figure 2, floats to
page 7 above the references.)

## Formatting (as requested)

- 12 pt body, A4, **1.5 line spacing** (`\setstretch{1.5}`), 0.76-inch margins.
- Times New Roman is not installed on this system, so text is set in
  **Liberation Serif** (metrically identical to Times New Roman) and math in
  **TeX Gyre Termes Math**, via XeLaTeX (`fontspec` + `unicode-math`). Embedded
  fonts confirmed with `pdffonts` (LiberationSerif Regular/Bold/Italic +
  TeXGyreTermesMath). On a machine with Times New Roman, swap the two
  `\set...font` lines for Times New Roman; pagination is unchanged.
- Display-math/float/heading skips are tightened so the required content fits
  five main pages at 12 pt/1.5 without shrinking the font.

## LaTeX compilation

- `latexmk -xelatex -pdf main.tex` (XeLaTeX + BibTeX) succeeds; the workbench
  `compile_latex.sh main.tex --use-latexmk` auto-detects `fontspec` → XeLaTeX
  and also succeeds.
- 0 errors (`grep -c '^!' main.log` = 0); 0 overfull/underfull box warnings.
- No undefined reference or citation warnings; all 8 bibliography entries are
  cited and resolve.
- Rendered pages inspected as PNG previews: title/abstract/intro (p1), math
  foundations (p2), worked example + prototype (p3), experiments + tables (p4),
  comparative bar chart + iteration table + interpretation + conclusion (p5),
  appendix + screenshot (p6), references (p7). No clipped or overlapping content.

## Mathematical verification (recomputed from source, not copied)

The engine (`src/math/pagerank/pagerank-engine.js`) was run with Node against the
shipped experiment JSON with `d=0.85`, tolerance `1e-9`, cap `100`, uniform
dangling policy:

- Baseline: 47 iterations, `convergedBy="tolerance"`, final L1 `8.096e-10`,
  scores Home 0.330888, Blog 0.203254, Docs 0.155573, About 0.137135,
  Support 0.129766, Store 0.043384 — match Table 1.
- Experiment 1 (add Home→Support): 28 iterations, final L1 `7.126e-10`; Support
  0.195203 (rank 2), etc. — match Table 2.
- Experiment 2 (remove Home→Docs): 75 iterations, final L1 `7.828e-10`; Docs
  0.063317 (rank 5), etc. — match Table 2.
- Every final score vector sums to 1 within floating-point precision.
- Manual example: `r^(1) = (0.33333, 0.19167, 0.47500)`,
  `r^(2) = (0.45375, 0.19167, 0.35458)` — match equations (8) and the next
  sentence. Matrix orientation and column sums (each column of M sums to 1)
  verified.
- Stopping criterion is inclusive `<=` in `src/math/pagerank/convergence.js`,
  matching the paper's `<= 10^-9`.
- The comparative chart (Figure 1) uses exactly the values in the tables.

## Experimental verification

- Original ten baseline links confirmed in `src/data/experiments/baseline.json`.
- Modification 1 adds Home→Support; modification 2 removes Home→Docs — confirmed
  in the JSON files.
- All scores, ranks and iteration counts above were produced by the engine and
  match the paper.

## Test suite and build

Run from a symlink-capable copy (the checkout is on exFAT, which rejects
`node_modules/.bin` symlinks): `npm test` → 7 test files, 111 tests passed;
`npm run build` → Vite production build, 82 modules transformed.

## Self-link behavior (investigated, not guessed)

- Editor UI (`src/app/app-controller.js`, `connectNodes`) refuses a self-link with
  "A page cannot link to itself"; duplicate links → `ERR_DUPLICATE_EDGE`.
- Graph model and service layer accept self-links (validation only rejects
  duplicate edges; a self-link counts as an outgoing link, so a self-only page is
  not dangling). No shipped experiment contains a self-link.
- The project README line has been clarified to state both layers accurately.

## Not verified / unavailable (disclosed)

- No automated browser or end-to-end/DOM tests exist; the 111 tests are
  unit-level, so drag-and-drop interaction is not automatically tested.
- Microsoft Times New Roman font file is not installed; Liberation Serif
  (metric-compatible) is used instead. Swap in Times New Roman on a system that
  has it; pagination is unchanged because the metrics match.
- Author block is filled with the author-supplied details (Arjay Cedigo, Carl
  Saplan, Ezekiel Higa, Marc Dave Amorio, Michael Mongas; 1-BSCS, CMSC 56;
  Ma'am Giovanna Fae Oguis, University of the Philippines Mindanao; December 14,
  2026). These come from the authors, not from the repository.
- No eigenvalue/convergence proof is implemented or claimed.

## Independent review (two agents)

Two independent reviewers were run against this version (read-only):

- **Layout reviewer** (per-page critique of the rendered PDF): found and we fixed
  the author block rendering at two different sizes (now one uniform, centered
  size), the chart legend overlapping the Support/Store bars (legend now placed
  outside the plot area), the appendix figure floating into the references (now
  inside Appendix A with a page break before the references), plus caption
  widths, in-text float citations, and URL line breaks (`xurl`).
- **Content reviewer** (mathematics and claims checked against `src/` and
  `docs/`, engine re-run): confirmed every matrix entry, score, rank, iteration
  count and the manual-example vectors match the implementation. We added its
  highest-value fixes: the worked-example note that the lead changes again and the
  network settles at C≻A≻B (0.3974, 0.3878, 0.2148) after 40 iterations; a
  one-line contraction argument (‖Mx‖₁ ≤ ‖x‖₁ ⇒ ‖rᵏ⁺¹−rᵏ‖₁ ≤ d‖rᵏ−rᵏ⁻¹‖₁) that
  explains convergence without eigenvalues; the Support score decomposition
  (0.0864 link + 0.0184 dangling + 0.0250 teleport); and clarification that
  damping is distinct from the dead-end repair.

Accepted trade-offs (disclosed): the boxed damping equation sits at the foot of
p2 with its continuation on p3 (kept to preserve the 5-page limit), and the
references page is partly blank (normal for a short list on its own page).

## Deliverables in `paper/V3/`

```text
paper/V3/
├── main.tex            # complete revised LaTeX source
├── references.bib      # bibliography (8 entries, all cited)
├── main.pdf            # compiled final PDF (7 pages)
├── figures/pagerank-studio.png  # app screenshot (appendix)
├── REVISION.md         # short revision report
├── VERIFICATION.md     # this report
├── README.md           # build/structure notes for this version
└── preview/            # PNG previews of each page
```

## V3 verification (this revision)

Two independent agents reviewed V3 (read-only): a layout verifier and a
content/linear-algebra verifier, both against `main.pdf` and `src/`.

- Content: **A, B, C, D all PASS**. Manual example recomputed to
  (0.387790, 0.214811, 0.397400) in 40 iterations; baseline 47 / Home 0.330888 ...
  Store 0.043384; Exp1 28 / Support 0.195203; Exp2 75 / Docs 0.063317; all 8
  references cited; AI disclosure present; authors unchanged.
- Layout: main content 5 pages, appendix p6, references p7; title block centered at
  one uniform size; tables/figures present; no orphan/widow.
- Fixes applied after the review: Figure 1 y-axis ticks reduced to 0/0.2/0.4
  (labels no longer collide); Figure 2 cropped to a legible graph close-up and
  cited; `paper/V2/` pointer corrected to `paper/V3/`; redundant lead-change
  sentence removed; "dead ends" unified to "dangling pages".
- `latexmk` (XeLaTeX + BibTeX): 0 errors, 0 overfull boxes.

### Group decisions and remaining notes

1. **Group number:** omitted from the title block at the group's request.
2. **Group composition:** five authors is confirmed acceptable; composition unchanged.
3. **Individual contribution statement:** the group will provide it in a separate file.
4. **Instructor guide PDF:** `CMSC56-FinalExam-GroupProject-Portfolio-Guide.pdf` was
   not found in the repository; this verification uses the requirements summarized
   in the task brief.

### Editable Word copy (`PageRank-Studio-V3.docx`)

Built with Pandoc 3.14 from `main.tex` and post-processed; audited independently by
two reviewers (content and layout) over four passes until both approved.

- **Structure:** 7 pages (matches `main.pdf`), A4, 1-inch margins, Times New Roman
  12 pt, 1.5 spacing, justified, 1 em first-line indent.
- **Content parity:** no sentence added, removed or altered except the appendix
  heading label, which reads `Appendix A: …` where the PDF runs a lettered `A`.
  All prose, all ~50 numbers and all eight references match the PDF textually.
- **Equations:** 130 native Word equations (OMML). The six displays carry
  right-aligned numbers `(1)`–`(6)`; eq. (3) keeps its box as a bordered one-cell
  table because a paragraph border made the formula shrink in LibreOffice.
- **Tables:** three real Word tables, fixed column widths, bold header rows, top and
  bottom rules; Table 2 keeps the grouped `Experiment 1` / `Experiment 2` header
  (`gridSpan` + `vMerge`). No cell wraps or clips.
- **Figures:** Figure 1 is a raster of the same PGFPlots code at 261 ppi; Figure 2 is
  the same PNG as in the PDF, centred, at 315 ppi.
- **Citations:** flattened to the same numbers and bracket order as the PDF
  (`[1, 5]`, `[5, 3]`, `[2, 7, 8]`), eight references with a hanging indent.
- **Rendering caveat:** verification used LibreOffice's OMML import. Word may render
  math kerning slightly differently; a visual pass over pages 1–3 in Word is advised
  before submission. `main.pdf` remains the submitted artifact.
