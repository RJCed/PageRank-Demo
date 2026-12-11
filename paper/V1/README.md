# PageRank Studio — Academic Project Paper

LaTeX source for the paper *PageRank Studio: An Interactive Demonstration of the
PageRank Algorithm*.

## Contents

```text
paper/
├── main.tex                 # complete paper source
├── references.bib           # verified bibliography (BibTeX)
├── main.pdf                 # compiled paper
├── figures/
│   └── pagerank-studio.png  # screenshot of the live application
├── README.md                # this file
└── VERIFICATION.md          # verification report for the paper
```

## Build

Requirements: a TeX Live installation with `latexmk`, `pdflatex`, `bibtex`, and
the standard packages used by `main.tex` (`geometry`, `amsmath`, `newtxtext`,
`newtxmath`, `setspace`, `booktabs`, `graphicx`, `caption`, `microtype`,
`enumitem`, `xcolor`, `hyperref`).

From this directory:

```bash
latexmk -pdf main.tex
```

`latexmk` runs `pdflatex` and BibTeX as many times as needed. To compile manually:

```bash
pdflatex main.tex
bibtex main
pdflatex main.tex
pdflatex main.tex
```

Clean auxiliary files while keeping the PDF:

```bash
latexmk -c
```

The result is `main.pdf` (A4, 7 pages: 5 pages of main content, then the
appendix and references).

## Formatting

The paper uses the requested standard academic format:

- 12 pt body text;
- Times-compatible NewTX fonts (`newtxtext`, `newtxmath`, based on TeX Gyre
  Termes), the standard LaTeX substitute for Times New Roman;
- 1.5 line spacing (`setspace`);
- 1-inch margins on A4 paper;
- numbered sections, 1.5-spaced references, and page numbers.

Actual Times New Roman is not installed on this system, so the paper uses the
Times-compatible NewTX family. If the exact system font is required, install
Times New Roman and compile with XeLaTeX/LuaLaTeX plus `fontspec`.

> **Length note:** the main paper is 5 pages at 12 pt with 1.5 spacing and 1-inch
> margins, meeting the 2–5 page requirement. The appendix and references follow on
> pages 6–7.

## Author information

The author block deliberately uses placeholders because the repository does not
contain verified student, course, instructor, institution or submission details:

```latex
[Author Name]
[Course and Section]
[Instructor] [Institution]
[Submission Date]
```

Replace those bracketed fields in `main.tex` before submission.

## Figure provenance

`figures/pagerank-studio.png` is a real screenshot captured on 11 December 2026
from the live deployment at <https://rjced.github.io/PageRank-Demo/>. The page was
opened, the baseline network was run, and the screenshot was cropped to the
network editor. No screenshot was fabricated or reconstructed.

## Project links

- Repository: <https://github.com/RJCed/PageRank-Demo/>
- Live application: <https://rjced.github.io/PageRank-Demo/>

## Scope

This directory contains only the paper. The application source code was not
modified. Project-specific claims, experiment values and test results were
checked against the repository and actual execution; see `VERIFICATION.md`.
