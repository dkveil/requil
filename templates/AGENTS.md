# Templates

Three kinds of template live here, each in its own folder named after its `id`:

```
templates/
  projects/<id>/    whole-project starters
  cards/<id>/       HTML card templates for board cards
  packs/<id>/       kind packs added to an existing project
```

## Project template

Required files:

- `template.yaml`, the manifest.
- `project.yaml`, the starter project's configuration.
- `kinds/<kind>.yaml` for every kind.
- `views/<id>.yaml` for every view.
- `AGENTS.md` and `CLAUDE.md` (only the line `@AGENTS.md`), so an agent working on the new project knows its rules.
- `.gitignore` with `ui/state.json`.

Optional: `cards/<kind>.html` card templates used by the project, `switches.yaml`, `details.yaml`, `plugins/`, `entities/` with sample entities.

A project template may ship a pack already in place: the files an install of the pack writes (kinds, views, cards, plugins, the detail layouts of its kinds), its views in `views` of `project.yaml` and its record under `packs`. `product` and `product-model` ship the `docs` pack this way, with a few sample documents of their own; a new project from a template gets its sample entities. To embed a pack, install it into a copy of the template without `template.yaml` (`requil pack add <copy> <pack id>`) and copy the written files back. The validator checks that the embedded files equal what an install writes. The `empty` template stays empty; its `AGENTS.md` says how to add the pack.

`template.yaml` for a project template:

```yaml
schema: 1
id: product
name: Product map
description: Screens, endpoints and tables grouped into features and stages.
version: 0.1.0
requil: ">=0.1.0"
tags: [product, screens, plan]
license: MIT
contents:
  kinds: [screen, endpoint, table, feature, stage]
  views: [board, plan, catalog]
  switches: false
  details: false
  plugins: []
  sample_entities: 0
```

## Card template

Required files: `template.yaml` and `card.html`.

```yaml
schema: 1
id: standard
type: card
name: Standard card
description: Title, summary and state chip for any kind.
version: 0.1.0
requil: ">=0.1.0"
tags: [card, board]
license: MIT
```

## Pack

A pack adds kinds and everything that goes with them to a project that already exists (`requil pack add`, or "Add from a pack…" in the app). Full rules: `docs/specs/packs.md`.

Required files: `template.yaml` and `README.md` (what the pack is for, what it adds, how to use it). Optional: `kinds/<kind>.yaml`, `cards/<name>.html`, `views/<id>.yaml` (and `views/<id>.html`), `details.yaml` with only a `kinds:` map for the pack's kinds, `plugins/<id>/`, `entities/<kind>/*.md` with `_order.yaml` (sample entities, installed only on request). A pack has no `project.yaml`, `switches.yaml` or `concepts/`.

```yaml
schema: 1
id: decision-log
type: pack
name: Decision log
description: Decisions with their context, options and outcome, in a filterable list with a detail layout.
version: 0.1.0
requil: ">=0.1.0"
tags: [decisions, list, details]
license: MIT
contents:
  kinds: [decision]
  cards: []
  views: [decisions, decisions-board]
  details: true
  plugins: []
  sample_entities: 3
requires:
  kinds: []
```

- `contents.views` is also the order in which the views are appended to the project; the first one opens after an install in the app.
- `requires.kinds` lists kinds the pack's fields or views reference and that the project must already have; the install is refused without them.
- `includes` (optional) lists packs installed together with this one, for example `includes: [decision-log]` in the `docs` pack. An included pack that the project already records is left as it is.
- A pack with `plugins/` runs code in the app and in `check`. Follow `skills/requil-plugin/SKILL.md` and keep the plugin small; review any pack from outside this repository before adding it here.

## Fields

| Field | Meaning |
| --- | --- |
| `schema` | Manifest version, `1`. |
| `id` | Equals the folder name. |
| `type` | `project`, `card` or `pack`; it must match the folder (`projects/`, `cards/` or `packs/`). |
| `name`, `description` | Shown in the new-project dialog and lists. One sentence for the description. |
| `version` | Semver of the template. |
| `requil` | Range of tool versions it works with. |
| `tags`, `license` | Free tags and an SPDX license id. |
| `contents` | Project templates and packs. Must match the real files: kinds in `kinds/`, views in `views/`, `switches` (projects only) true when `switches.yaml` exists, `cards` (packs only) the names in `cards/`, `details` true when `details.yaml` exists, plugins in `plugins/`, `sample_entities` the number of entity files. |
| `requires` | Packs only: `kinds` that must already exist in the target project. |
| `includes` | Packs only, optional: ids of packs installed together with this one. |

The schema is `docs/schemas/template.v1.json`.

## Naming

Lowercase kebab-case ids and file names, English only. The `id` never changes after publication.

## A template must not contain

- Generated files: `INDEX.md`, `FORMAT.md`, `index/`.
- UI state: `ui/` of any kind.
- Private or company data, real names or real product content. Sample entities are invented and neutral.

## Validate

```
cd requil
npm run test:templates
```

The validator checks that `id` equals the folder name, that the declared `contents` match the files, that a project template passes `check`, that every card template (also those in packs) passes the card sanitizer, and that every pack installs with its samples into a copy of the `empty` template (plus stub kinds for `requires`) after which `check` gives 0 errors, and that the packs a project template records are embedded byte for byte as an install would write them.
