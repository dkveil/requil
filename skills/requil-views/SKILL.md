---
name: requil-views
description: Configures the views of a Requil project (views/<id>.yaml of type graph, tree, doc, list, kanban, links), the details panel details.yaml and the switches switches.yaml (overlays add/merge/extend/remove, cost, impact, text templates) from minimal working examples with pointers to the schemas. Use when the user wants a new board, tree, page, table, details layout or switches, for example "add a view", "make a board", "a status board", "a kanban by status", "a link graph", "a tree of steps", "configure the details panel", "add a switch", "configure switches".
---

# requil-views: views, details, switches

`requil` = `sh <skill>/scripts/requil.sh`, where `<skill>` is the folder of this `SKILL.md`: the launcher finds the tool and runs `node <tool>/bin/requil.mjs` with the same arguments; `sh <skill>/scripts/requil.sh doctor .` prints the tool directory (`<tool>`) and what is missing (exit code 3 of the launcher means no tool was found). The schema documents are in the repository: `docs/specs/views/<type>.md`, `docs/specs/details.md`, `docs/specs/switches.md`. The zod schemas (the final truth): `<tool>/src/core/views/*.schema.ts`, `src/core/switches/switches-config.schema.ts`.

## Rules

- The file `views/<id>.yaml`: `id` (equal to the file name), `name`, `type` and the keys of the type. A view shows up in the app when its `id` is in `views:` in `project.yaml` (the order of the tabs).
- All texts, field names and kind names come from YAML. Templates: `{field}`, `{ref.field}`, `{list|join}`, `{list|count}`, `{field|label}` (the label of an `enum`; for a reference the summary of the target entity from its `summary` template, or its `id`), `^` = parent scope, a list = variants (the first one with all fields filled).
- Start from the minimum and add keys one at a time. After every change run `requil check .`: a bad key gives `view-config` with the key address (for example `edges.1.list: ... expected string`).
- `check` checks the schema, not the look. Check the look in the app (`npm run dev` in the tool, `http://127.0.0.1:4310/?project=<id>`); a view error shows up in place of the view.

## Link fields need no view configuration

A kind field of type `url` (for example `figma: { type: url }`) shows as an icon button on the cards of every view (tree, board, status board, list rows, the entity page and the details panel), with a Figma mark for figma.com links. Do not add view keys for it.

## Which type

| Need | Type | Minimum |
| --- | --- | --- |
| A table of entities with filters and editing | `list` | `kinds` |
| Entity cards with edges on a board | `graph` | `nodes: [{ kind, card }]` |
| A hierarchy (tree, paths) | `tree` | `kind`/`kinds`, `children`/`parent`, `title` |
| A page from one entity and its lists | `doc` | `source`, `layer`, `page`, `blocks` |
| Columns by status, drag a card to change it | `kanban` | `kind`, `field` (an `enum` field or the common `state`) |
| Everything that links to everything, no layout to write | `links` | nothing: `id`, `name`, `type: links` |
| The documentation of the stages of each concept | `stages` | nothing: `id`, `name`, `type: stages` |
| Free HTML in a sandbox (a glossary, a diagram) | `html` | `id`, `name`, `type: html` and the file `views/<id>.html` |

## Minimal examples (verified with `check`, exit code 0)

The files in `examples/` work on the project from `requil-new-project/examples/starter/` (kinds `area`, `screen`).

```yaml
id: catalog
name: Catalog
type: list
kinds: [area, screen]
title: ["{name}", "{id}"]
columns:
  - { label: Name, field: name }
  - { label: Kind, source: kind }
filters:
  - { field: area, label: Area }
```

```yaml
id: board
name: Board
type: kanban
kind: screen
field: status
card:
  title: ["{name}", "{id}"]
  fields: [area]
```

```yaml
id: tree
name: Tree
type: tree
kinds: [area, screen]
parent: area
title: "{name}"
```

- `kanban`: optional `columns` (a subset or order of the values), `card.meta` (a template under the title), `filters` and `stateFilter` as in `list`, `labels`. Entities with an empty field go to a first "No status" column; dragging a card or its "Move to" menu changes that one key in the file. `check` reports a field that is not an `enum` of the kind and unknown column values (`view-config`). Description: `docs/specs/views/kanban.md`.
- `links`: optional `kinds` (kind ids or `@feature`, `@concept`, `@stage`), `relations` (`references`, `links`, `hierarchy`, `mentions`; the default leaves out mentions), `hideOrphans`, `labels`. The layout is computed in the app and kept in `ui/state.json`; there are no positions to write. Description: `docs/specs/views/links.md`.
- `stages`: optional `concepts` (concept ids). A document page per concept with every stage: summary and Markdown `notes` edited in place (stored in `concepts/<id>.yaml`), the derived scope (planned areas, switches, temporary areas, related documents), built counts and the brief and built prompt. Description: `docs/specs/views/stages.md`.
- Documentation views to copy: `templates/packs/docs/views/` (`milestones-board`, `milestones`, `notes`, `docs-map`) and `templates/packs/decision-log/views/`, all in the tab group `Docs`. In a project whose features and stages are entity kinds (not switches and concepts) list those kinds in `docs-map` (`kinds: [decision, milestone, note, feature, stage]`, as `examples/demo/views/docs-map.yaml` does); the `@feature`, `@concept` and `@stage` entries only match projects with switches and concepts. Install them with `requil pack add . docs` (skill `requil-docs`).
- `graph`: `refEdges: true` also draws an edge for every top level `ref` field between two cards, and people can then link cards by hand. `examples/views/map.yaml` (`list` cards). Edges (`edges`) require a `list` field with a list of objects: `{ kind: service, list: links, target: to, layout: true }`, where `links: [{ to: id }]`. A single `ref` field or a list of bare ids does not give an edge. A record card with rows and foreign keys: `templates/packs/data-model/views/data-model.yaml`. Description: `reference/graph.md`.
- `doc`: `examples/views/page.yaml`. `layer: migration-layer` and `page: mig` are ready-made styles from `base.css`. Description: `reference/doc.md`.
- `tree` with a children field: `children: kids` instead of `parent`. Groups, variants, anchors, mockups, chips: `docs/specs/views/tree.md` (the schema changes; read the document, do not copy old files). A view with `parent: <field>`: also set `parent: true` on that field in `kinds/<kind>.yaml`, so that the index (`requil path`, `requil subtree`, `index/tree.tsv`) sees the same tree. Short version: `reference/tree.md`, `reference/list.md`.

## Tab groups

Many views make a long tab bar. Give related views the same `tabGroup` (any view type) and they share one tab that opens a list of them:

```yaml
id: glossary
name: Glossary
type: html
tabGroup: Reference
```

The order still comes from `views:` in `project.yaml`; the group tab stands where its first member is. The value is a name of at most 40 characters (not blank). Do not confuse it with the `group` key of a tree view, which decorates nodes. In the app: the tab menu "Move to group", the group tab menu "Rename group…" and "Ungroup", and the "Group" field of the new view dialog.

## Details (`details.yaml`, optional)

Without the file the panel has a default layout (title from `name`/`title`/`id`, summary from `summary`, simple fields, sections). A custom layout for a kind:

```yaml
kinds:
  screen:
    title: "{name}"
    subtitle: "Screen · {area.name}"
    blocks:
      - { type: text, text: "{purpose}", hideEmpty: true }
      - { type: list, field: questions, title: Open questions, hideEmpty: true }
      - { type: sections }
```

Blocks: `text`, `list`, `impact`, `sections`, `scalars`, `backrefs`, `links` (and newer ones, for example `relations`): `reference/details.md` and `docs/specs/details.md`. Links from the details panel to an entity in a view: the key `links` (`kind -> { view, attribute, label }`).

## Switches (`switches.yaml`, optional)

Add them only when the product has variants to turn on (skill `requil-new-project`, point 4). Minimum: `kind: <the kind of the switches>`. Entities of that kind become switches (fields `name`, `group`, `default`, `requires`, `choice`). The `when`/`unless` conditions on entities point to their ids. A full working example (kind `option`, an `add` overlay with an embedded screen, cost, impact with a scan): `examples/switches.yaml`, `examples/kinds/option.yaml`, `examples/entities/option/export-pdf.md`. Description of the keys: `reference/switches.md`.

Checking a switch: `requil impact . <id>` (cost and the list of changes) and `requil card . <kind>/<id>`.

## When something does not work

- `view-config`: a zod message with the key address; compare with `reference/<type>.md`.
- `view-type-unknown`: a typo in `type` (or a plugin type in a project without `plugins`).
- `view-missing`: `project.yaml` lists a view without a file.
- An empty view: a kind without entities, a `when` condition turned off in the switches panel, or a wrong name of the list field.
