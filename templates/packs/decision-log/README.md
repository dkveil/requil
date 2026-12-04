# Decision log

A place for the decisions behind the product: what was asked, which options were on the table and what was chosen.

## What it adds

- Kind `decision`: `title`, `status` (`open`, `decided`, `dropped`), `date`, `owner`, `features` (the switches it is about, a list of `@feature` references), `concept` (the concept it belongs to, an `@concept` reference), `supersedes` (an earlier decision it replaces) and the sections Context, Options and Outcome.
- Both views are in the tab group `Docs`.
- View `decisions`: a list with status and owner filters.
- View `decisions-board`: a status board with one column per status; drag a decision to another column to change its status.
- A detail layout for `decision` in `details.yaml`.
- Three sample decisions (only with samples on).

## How to use it

Add one file per decision in `entities/decision/`. Keep `status: open` until there is an outcome, then fill in the Outcome section and the `date`. Link a decision from other entities with `[[decision/<id>]]` in their text, and point it at the features it settles with `features: [<switch id>]` or `[[@feature/<id>]]`; the details panel of a feature and of the decision show those links under Relations.

The `docs` pack includes this pack and adds milestones, notes and a map of links.

## Install

```
requil pack add <project dir> decision-log --samples
```
