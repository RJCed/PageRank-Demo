# Compliance Checklist — CMSC 56 Final Group Project (V3)

Paper: *PageRank Studio: An Interactive Demonstration of the PageRank Algorithm*
Compiled: `main.pdf` (7 pages: main content pp. 1–5, Appendix A p. 6, References p. 7)

## A. Required project-brief content

| # | Guide requirement | Where | Status |
|---|---|---|---|
| 1 | Problem statement and application | Section 1 | Satisfied |
| 2 | Mathematical foundations and model | Section 2 (2.1–2.4) | Satisfied |
| 3 | At least one complete manual numerical example | Section 3 (3-page network, 40 iterations) | Satisfied |
| 4 | Working prototype and experiments | Sections 4–5 (3 experiments) | Satisfied |
| 5 | Interpretation, assumptions, limitations | Section 6 | Satisfied |
| 6 | References and AI-assistance disclosure | References + Appendix A | Satisfied (8 refs; disclosure present) |
| 7 | Brief 2–5 pages, excluding references/appendices | pp. 1–5 | Satisfied (5 pages) |

## B. Assessment rubric

| Criterion (points) | Evidence | Status |
|---|---|---|
| Mathematical understanding (30) | Column-source adjacency/transition; damping; uniform dangling repair; L1 test; worked example; verified with the engine | Satisfied |
| Modeling and application (20) | Directed graph, adjacency matrix, transition matrix, probability vector; justification of operations | Satisfied |
| Computational implementation (20) | Vanilla JS ES modules, Vite, D3, Vitest; engine/UI separation; 111 unit tests in 7 files; production build; commands documented | Satisfied (unit-level only, stated) |
| Experimentation and analysis (15) | Baseline + add Home→Support + remove Home→Docs; scores, ranks, iteration counts, comparative chart | Satisfied |
| Communication (10) | Seven-section organization; numbered equations; booktabs tables; grouped bar chart; readable appendix | Satisfied |
| Individual contribution (5) | No per-author contribution statement in the paper | **Not satisfied — action required** |

## C. Items requiring group confirmation (not changed automatically)

1. **Group number.** Title block shows the placeholder `Group [Group Number]`.
   Replace it with the official number before submission.
2. **Group composition.** The paper lists five authors (Arjay Cedigo, Carl Saplan,
   Ezekiel Higa, Marc Dave Amorio, Michael Mongas); the guide describes groups of
   four. The composition was **not** changed — verify with the instructor.
3. **Individual contribution statement (5 pts).** Not present and not fabricated.
   Add a short per-author statement before submission (a `% TODO` note is in
   `main.tex`).
4. **Instructor guide PDF.** `CMSC56-FinalExam-GroupProject-Portfolio-Guide.pdf` was
   not found in the repository. This checklist is based on the requirements and
   rubric summarized in the task brief; confirm against the official PDF if it has
   additional constraints.

## D. Verification summary

- Main content: 5 pages (Conclusion ends p. 5); Appendix A p. 6; References p. 7.
- `latexmk` (XeLaTeX + BibTeX): 0 errors, 0 overfull boxes; 8/8 citations resolve.
- All numerical results recomputed from `src/` (baseline 47, Exp1 28, Exp2 75;
  manual example 40 iterations → A 0.387790, B 0.214811, C 0.397400).
- Two independent agents reviewed V3 (layout and content); A–D all PASS and the
  review findings were fixed (chart ticks, Figure 2 crop/citation, version pointer,
  redundant sentence, terminology).
