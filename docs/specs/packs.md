# Packs

A pack is a reusable piece that is added to a project that already exists: entity kinds with their views, card templates, detail layouts, sample entities and, when the tool does not have something built in, a project plugin that brings it. Project templates start a new project; packs extend one.

Code: `requil/src/core/packs/` (pure planning and the YAML merges), `requil/src/server/packs/` (reading packs and projects, writing, validation), `requil/src/cli/commands/pack.ts`, `requil/src/server/api/pack-handlers.ts`, the dialog in `requil/src/features/view-tabs/`. Tests: `npm run test:packs` and `npm run test:templates`.

## Format

A pack lives in `templates/packs/<id>/` of the repository. Every part is optional except `template.yaml` and `README.md`:

```
templates/packs/<id>/
  template.yaml            manifest (type: pack)
  README.md                what the pack is for and how to use it
  kinds/<kind>.yaml        entity kinds
  cards/<name>.html        HTML card templates used by the pack's views
  views/<id>.yaml          views (and views/<id>.html for an HTML page view)
  details.yaml             only a kinds: map with detail layouts of the pack's kinds
  plugins/<id>/            project plugin code: renderers, view types, rules
  entities/<kind>/*.md     sample entities, with _order.yaml
```

A pack never contains `project.yaml`, `switches.yaml`, `concepts/`, `INDEX.md`, `FORMAT.md`, `index/` or `ui/`.

`template.yaml`:

```yaml
schema: 1
id: release-notes
type: pack
name: Release notes
description: Releases on a timeline view brought by a small plugin, with a check rule for releases without a date.
version: 0.1.0
requil: ">=0.1.0"
tags: [releases, timeline, plugin]
license: MIT
contents:
  kinds: [release]
  cards: []
  views: [releases]
  details: false
  plugins: [release-timeline]
  sample_entities: 3
requires:
  kinds: []
```

A pack can include other packs (`includes`), which are installed together with it:

```yaml
id: docs
type: pack
includes: [decision-log]
```

| Field | Meaning |
| --- | --- |
| `schema`, `id`, `type`, `name`, `description`, `version`, `requil`, `tags`, `license` | As for every template (`templates/AGENTS.md`); `type` is `pack` and `id` equals the folder name. |
| `contents.kinds` | Ids of the files in `kinds/`. |
| `contents.cards` | Names of the files in `cards/` without `.html`. |
| `contents.views` | Ids of the files in `views/`. Their order is the order in which the views are appended to the project; the first one opens after an install in the app. |
| `contents.details` | True when `details.yaml` exists. |
| `contents.plugins` | Folder names in `plugins/`. |
| `contents.sample_entities` | The number of `.md` files under `entities/`. |
| `requires.kinds` | Kinds that must already exist in the target project because the pack's fields or views reference them. May be empty. |
| `includes` | Optional. Ids of packs installed together with this one, before it. An included pack may include others; a loop makes the pack unknown. |

The schema is `docs/schemas/template.v1.json`, the zod schema `requil/src/server/registry/template-manifest.ts`. `npm run test:templates` checks every pack: the manifest against both schemas, `id` and `type` against the folder, the declared `contents` against the files, no project, generated or UI files, a `README.md`, a `details.yaml` that describes only the pack's kinds, every card template through the HTML card sanitizer, and an install with samples into a copy of the `empty` template (plus stub kinds for `requires`) after which `check`, with plugin rules, gives 0 errors. For every project template that records a pack in `project.yaml`, it checks that the pack's kinds, views, cards and plugins are byte identical to the pack, that the detail layouts of its kinds equal the pack's, that the record names the current versions and that `views` lists the pack's views.

## Install rules

An install is two steps: a pure plan (`planPackInstall` in `@core/packs`, no file system) and a write. A dry run returns the plan and writes nothing.

0. Included packs: the files of every included pack that `project.yaml` does not record yet are combined with the pack's own (`combinePackFiles`: one file set, the `details.yaml` layouts merged) and planned as one install. An included pack the project already records is left as it is: its items are neither conflicts nor writes, and the plan lists it under `includes` with `installed: true`. Its kinds count as present for `requires`.

1. Required kinds: when a kind of `requires.kinds` is not in `kinds/` of the project, the install is refused and the plan lists the missing kinds. `skipExisting` does not override this.
2. Conflicts: a kind id, a card file, a view id or a plugin id that the project already has, and the pack id when `project.yaml` already records the pack. A plugin id is taken when `plugins/<id>` exists or an entry of `plugins` in `project.yaml` ends with it. By default any conflict refuses the install, the plan lists every conflict and nothing is written.
3. `skipExisting`: the conflicting items are skipped and reported in `skipped`; the rest is installed. Samples and detail layouts of a skipped kind are skipped too. Reinstalling a recorded pack this way updates its version in the record.
4. Copying: kinds to `kinds/`, card templates to `cards/`, views to `views/`, plugin folders to `plugins/`. The new view ids are appended to `views` in `project.yaml` (a project without `views` gets the list of its existing views followed by the new ones): the pack's own views in the order of `contents.views`, then those of the included packs. Each new plugin is appended to `plugins` as `plugins/<id>`. View files are copied as they are, so a `tabGroup` in a pack's view stays; the plan lists the groups of the added views under `tabGroups`. A view id the project already has is a conflict like any other, whatever its group.
5. Detail layouts: the entries of `kinds` in the pack's `details.yaml` are merged into the project's `details.yaml` for the newly added kinds only; layouts that already exist stay. A project without `details.yaml` gets one with the layouts of the added kinds (the pack's file as it is when every kind is added).
6. Sample entities: only when asked (`samples`), only for kinds the install adds, with their `_order.yaml`. A pack's samples may point at the samples of an included pack; when that pack was installed earlier without its samples, `check` reports those references (`ref-missing`).
7. `project.yaml` and `details.yaml` are edited through the YAML Document API, so comments and key order survive. New keys go to the end. Flow collections are written with or without inner padding, whichever the file used more, and long lines are not folded.
8. The install is recorded in `project.yaml`:

```yaml
packs:
  - id: decision-log
    version: 0.2.0
  - id: docs
    version: 0.1.0
```

`packs` is part of the project schema (`ProjectConfig.packs`) and is informational: the tool uses it to detect a reinstall and an installed include. Every newly installed included pack gets its own record, before the pack's.

9. After writing, the install runs the same validation as `check` (entities, references, switches, concepts, views, details, the index findings, plugins and their rules, tracked repositories), returns its findings and refreshes `INDEX.md`, `FORMAT.md` and `index/`. The API marks the written files as server writes, so the change monitor does not report them back as outside edits.

## Plan

```ts
type PackPlan = {
  pack: { id: string; version: string };
  project: string;
  ready: boolean;
  refusal: string | null;
  missing: string[];
  conflicts: { type: PackItemType; id: string }[];
  skipped: { type: PackItemType; id: string }[];
  added: { type: PackItemType; id: string }[];
  files: string[];
  includes: { id: string; version: string; installed: boolean }[];
  tabGroups: { name: string; views: string[] }[];
};
```

`PackItemType` is `kind`, `card`, `view`, `plugin`, `details`, `entity` or `pack`. A refused plan has `ready: false`, the `refusal` text, no `files`, and in `added` what an install with `skipExisting` would add. The result of an install is `{ files, views, findings }`, where `views` are the added view ids in the order of `contents.views`.

## CLI

```
requil pack list                                        id, version, name and contents, one pack per line (tab separated)
requil pack show <pack id>                              manifest, the first lines of README.md and the file list
requil pack add <project dir> <pack id> [--samples] [--skip-existing] [--dry-run]
```

`pack add` prints the plan, with an `includes:` line for included packs and a `tab groups:` line for the groups of the added views. `--dry-run` stops there (exit code 0 for a ready plan, 1 for a refused one). Without it a refusal ends with exit code 1 and writes nothing; an install prints the findings and ends with exit code 1 when they contain errors. An unknown pack: exit code 1.

## API

| Request | Result |
| --- | --- |
| `GET /api/packs` | `200 { packs: PackEntry[] }` with `id`, `name`, `description`, `version`, `tags`, `contents`, `requires`. |
| `POST /api/projects/:id/packs` with `{ pack, samples?, skipExisting?, dryRun? }` | `200 { plan, result: null }` for a dry run (also for a refused plan); `200 { plan, result }` after an install; `409 { error, plan }` when the install is refused; `404` for an unknown pack or project; `400` for an invalid body or project file. |

## UI

The tab bar's add menu (`+`) has the entry "Add from a pack…". It opens a dialog (the shared `Dialog`) with the list of packs (name, description, contents), the checkbox "Include sample entities" and, when the plan has conflicts, "Skip what is already in the project". Choosing a pack or changing a checkbox runs a dry run and shows the plan: what is missing, what is already in the project, the included packs, what will be added, the tab groups of the added views and how many files will be written. "Add pack" is enabled only for a ready plan. After an install the project reloads and the first added view opens; errors stay in the dialog.

## Packs run code

A pack with `plugins/` brings code that runs in the app (the plugin module is loaded in the browser) and in `requil check` (its rules). Packs in this repository are reviewed as part of it. Review the plugin code of a pack from anywhere else before you copy it into `templates/packs/` or install it.

## Shipped packs

| Pack | Adds |
| --- | --- |
| `decision-log` | Kind `decision` (title, status `open`, `decided`, `dropped`, date, owner, `features` (`@feature`), `concept` (`@concept`), `supersedes` (another decision), sections Context, Options, Outcome), the list view `decisions`, the status board `decisions-board` (columns by `status`), both in the tab group `Docs`, a detail layout, three samples. |
| `docs` | The documentation folder of a project. Includes `decision-log`, adds kind `milestone` (title, status `planned`, `active`, `done`, `start`, `due`, `stage` (`@stage`), `features` (`@feature`), `decisions`, sections Goal and Done when) and kind `note` (title, tags, the body field `content`), the views `milestones-board` (status board), `milestones` and `notes` (lists) and `docs-map` (a `links` view named "Map of links" over decisions, milestones, notes, features, concepts and stages), all in the tab group `Docs`, detail layouts, two milestones and two notes as samples that link to the decision samples. The `product` and `product-model` templates ship with it. |
| `data-model` | Kind `table` with a `fields` list (name, type, pk, fk to `table`, note), the board `data-model` with record cards and foreign key edges, four samples. |
| `user-flows` | Kind `step` with a `parent` reference, `goto` transitions, a `scope` mark, a `figma` link field and `next` transitions, the tree `flows` with joined paths and scopes, the board `flow-board` drawn with the card template `cards/step.html`, seven samples. |
| `release-notes` | Kind `release`, the plugin `release-timeline` with the view type `release-timeline` and the rule `release-date` (warning `release-date-missing`), the view `releases`, three samples. |
