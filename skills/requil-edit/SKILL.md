---
name: requil-edit
description: Adds, changes, renames and deletes entities in a Requil project (files entities/<kind>/<id>.md with YAML front matter and sections under headings), keeps _order.yaml, references, link targets, the shared fields state/evidence/aliases, the when/unless conditions and wikilinks correct, and after every edit runs check and reads the findings. Use for every change to project content, for example "add a table", "add a decision", "change an entity", "add an entity", "rename an entity", "delete a step", "fix a reference", "edit the Requil project", "fix check errors". Documents (decisions, milestones, notes) have their own skill, requil-docs.
---

# requil-edit: changing entities

`requil` = `sh <skill>/scripts/requil.sh`, where `<skill>` is the folder of this `SKILL.md`: the launcher finds the tool and runs `node <tool>/bin/requil.mjs` with the same arguments. Run it from the project directory with `.`. Exit code 3 means no tool was found: run `sh <skill>/scripts/requil.sh doctor .` and follow what it prints.

## Overriding rules

- Change only what was asked. Do not fix content, style, key order or formatting of other entities along the way.
- Edit only content: `entities/`, `kinds/`, `views/`, `project.yaml`, `switches.yaml`, `details.yaml`, `exports/`. Never `INDEX.md`, `FORMAT.md`, `index/` (generated) or `ui/` (interface state).
- After every batch of changes: `requil check .`. Exit code 0 and no new warnings = done. `check` refreshes the index by itself.

## Before the first edit (once per kind)

1. `INDEX.md` (if not read yet), `FORMAT.md` (shared rules, including the names of the condition fields in this project).
2. `index/format/<kind>.md`: fields, types, references, sections and a trimmed example. It is the style model for the file.
3. When you add an entity similar to an existing one: `requil show . <kind>/<neighbor>` and write in the same style.

## Entity file

```markdown
---
id: invoice
summary: An invoice issued to a customer.
fields:
  - { name: id, type: bigint, pk: true }
  - { name: client_id, type: bigint, fk: client }
details:
---

## How it is today

- First point.
```

- Path `entities/<kind>/<id>.md`. Id: letters, digits, `-`, `_`, `.`, no leading dot, up to 96 characters.
- When the kind has `idField: id` (see `index/format/<kind>.md`, the "Id:" line), the first key is `id:` equal to the file name. With `idField: false` the id is only in the file name.
- The order of the front matter keys is significant (order in the data and in the export). Add a new key where it stands in the kind definition.
- Fields with a section (`sections` in the kind) are written as `## Heading` in the body: `list` is bullet points `- text` (one point = one string, no wrapping), `text` is one paragraph. A key without a value in the front matter (`details:`) is a position placeholder. A nested field (`details.today`) goes into a section only when the whole object has sections.
- Text before the first section and headings outside the kind are free notes: they do not go into the data. Do not put data there.
- A kind with `body: <field>` (notes, pages) has no sections: the whole Markdown body after the front matter is that field. Write any Markdown there (headings, lists, tables, code); keep one empty line after the closing `---` and do not repeat the field in the front matter.
- The tool's writing style (this is how the UI and `import-json` write): a list of small maps of scalars only in flow style, one map per line (`- { name: x, type: y }`, up to about 120 characters). When at least one list item has a nested list or map (for example `values: [a, b]`) or is too long, the whole list goes in block style (`- name: x` and indented keys). `check` accepts both styles, but in projects with the lossless round trip test the tool's style is what counts.
- Order in the collection: add the id to `entities/<kind>/_order.yaml` (a list `- id`) at the place where the entity should show up. Without the entry you get the `order-missing` warning.

## References

| Field type | Value |
| --- | --- |
| `ref` (`kind`) | just the `id` of an entity of that kind, for example `fk: client` |
| `ref` (`kinds: [a, b]`) | `id`; looked up across the kinds in the given order |
| `ref` to a project from `uses` | `alias:id`, for example `counterpart: panel:workspace` (read-only, do not edit the other project's directory) |
| `ref` with `item: list.key` | the key of a list item in the entity pointed to by the neighboring `ref` field |
| `children` | a list of child `id`s (hierarchy); a child should have one parent |
| `map` with `keys` | the map keys are `id`s of entities of the given kind |
| `embed` | a whole entity of another kind written inside (for example a table brought in by a switch) |
| `ref` (`kind: "@feature"`) | a switch id, for example `features: [loans, reminders]` |
| `ref` (`kind: "@concept"`) | a concept id (`concepts/<id>.yaml`) |
| `ref` (`kind: "@stage"`) | `<concept id>/<stage id>`, for example `stage: lending/first-loans` |

Wikilink in a section, the body field, a free note or a `text` field: `[[kind/id]]`, `[[@feature/<id>]]`, `[[@concept/<id>]]`, `[[@stage/<concept>/<stage>]]`, each optionally with `|text`. The `@` forms point at features, concepts and stages whatever the switch kind is called. A bad link is the `link-missing` error, a bad `ref` value `ref-missing`.

## Shared fields (every entity and every nested object)

- `state`: `built`, `planned` or `concept`. `built` requires `evidence`.
- `evidence`: a list of `{ file: ... }`, `{ commit: ... }` or `{ endpoint: ... }`, optionally with `repo` and `note`. With the CLI: `requil entity set . <kind/id> --set state=built --set "evidence={ repo: web, file: src/cart.tsx }"` (one object or a YAML list).
- A project **tracks built state** when any entity or nested item has `state`, or a concept has stages. Then "Current state" in the app means what is built, and its "Only" button shows only the built part of the trees. The row menu of a tree index has a checkable "Built" item that sets `state: built` without evidence (the person can do it by hand); `check` then warns `state-without-evidence` until you add the evidence.
- `aliases`: a list of additional names (for `find` and mentions).
- Presence condition: `when: <switch id>` / `unless: <id>`. A project can rename them (`conditions` in `project.yaml`). The switch must exist (`condition-unknown`).

## Recipes

- Add: `requil entity new . <kind> --set title=... --set status=...` writes the file in the tool's style, appends the id to `_order.yaml` and refuses invalid data with the `check` findings (exit code 1, nothing written). `--set` also fills section fields (`--set goal="..." --set done="a,b"` becomes `## Goal` and `## Done when`), the body field of a note (`--set content="..."`) and list fields (comma-separated). Add longer text afterwards with Edit. By hand: the file, the entry in `_order.yaml`, references to existing entities, `requil check .`.
- Add a step of a tree: `requil entity new . <kind> --under <kind/id> --set title=...` writes the entity and appends it to the parent's children list in one validated write; `--after <kind/id>` puts it right after that sibling (or right after that root in `_order.yaml`). The tree view does the same from the row menu ("Add step below", "Add step after", "Add transition to…") and "Add a new path" at the bottom of the index.
- Documents (decisions, milestones, notes) and how they link to features, concepts and stages: skill `requil-docs`.
- Change: `requil entity set . <kind/id> --set key=value [--unset key]` changes only those keys or sections (a section field or the body field by its name), keeps comments, key order and the rest of the body, validates like `entity new` and refuses invalid data (exit code 1, nothing written). By hand: edit only the indicated keys or sections. Do not rewrite the whole file with the Write tool when Edit is enough.
- Rename an id: first `requil refs . <address> --in`, then the file name, the `id` field, `_order.yaml`, every reference from the list and the wikilinks, `requil check .`.
- Delete: `requil entity rm . <kind/id>` also removes the id from the `children` list of its parent in the same run (a step of a tree needs no extra edit); it refuses while other entities still point at it and lists them; show the user which references will lose their target, fix or remove them, then run it again (or with `--force` when the user accepts broken links), `requil check .`. By hand: `requil refs . <address> --in`, delete the file and the entry in `_order.yaml`.
- Links (`url` fields, for example a design frame): `requil entity set . <kind/id> --set <field>=<https URL>`; only absolute http or https URLs pass (`url-invalid`). Never invent a link; set one only when the person or the design tool gave it.
- Scope starts of a tree view (`scope: { field }` in the view): set the boolean field with `requil entity set . <kind/id> --set <field>=true`, clear it with `--unset <field>`. A field with `export: false` in the kind stays out of the JSON export.
- A change to a kind (`kinds/<kind>.yaml`) revalidates all entities of that kind: after it run `requil check .` and review the `unknown-key` and `required` findings.

## Concepts and stages

A concept (`concepts/<id>.yaml`) is a named set of switches with a `status` (`draft`, `accepted`, `in-progress`, `done`). Once a concept is accepted, plan it with the user into stages (sprints): an optional `stages` list after `features`, in order of work.

```yaml
stages:
  - id: basics
    name: Basics
    summary: What this stage delivers.
    features: [search, loans]
  - id: reminders
    name: Reminders
    features: [reminders]
```

- A stage `id` is path safe and unique in its concept; its address is `<concept id>/<stage id>`. `summary` is optional, and so is `notes`: longer Markdown (goals, decisions, open questions) written as a literal block (`notes: |`) after `summary`. The `stages` view shows and edits both, and the stage brief includes the notes. Keep the notes when you rewrite the stages list.
- Every stage feature must be in the concept's `features`, and a feature goes into at most one stage. Features in no stage are simply not planned yet.
- Dependency order: when a switch in a stage `requires` another switch of the same concept, that switch must be in the same or an earlier stage (`concept-stage-order`, error). A required switch in no stage gives the warning `concept-stage-unplanned-dependency`.
- Do not invent stages: propose the split, agree it with the user, then write the list with Edit and run `requil check .` until it reports no stage errors.
- `requil concept . <id> --stages` lists the plan, `requil concept . <id> --stage <stage id>` prints the brief of one stage for the coding agent.

Splitting the paths of a tree into sprints, together with the person:

1. Propose areas from the tree: `requil subtree . <kind/id>` shows a branch; an area is a step with the steps under it, up to the steps that have a plan of their own. Agree the areas and their order of work with the person.
2. Plan each area with `plannedBy` first: `requil concept area . <kind/id> --stage <stage id>` (or `--new-stage <name>`; `--concept <id>` or `--name <new concept>` when the project has more than one concept or none). It writes `plannedBy: <concept>/<stage>` on the first step; the steps below follow, and a nested area with its own plan keeps it. A stage may have no features. Run it with `--dry-run` first and show the plan. `--remove` clears a step's own plan.
3. Only when an area must be switchable (the concept should show or hide it in every view, not just in trees) add `--switch`: the area then gets a switch entity as the condition of its first step, and a new switch needs the required fields of its kind (`--set key=value`). The dry run shows the switch created or reused and the switches that join or move.
4. A stop gap (a screen built for one stage and removed or replaced later) gets `temporary`: `requil entity set . <kind/id> --set temporary=<concept>/<stage>` (the stage in which it leaves) or `--set temporary=true` while that is not decided. It applies to the step and the steps under it; the map after that stage no longer shows it, and the stage briefs say when to build and when to remove it.
5. An area may sit in an earlier stage than a `plannedBy` area it hangs under (for example a screen that stage 1 reaches through a temporary screen and a link, while its tree parent, a later menu, comes later): the map after the earlier stage lifts it to a root of its own. Under a switch area this does not work, the switch hides the whole branch: order those stages so that the child is not earlier (`concept-stage-tree-order`, a warning).
6. Run `requil check .` until it reports no stage errors and no `concept-stage-tree-order`.

## After an edit

```
requil check .
requil check . --no-write
requil index . --verify
```

`check .` exits with 0 when there are no errors and refreshes `INDEX.md`, `FORMAT.md` and `index/`. `--no-write` only checks; a stale index then gives the `index-stale` error. `index . --verify` exits with 1 when the index is stale.

Output: lines `ERROR <file>: <path>: <message>. [code]` and `warning ... [code]`, ending with `Errors: N, warnings: M.` Fix all errors that concern your files. Do not touch warnings that existed before your change unless asked. Table of codes and fixes: `reference/check-codes.md`. Field types and the kind schema: `../requil-new-project/reference/kinds.md`.

`requil check . --no-write --json` gives the counts and every finding on one line (`level`, `code`, `message`, `kind`, `id`, `file`) when you want to process them.

## Practice on a copy

The tracked examples (`examples/demo`, `examples/sandbox`) are test fixtures that must keep passing `check` with no findings. Practise and test on a copy in a temporary directory, unless the user explicitly wants to change the example.
