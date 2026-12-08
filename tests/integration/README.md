# Integration tests

There is no separate integration directory with `.test.js` files. The chain
`service → engine → domain` is short enough that it is covered directly in the
unit files:

- `tests/unit/experiments/experiment.test.js` creates the experiment set, runs all
  three through `pagerank-service` and the engine, compares them, and exercises the
  refusal paths.
- `tests/unit/config-and-state.test.js` covers option resolution, the state store
  and the eight-page configuration used by the controller.

A DOM-level test (drag a node, play an animation) is not automated. It needs jsdom
or real-browser automation, and the interaction is currently verified with the
Chrome checklist in [`docs/testing-strategy.md`](../../docs/testing-strategy.md).
Add a browser harness when the UI grows enough to justify the dependency.
