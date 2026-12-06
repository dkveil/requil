---
name: requil-new-project
description: Sets up a new Requil project (from a template, as a copy of another project's kinds, or from scratch), designs entity kinds and references from a product description, writes summary templates that work well in the index, adds the project to the registry and adds a first list view. Use when the user wants a new map, a new entity kind or a rework of the kinds, for example "set up a project", "create a Requil project", "new product map", "design the kinds", "design entity kinds", "add an entity kind".
---

# requil-new-project: new project and kinds

`requil` = `sh <skill>/scripts/requil.sh`, where `<skill>` is the folder of this `SKILL.md`: the launcher finds the tool (the `requil` directory with `bin/requil.mjs`) and runs `node <tool>/bin/requil.mjs` with the same arguments. Before the project exists there is no `INDEX.md` to find it through, so run `sh <skill>/scripts/requil.sh doctor` first: it prints the tool directory (`<tool>` below) or says what to set (exit code 3 of the launcher means no tool was found). In the Requil repository the tool sits next to `templates/`, `examples/` and `projects/`.

## 1. Where and how

- Project id: `^[a-z0-9][a-z0-9_-]{0,63}$` (lowercase letters, digits, `-`, `_`).
- By default the app reads two registries of the Requil repository, `examples/registry.yaml` (tracked examples) and `projects/registry.local.yaml` (the git-ignored local workspace), and creates new projects in `projects/<id>/`, adding them to `projects/registry.local.yaml` (created on demand). With the `REQUIL_REGISTRY` variable the registry is that file plus its `.local` sibling, and new projects go next to it: `<registry dir>/<id>/`. A project can live in any repository; the registry accepts relative paths (`- path: ../../other-repo/docs/map`).
- The simplest way is the command (the same logic as "New project…" in the app): `requil new <target dir> --id <id> --name "<name>" [--template <template> | --copy <project dir>] [--registry <file>]`. Without `--template` and `--copy` it takes the `empty` template. `--copy` copies the kinds, views and configuration (without entities and `ui/`) plus `AGENTS.md` and `CLAUDE.md` from the `empty` template. The project goes into the registry given in `--registry`, or into the default one when it exists; the command writes the index right away.
- By hand (the result is the same; pick the first that fits):
  1. Template: copy `<tool>/../templates/projects/<template>/` without its `template.yaml` (today `empty`: one kind and a list, no documentation; `product`: screens, endpoints, tables, features, stages and a board, a plan and a catalog; `product-model`: modules, services, external systems, tables, stages, concepts and their views). `product` and `product-model` also ship the documentation folder (the `docs` pack: decisions, milestones, notes, the tab group `Docs`) with three sample documents. The `empty` template has no entities and no documentation: add it with `requil pack add . docs --samples` (see 2a).
  2. Copy of another project's kinds: copy `project.yaml`, `kinds/`, `views/` and, if present, `switches.yaml`, `details.yaml`, `exports/`, `plugins/`. Never `entities/`, `ui/`, `INDEX.md`, `FORMAT.md`, `index/`.
  3. From scratch: `project.yaml`, `kinds/`, `views/` following the example `examples/starter/` (two kinds, a reference, a list view, three entities; it passes `check` with exit code 0).
- In the copied `project.yaml` set `id` (equal to the directory name) and `name`, fix `description` and the `views` list.
- For a copy made by hand, add the line `- path: <id>` to `projects:` in the registry (only the app needs the registry; the CLI works on any directory). Or create the project in the app: the button with the project name, "New project…" (it does the same as `requil new`).

## 2. Kinds from a product description

First write out a proposal for the user (kinds, fields, references) and ask only about what is unclear. Rules:

- A kind = a thing someone will ask about separately and that other things reference (module, screen, table, decision, stage). A detail of one thing is a field or a list of objects, not a separate kind (table columns are the `fields` list in the table).
- Facts for filtering and linking are fields in the front matter. Prose (rationale, open questions, a "how it is today" description) is sections (`sections`), a list or a paragraph.
- Put the reference on the "many" side: a screen has `area: { type: ref, kind: area }`, the area does not list its screens. Use `children` only when the order of the children matters or the tree has one parent and its own order (for example the steps of a path).
- A closed set of values is an `enum` with labels. A reference to several kinds: `kinds: [a, b]`.
- In `summary` the label of an `enum` is `{field|label}` (plain `{field}` gives the raw value, for example `novel`); `{reference|label}` gives the summary of the target entity or its `id`.
- Do not add the shared fields `state`, `evidence`, `aliases`, `when`, `unless` to `fields`: they always work.
- Entity ids: short, stable, readable (`invoice-list`, not `screen-17`). The id is the address in the index and in references.
- The kind `description`: one sentence, it goes into `INDEX.md`. So does `plural`.
- `summary`: one sentence of 40 to 140 characters with context (`"{name} ({area.name}): {purpose}"`), a list of variants ending with a variant without optional fields; trim long fields with `{field|cut:100}`. Check the result with `requil list . <kind>` after `check` (the warnings `summary-short`, `summary-long`, `summary-duplicate` mean the summary does not tell the entity apart).
- Hierarchy: a `children` field in the parent or a `ref` field with `parent: true` in the child. Only then does the index have `index/tree.tsv`, and `requil path` and `requil subtree` work.

Kind schema, field types and templates: `reference/kinds.md`.

## 2a. A pack instead of kinds by hand

Before you design a kind, run `requil pack list`. When a pack covers it, add the pack instead of writing the kind: you get the kind, its views, card templates, detail layouts and optional samples that already pass `check`.

- Shipped packs: `docs` (the documentation folder: milestones, notes and a map of links; includes `decision-log`), `decision-log` (decisions with context, options, outcome, linked to features, a concept and an earlier decision), `data-model` (database tables with fields and foreign keys on a board), `user-flows` (steps of user journeys as a tree and a board), `release-notes` (releases on a timeline; brings a plugin).
- A project without the documentation folder (the `empty` template, or a project that has its own `decision` kind: then read the plan and the conflicts first): `requil pack add . docs --samples` for a first look, `requil pack add . docs` for a real map. Writing and maintaining the documents: skill `requil-docs`.
- Run `requil pack show <id>` and `requil pack add . <id> --dry-run` first and show the user the plan. Then `requil pack add . <id>` (add `--samples` for a demo map, not for a real one).
- A refusal lists missing kinds (create them first) or conflicts (an existing kind, view, card or plugin with the same id). Do not rename the user's kinds to fit a pack; `--skip-existing` adds only the rest. If the existing kind differs from the pack's, design by hand instead.
- After the install adjust the added kinds to the product like any other kind. Rules: `docs/specs/packs.md`.

## 3. First view

Start with a `list` view with all the kinds: it works without extra configuration and has an edit form.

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

The file is `views/catalog.yaml` (id = file name) with the entry `views: [catalog]` in `project.yaml`. Boards, trees, pages and details: skill `requil-views`.

## 4. Switches: when yes, when no

- Yes: the product has variants to compare or optional features that add and remove entities or fields, and someone is supposed to turn them on in the UI (cost, impact, open questions).
- No: ordinary work progress (use `state` and a stage field), one version of the truth, a list of ideas with no impact on other entities.
- Use the `when`/`unless` conditions only together with `switches.yaml` (otherwise you get the `switches-missing` warning). Configuration: skill `requil-views`, `../requil-views/reference/switches.md`.

## 5. References to another project

`project.yaml`: `uses: [{ as: prod, path: ../production-map }]`, and in a `ref` field the value `prod:id`. The other project is read-only.

## 6. Checking

```
requil check <project dir>
requil card <dir> <kind>/<id>
```

Read the generated `INDEX.md` and `index/entities.tsv`: do the kinds have descriptions, and does every entity have a sensible one-sentence summary. At the end show the user the list of kinds with their fields and references.

Change the templates (`templates/projects/` in the Requil repository) only when asked: do not run `check` on them (it would write the index into the template); check a copy in a temporary directory, or run `npm run test:templates` in the tool, which also checks `template.yaml`.
