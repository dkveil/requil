# Decision log

A place for the decisions behind the product: what was asked, which options were on the table and what was chosen.

## What it adds

- Kind `decision`: `title`, `status` (`open`, `decided`, `dropped`), `date`, `owner`, and the sections Context, Options and Outcome.
- View `decisions`: a list with status and owner filters.
- A detail layout for `decision` in `details.yaml`.
- Three sample decisions (only with samples on).

## How to use it

Add one file per decision in `entities/decision/`. Keep `status: open` until there is an outcome, then fill in the Outcome section and the `date`. Link a decision from other entities with `[[decision/<id>]]` in their text; the details panel shows those links under Relations.

## Install

```
requil pack add <project dir> decision-log --samples
```
