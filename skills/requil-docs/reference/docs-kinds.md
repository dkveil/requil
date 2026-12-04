# The documentation kinds

What the `docs` pack and its included `decision-log` pack add. The exact fields of a project are in its `index/format/<kind>.md`; the pack files are in `templates/packs/docs/` and `templates/packs/decision-log/` of the Requil repository (`requil pack show docs`).

## `decision`

| Field | Type | Meaning |
| --- | --- | --- |
| `title` | string, required | the question or the choice |
| `status` | enum, required | `open` while discussed, `decided` once there is an outcome, `dropped` when it no longer matters |
| `date` | string | day of the outcome, `YYYY-MM-DD` |
| `owner` | string | who makes the call |
| `features` | list of `@feature` | switches the decision is about, by switch id |
| `concept` | `@concept` | the concept it belongs to |
| `supersedes` | `decision` | an earlier decision this one replaces |
| `context`, `options`, `outcome` | text, list, text | the sections `## Context`, `## Options` (bullet list), `## Outcome` |

Views: `decisions` (a list, filters by status and owner), `decisions-board` (a status board; dragging a card changes `status`).

## `milestone`

| Field | Type | Meaning |
| --- | --- | --- |
| `title` | string, required | the stage of work |
| `status` | enum, required | `planned`, `active`, `done` |
| `start`, `due` | string | days, `YYYY-MM-DD` |
| `stage` | `@stage` | the concept stage it delivers, as `<concept>/<stage>` |
| `features` | list of `@feature` | switches it delivers, by switch id |
| `decisions` | list of `decision` | decisions it depends on, by id |
| `goal`, `done` | text, list | the sections `## Goal` and `## Done when` (bullet list of checkable points) |

Views: `milestones-board` (a status board), `milestones` (a list with status and stage filters).

## `note`

| Field | Type | Meaning |
| --- | --- | --- |
| `title` | string, required | the heading of the page |
| `tags` | list of strings | for filtering |
| `content` | the body field | the whole Markdown after the closing `---`: headings, lists, tables, code, wikilinks; it has no sections and is not repeated in the front matter |

View: `notes` (a list with a tag filter).

## Views of the tab group `Docs`

`milestones-board`, `milestones`, `notes`, `decisions`, `decisions-board` and `docs-map` ("Map of links", a `links` view over decisions, milestones, notes, features, concepts and stages). Each entity opens as a page (`?page=<kind>/<id>`) with its properties, its Markdown text and the relations as backlinks.

## In the index

`INDEX.md` has a `## Documents` section with the count per status of every document kind, and `index/docs.tsv` has one line per document: `address`, `status`, `targets`. A document kind is any kind with a body field or a reference field to `@feature`, `@concept` or `@stage`.
