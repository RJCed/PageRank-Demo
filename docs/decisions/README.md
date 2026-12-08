# Architecture decision records

Short records of decisions that are expensive to reverse or easy to forget. One
file per decision, numbered, never rewritten after acceptance — a later decision
supersedes an earlier one.

| ADR | Title | Status |
| --- | --- | --- |
| [0001](0001-technology-stack.md) | Technology stack: vanilla ES modules, Vite, D3, Vitest | Accepted |
| [0002](0002-dangling-page-policy.md) | Dangling-page policy | **Proposed — decision required before phase 4** |

## Statuses

- **Proposed** — written down, not decided. Code must not depend on it.
- **Accepted** — decided and reflected in code.
- **Superseded by NNNN** — kept for history.
- **Rejected** — considered and refused; the reason stays.

## Template

```markdown
# NNNN — Title

- Status: Proposed | Accepted | Superseded by NNNN | Rejected
- Date: YYYY-MM-DD
- Deciders: who must agree

## Context
What forces are at play, what constraint makes this a decision at all.

## Options
Each option with its consequence, in one or two sentences.

## Decision
What was chosen. For a Proposed record: "Not decided yet."

## Consequences
What becomes easier, what becomes harder, what must be updated.
```

## When to write one

Write an ADR when the choice:

- changes a mathematical convention or a published number;
- adds or removes a dependency;
- crosses a layer boundary;
- is likely to be questioned later ("why is this not a framework?").

Do not write one for naming a variable or choosing a loop style.
