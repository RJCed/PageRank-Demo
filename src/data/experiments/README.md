# Experiment data

Reserved for the JSON representations of the three experiments the project must
eventually compare: one baseline network and two hyperlink modifications.

**Nothing is stored here yet.** Creating the baseline and the two modified
networks is roadmap phase 7, and each network must be run through the engine
before its results can be published. No placeholder scores exist anywhere in
this repository.

Planned files (names are a plan, not a decision):

- `baseline.json`
- `modification-1.json`
- `modification-2.json`

Each file follows the `Experiment` shape in `docs/data-models.md` with the
result fields omitted, because results are computed at runtime and must never be
committed as if they were measured.
