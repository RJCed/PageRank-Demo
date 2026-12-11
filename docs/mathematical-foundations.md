# Mathematical foundations

A beginner-friendly explanation of what the application will demonstrate. It is
not a proof and contains no algorithm code. For the exact, binding conventions see
[mathematical-conventions.md](mathematical-conventions.md).

## 1. Webpages as a directed graph

Imagine three small webpages:

- **A** links to B and to C
- **B** links to C
- **C** links to A

A link has a direction: A → B is not B → A. That is exactly a *directed graph*:
pages are nodes, hyperlinks are arrows. The drawing below is the whole network;
everything else in PageRank is bookkeeping about this drawing.

```
      ┌───┐        ┌───┐
      │ A │ ─────► │ B │
      └───┘        └───┘
        │  ▲         │
        │  │         │
        ▼  │         ▼
      ┌───┐        ┌───┐
      │ C │ ◄──────┘   │
      └───┘            │
        ▲              │
        └──────────────┘
```

(ASCII diagrams are approximate; the application draws it properly with D3.)

Outgoing links per page: A has 2, B has 1, C has 1. No page is dangling here —
that matters later.

## 2. The adjacency matrix: links as 0s and 1s

Fix an order of the pages: A, B, C → indices 0, 1, 2. The adjacency matrix `A`
records, for every pair, whether a link exists:

```
A[i][j] = 1   if j links to i
A[i][j] = 0   otherwise
```

For our network:

```
        from A  from B  from C
to A   [   0       0       1   ]   C links to A
to B   [   1       0       0   ]   A links to B
to C   [   1       1       0   ]   A and B link to C
```

The matrix is read **column by column**: column A says "who does A point at?"
(A points at B and C, which is why column A has 1s in rows B and C). The first
index is the row (destination), the second is the column (origin). Getting this
backwards is the single most common mistake in this project, so the convention is
repeated in every module.

The adjacency matrix only says *yes or no*. It says nothing yet about probability.

## 3. The transition matrix: links as probabilities

A random surfer on page A picks one of A's two links with equal probability. So
each link carries probability 1/2. In matrix form, divide each column of `A` by
the number of outgoing links of that column's page:

```
        from A  from B  from C
to A   [  0       0       1   ]
to B   [  0.5     0       0   ]
to C   [  0.5     1       0   ]
```

Column A sums to 1, column B sums to 1, column C sums to 1. This is what
**column-stochastic** means, and it is the property the rest of the mathematics
relies on:

> if you are somewhere with probability 1, and you take one random step, you are
> still somewhere with probability 1.

Column sums must be 1. Row sums need not be.

## 4. Probability vectors: where the surfer probably is

A probability vector `r` stores one number per page: the probability that the
surfer is on that page. It is a **column vector**:

```
      [ r_A ]
r  =  [ r_B ]
      [ r_C ]
```

Valid probability vectors have non-negative entries summing to 1. The starting
point is uniform, because nothing is known yet:

```
         [ 1/3 ]
r(0)  =  [ 1/3 ]
         [ 1/3 ]
```

## 5. One step: matrix × vector

`M · r` answers: after one random click, where can the surfer be?

```
(M · r)(i) = Σ over all pages j of  M[i][j] · r[j]
```

For `r(0)`:

```
to A: 0·1/3   + 0·1/3 + 1·1/3   = 1/3
to B: 0.5·1/3 + 0·1/3 + 0·1/3   = 1/6
to C: 0.5·1/3 + 1·1/3 + 0·1/3   = 1/2
```

Notice the sum: 1/3 + 1/6 + 1/2 = 1. Probability is conserved, because every
column of `M` summed to 1. That is the whole reason the column-sum invariant is
enforced everywhere.

So after one click: A 1/3, B 1/6, C 1/2. C is the most likely because two pages
point at it, and A's votes are split between B and C.

## 6. Damping: the random surfer gets bored

The pure process above has two flaws:

1. A surfer who lands on a page with no outgoing links has nowhere to go.
2. Link-following alone lets a small clique keep probability to itself forever.

PageRank adds a second behaviour: with probability `1 − d` the surfer teleports to
a page chosen from a fixed distribution `v` (here: uniformly at random), instead of
following a link. With `d = 0.85`:

```
r(k+1) = 0.85 · M · r(k) + 0.15 · v
```

`d` is the **damping factor**. Larger `d` means "trust the link structure more";
smaller `d` means "spread probability around more".

Continuing the example with `v = [1/3, 1/3, 1/3]`:

```
0.85 · [ 1/3, 1/6, 1/2 ] = [ 0.28333, 0.14167, 0.425  ]
0.15 · [ 1/3, 1/3, 1/3 ] = [ 0.05,    0.05,    0.05   ]
                       r(1) = [ 0.33333, 0.19167, 0.475  ]
```

One more iteration:

```
M · r(1)                     = [ 0.475,   0.16667, 0.35833 ]
0.85 · that                  = [ 0.40375, 0.14167, 0.30458 ]
+ 0.15 · v                   = [ 0.05,    0.05,    0.05    ]
                       r(2) = [ 0.45375, 0.19167, 0.35458 ]
```

The ranking is now A (0.454) > C (0.355) > B (0.192). A gained because C links to
it and C now carries a lot of probability; B lost because A's vote is diluted
across two links.

Keep iterating and the numbers stop changing: that is the **fixed point**, and it
is what the interface calls the PageRank scores.

## 7. Dangling pages

Suppose B had no outgoing links at all:

```
A ──► B          B is a dead end
A ──► C
C ──► A
```

Column B of the transition matrix would be all zeros — it sums to 0, not 1. The
surfer who reaches B disappears, and on every iteration the vector's sum drops
below 1. The invariant breaks, and "probability of being on a page" stops meaning
anything.

There are two standard repairs that actually differ here:

| Repair | Column B becomes | Intuition |
| --- | --- | --- |
| Uniform redistribution | `[1/3, 1/3, 1/3]` | A dead end behaves like a page linking everywhere. |
| Self-link | `[0, 1, 0]` | The surfer is stuck on B forever. |

A third textbook repair -- replacing the column with the teleportation vector `v`
-- would be identical to uniform redistribution here, because `v` is `[1/3, 1/3,
1/3]`. It is only a separate strategy when `v` is non-uniform.

**This project uses uniform redistribution.** The choice changes published
rankings, so it is recorded as
[ADR 0002](decisions/0002-dangling-page-policy.md). The engine also supports the
self-link repair for tests, but the application always passes `uniform`
explicitly, and the interface shows the raw column next to the repaired one.

## 8. Iteration and convergence

PageRank is computed by repeating the same step until the vector stops moving:

- **Fixed limit:** stop after, say, 100 iterations. Simple and predictable, but
  you cannot tell whether the answer is settled.
- **Tolerance:** stop when the change between two vectors is small:

  ```
  || r(k+1) − r(k) ||₁ = Σ |r(k+1)[i] − r(k)[i]|  ≤  tolerance
  ```

  With the example above, the L1 distance between `r(1)` and `r(2)` is
  `|0.33333−0.45375| + |0.19167−0.19167| + |0.475−0.35458| ≈ 0.2408`, far above a
  typical tolerance of `1e-9`. Dozens of iterations are normal for a small graph.

The application supports both, because comparing them is instructive: a fixed
limit may stop before the vector is stable, and the interface can show that.

No eigenvalues, no proof of convergence: the assignment only needs the observed
behaviour.

## 9. Ranking

Sorting the final vector gives the ranking, largest first. Ties are broken by page
id so the result is reproducible. The interesting part for the assignment is not
the number itself but the *movement*: add one link, run again, and see which pages
swap places, and after how many iterations the new order appears.

For the shipped six-page baseline, the engine converges after 47 iterations at
`d = 0.85`, tolerance `1e-9`:

| Page | Score |
| --- | --- |
| Home | 0.330888 |
| Blog | 0.203254 |
| Docs | 0.155573 |
| About | 0.137135 |
| Support | 0.129766 |
| Store | 0.043384 |

Support is dangling, yet it ranks fifth because every page redistributes some
probability to it. After adding `Home → Support`, Support moves to second place
and the run converges in 28 iterations. Removing `Home → Docs` moves Docs from
third to fifth and takes 75 iterations. The full comparison is in
[experiment-specification.md](experiment-specification.md).

## 10. What the application visualises

| Idea | View in the app |
| --- | --- |
| Pages and links | Interactive directed graph, with score-scaled circles and arrowheads |
| Adjacency and transition matrices | Read-only tables with page indices matching the column convention |
| Probability vector | Score per node and a ranked list, updated after every run or step |
| One iteration | Step control showing the new vector, the L1 change and the iteration number |
| Convergence | Line chart of the recorded L1 distances |
| Experiments | Baseline versus two modifications, with score and rank deltas |
| Dangling pages | The raw and resolved columns, with the uniform policy named |
| The whole algorithm | The collapsed "How PageRank works" section: the nine steps of this document in order, each ending with the current network's own values |

All of these views are implemented. The three shipped networks are described in
[experiment-specification.md](experiment-specification.md), including the measured
iteration counts and final rankings.
