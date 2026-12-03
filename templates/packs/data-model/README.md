# Data model

Database tables on a board. Every table is a record card with one row per field, and every foreign key is an edge from its row to the table it points at.

## What it adds

- Kind `table`: `name`, `summary`, `fields` (each with `name`, `type`, `pk`, `fk` pointing at another `table`, `note`) and a Notes section.
- View `data-model`: a board with record cards, PK and FK badges and foreign key edges. "Arrange" lays the tables out by their keys.
- Four sample tables of a small shop (only with samples on).

## How to use it

Add one file per table in `entities/table/`. Set `fk` to the id of the target table; `check` reports a foreign key to a table that does not exist. A project that already has a kind `table` cannot take this pack (the install is refused); use `--skip-existing` to add only the view.

## Install

```
requil pack add <project dir> data-model --samples
```
