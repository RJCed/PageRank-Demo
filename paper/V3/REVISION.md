# Revision Report — PageRank Studio Paper (V3)

This is the revised paper (V3). V1 in `paper/V1/` is the untouched original. The
revision keeps the existing mathematical model, implementation, experiments and
project identity, and improves correctness, clarity, structure and
presentation per the CMSC 56 brief.

## Most important changes

1. **Structure reset to the required 7-section main paper.** Introduction and
   Problem Statement → Mathematical Foundations and Model → Manual Worked
   Example → Prototype and Implementation → Experiments and Results →
   Interpretation and Limitations → Conclusion, followed by Appendix A and
   References. Main content is exactly 5 pages (appendix and references follow).

2. **Teachable math explanations (Section 4).** Every concept now says what it
   means in plain language, why PageRank needs it, the formula, the terms, and a
   small numeric intuition: directed graph, adjacency matrix (column-source
   convention stated explicitly), transition matrix with `M_ij = 1/outdeg(j)`
   and the "Home splits its score among 3 pages → PR(Home)/3 each" example,
   column-stochastic columns summing to 1, the probability vector, dangling
   pages (uniform redistribution, kept distinct from damping), damped
   PageRank `r^(k+1) = d M r^(k) + (1-d) v` with `d = 0.85` and the 85%/15%
   random-surfer picture, and iteration/convergence via the L1 distance with
   tolerance `10^-9`.

3. **Stopping inequality made consistent.** The implementation uses an
   inclusive `<=` test (`hasConverged`), so the paper now uses
   `||r^(k+1)-r^(k)||_1 <= 10^-9` everywhere (the old conclusion used `<`).

4. **Manual worked example preserved and explained.** The three-page network,
   adjacency/transition matrices, `r^(0)`, `Mr^(0) = (1/3, 1/6, 1/2)`,
   `r^(1) = (0.33333, 0.19167, 0.47500)`, `r^(2) = (0.45375, 0.19167, 0.35458)`
   are all re-verified against the engine, with added explanation of why C leads
   after one step, why A overtakes after two, how score flows through links,
   and why two iterations are not convergence.

5. **New comparative grouped bar chart (required).** A PGFPlots grouped bar
   chart in Experiments and Results plots all six pages across Baseline,
   Add Home→Support and Remove Home→Docs using the exact converged scores, with
   title, labeled axes and a readable legend. The original app screenshot is kept
   in the appendix.

6. **Experiments preserved with exact values**, plus an iteration-count table
   (47 / 28 / 75) and explanations of why Support moves 5→2 and Docs 3→5.

7. **Implementation section kept accurate:** vanilla JS ES modules, Vite, D3,
   Vitest; engine/UI separation rationale; 111 unit tests in 7 files; successful
   build; explicitly no automated browser/end-to-end tests.

8. **Self-link discrepancy resolved and documented.** The editor refuses
   self-links, but the graph model and service layer accept them (only duplicate
   edges are rejected). The project README line is clarified to state both
   layers, and Appendix A explains the precise behavior.

9. **References kept** (8 real, cited entries, plain style); an AI-assistance
   disclosure is added in Appendix A.

10. **Layout/formatting per request:** 12 pt, A4, **1.5 line spacing**, 0.76-inch
    margins, Times New Roman look via **Liberation Serif** (metrically identical
    to Times New Roman; not installed here) + TeX Gyre Termes Math, compiled
    with XeLaTeX. `booktabs` tables, a PGFPlots grouped bar chart (exact values),
    and the app screenshot in the appendix. Display-math/float/heading spacing is
    tightened so the required content still fits **5 main pages** at 12 pt/1.5
    without shrinking the font; appendix and references follow on pages 6–7.

## V3 changes (this revision)

Targeted proofreading pass; structure, mathematics, experiments and references preserved.

- **A (damping vs dangling).** Section 2.4 now states that damping gives a positive
  baseline through random teleportation and prevents trapping in isolated
  groups/cycles, while dangling pages are handled separately by uniform
  redistribution (Section 2.3).
- **B (manual example ranking).** Section 3 now lists PR(A)=0.3878, PR(B)=0.2148,
  PR(C)=0.3974 and states the final ranking C > A > B; the lead is noted to change
  several times before convergence at 40 iterations.
- **C (why linear algebra).** Section 6 adds that ordinary loops could compute
  PageRank, but matrices/vectors represent the network compactly and one
  matrix-vector product updates all scores at once.
- **D (Experiment 1).** Section 5 now says Support gains an incoming link from Home
  but still has no outgoing links, so it remains dangling and its probability is
  still redistributed uniformly; 5->2, 0.129766->0.195203.
- **Title block:** added the clear placeholder `Group [Group Number]` (to be filled
  before submission); authors unchanged.
- **Figure 2:** replaced the tiny full-app screenshot with a cropped, legible
  close-up of the six-page baseline graph; it is now cited in Appendix A.
- **Figure 1:** y-axis reduced to ticks 0/0.2/0.4 so labels no longer collide.
- **Wording:** removed a redundant lead-change sentence, unified "dangling pages"
  terminology, and corrected the version pointer to `paper/V3/`.
- **Page budget:** main content still 5 pages; appendix p6; references p7.

## V3.1 minor adjustments

- Removed the `Group [Group Number]` line (group decision) and the two TODO comments.
- Enlarged Figure 1 to height 3.0cm and restored y-axis ticks 0/0.1/0.2/0.3/0.4;
  main content still fits 5 pages.
- Added `PageRank-Studio-V3.docx`, an editable Times New Roman 12 pt / 1.5-spaced
  copy for Word or Google Docs. It embeds both figures and uses numeric citations;
  its pagination differs from the PDF because Word reflows the text.
