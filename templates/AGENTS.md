# Templates

Two kinds of template live here, each in its own folder named after its `id`:

```
templates/
  projects/<id>/    whole-project starters
  cards/<id>/       HTML card templates for board cards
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

## Fields

| Field | Meaning |
| --- | --- |
| `schema` | Manifest version, `1`. |
| `id` | Equals the folder name. |
| `type` | `project` or `card`; it must match the folder (`projects/` or `cards/`). |
| `name`, `description` | Shown in the new-project dialog and lists. One sentence for the description. |
| `version` | Semver of the template. |
| `requil` | Range of tool versions it works with. |
| `tags`, `license` | Free tags and an SPDX license id. |
| `contents` | Project templates only. Must match the real files: kinds in `kinds/`, views in `views/`, `switches` true when `switches.yaml` exists, `details` true when `details.yaml` exists, plugins in `plugins/`, `sample_entities` the number of entity files. |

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

The validator checks that `id` equals the folder name, that the declared `contents` match the files, and that a project template passes `check`.
