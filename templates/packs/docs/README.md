# Documentation

The documentation folder of a project: the decisions behind the product, the milestones of the work and free notes. Every document links to the features, concepts and stages it is about, so the map of the product and its documentation stay one graph.

## What it adds

- The pack `decision-log` (included): kind `decision` with `features`, `concept` and `supersedes`, the views `decisions` and `decisions-board`. When the project already has `decision-log`, it is left as it is.
- Kind `milestone`: a stage of work as a document. `title`, `status` (`planned`, `active`, `done`), `start` and `due` dates, `stage` (a reference to a concept stage, `@stage`), `features` (`@feature` references), `decisions` (references to `decision`) and the sections Goal and Done when.
- Kind `note`: a free page. `title`, `tags` and the whole Markdown body in the body field `content`.
- Views in the tab group `Docs`: `milestones-board` (a status board), `milestones` (a list), `notes` (a list), `docs-map` (the map of links between decisions, milestones, notes, features, concepts and stages), next to the two decision views.
- Detail layouts for `milestone` and `note` in `details.yaml`.
- Two sample milestones and two sample notes that link to the sample decisions of `decision-log` (only with samples on).

## How to use it

- Record a decision when a choice is made or asked for, a milestone for each stage of work you plan, and a note for anything else worth keeping: meeting notes, research, explanations.
- Point documents at the product with reference fields (`features: [<switch id>]`, `concept: <concept id>`, `stage: <concept id>/<stage id>`) and link anything from any text with wikilinks: `[[decision/<id>]]`, `[[milestone/<id>]]`, `[[note/<id>]]`, `[[@feature/<id>]]`, `[[@concept/<id>]]`, `[[@stage/<concept>/<stage>]]`.
- Create and change documents from the app or with `requil entity new <project dir> milestone --set title="..." --set status=planned`, then run `requil check <project dir>`.

The sample milestones point at the sample decisions. When `decision-log` was installed earlier without its samples, `check` reports those references after `--samples`; remove them or add the decisions.

## Install

```
requil pack add <project dir> docs --samples
```
