# PageRank Studio — Academic Project Paper (V3, revised)

Revised LaTeX source for *PageRank Studio: An Interactive Demonstration of the
PageRank Algorithm*. `paper/V1/` holds the untouched original; this `V3/` folder
holds the revision described in `REVISION.md` and verified in `VERIFICATION.md`.

## Contents

```text
paper/V3/
├── main.tex                 # complete revised paper source
├── references.bib           # bibliography (BibTeX, 8 entries, all cited)
├── main.pdf                 # compiled paper (7 pages: 5 main + appendix + refs)
├── PageRank-Studio-V3.docx  # editable copy (Times New Roman 12 pt, 1.5 spacing)
├── figures/
│   ├── pagerank-studio.png  # original app screenshot
│   ├── pagerank-graph.png   # cropped graph close-up used as Figure 2
│   └── figure1-chart.png    # Figure 1 chart raster (used only by the DOCX)
├── REVISION.md              # short revision report
├── VERIFICATION.md          # verification report (page counts, checks)
├── COMPLIANCE.md            # guide/rubric checklist + items to confirm
├── README.md                # this file
└── preview/                 # PNG previews of every page
```

## Build

Requires TeX Live with `latexmk`, `xelatex`, `bibtex`, and the packages used by
`main.tex` (`fontspec`, `unicode-math`, `amsmath`, `setspace`, `geometry`,
`booktabs`, `graphicx`, `float`, `caption`, `microtype`, `xcolor`, `pgfplots`,
`enumitem`, `titlesec`, `hyperref`). Because `fontspec` is used, the engine is
XeLaTeX.

From this directory:

```bash
latexmk -xelatex -pdf main.tex
```

(The workbench helper `compile_latex.sh main.tex --use-latexmk` auto-detects
`fontspec` and picks XeLaTeX automatically.) Manual alternative:

```bash
xelatex main.tex
bibtex main
xelatex main.tex
xelatex main.tex
```

Clean auxiliary files while keeping the PDF: `latexmk -c`.

## Page budget

The compiled `main.pdf` is A4, 7 pages total: **5 pages of main content**
(Sections 1–7, the instructor's 2–5 page limit), then Appendix A on page 6 and
References on page 7, which do not count toward the limit.

## Editable Word copy (DOCX)

`PageRank-Studio-V3.docx` is generated from the same source with Pandoc 3.14 and
then post-processed, so its text, numbers, tables and captions match `main.pdf`:

- Times New Roman 12 pt, 1.5 spacing, A4, 1-inch margins; headings numbered
  (`2.3`, `5`, …) so in-text section references resolve.
- Equations are native Word equations (OMML), not images: 130 of them, including
  the `cases` definitions, both matrices and the `L1` convergence formula. The six
  displays are numbered `(1)`–`(6)` on the right margin, as in the PDF, and eq. (3)
  keeps its box, drawn as a bordered one-cell table (a paragraph border makes the
  formula shrink in some converters).
- The three tables are real Word tables with fixed column widths.
- The two figures are raster images (`figures/figure1-chart.png`, rendered from
  the same PGFPlots code, and `figures/pagerank-graph.png`).
- Citations are flattened to the same numbers and the same bracket order as the
  PDF (`[1, 5]`, `[5, 3]`, `[2, 7, 8]`), and the eight references are typed out
  under **References** with a hanging indent.
- Verbatim build commands use Courier New, left-aligned.

Pagination differs from the PDF (Word reflows text, so the DOCX runs to about
eight pages); `main.pdf` remains the submitted artifact. Regenerate with Pandoc
from `main.tex`, replacing the `tikzpicture` with
`figures/figure1-chart.png` and applying the same styles.

## Formatting (as requested)

- **Times New Roman look, 12 pt, 1.5 line spacing**, A4, 0.76-inch margins.
- Microsoft Times New Roman is not installed on this Linux system, so the paper
  uses **Liberation Serif** (metrically identical to Times New Roman) for text and
  **TeX Gyre Termes Math** for mathematics, via XeLaTeX/`fontspec`+`unicode-math`.
  On a machine with Times New Roman installed, replace the two `\set...font` lines
  in the preamble with `\setmainfont{Times New Roman}` and
  `\setmathfont{Times New Roman Math}`; metrics are the same, so pagination is
  unchanged.
- 1.5 spacing is set with `\setstretch{1.5}`; display-math and float skips and
  heading spacing are tightened so the required content still fits five main
  pages at 12 pt/1.5 without shrinking the font.
- Numbered sections, `booktabs` tables, a PGFPlots grouped bar chart
  (Figure 1, exact experimental values), and the app screenshot (Figure 2,
  appendix). Plain-style numbered references.
- The comparative chart is generated directly in LaTeX (PGFPlots), so no external
  chart file is needed to reproduce the PDF.

## Author information

The title block lists the authors and course details:

- Arjay Cedigo, Carl Saplan, Ezekiel Higa, Marc Dave Amorio, Michael Mongas
- 1-BSCS, CMSC 56
- Instructor: Ma'am Giovanna Fae Oguis — University of the Philippines Mindanao
- Submission date: December 14, 2026

## Figure provenance

`figures/pagerank-studio.png` is a real screenshot captured on 11 December 2026
from the live deployment at <https://rjced.github.io/PageRank-Demo/> after running
the baseline network. No screenshot was fabricated.

## Project links

- Repository: <https://github.com/RJCed/PageRank-Demo/>
- Live application: <https://rjced.github.io/PageRank-Demo/>

## Scope

Only the paper was revised in this version (plus a one-line clarification of the
project README's self-link claim). The application source code was not modified.
All numerical claims were recomputed from the repository source; see
`VERIFICATION.md`.
