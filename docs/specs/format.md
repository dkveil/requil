# Project file format and CLI

A supplement to sections 3, 4, 5, 9 and 10 of the spec (`requil-spec.md`). It describes what the code in `src/core/format`, `src/core/bundle`, `src/core/lint`, `src/core/assemble`, `src/core/agent-docs`, `src/server/project-fs` and `src/cli` does.

## Entity file

`entities/<kind>/<id>.md`:

```markdown
---
id: client-removal
name: Usunięcie konta klienta
related: []
question:
context:
options:
  - { label: Zakończyć powiązanie, effect: Historia biura zostaje. }
recommendation:
---

Wolna notatka: tekst przed pierwszą sekcją.

## Pytanie

Co robimy z powiązaniami klienta?

## Kontekst

- Pierwszy punkt.
- Drugi punkt.

## Rekomendacja

Zakończyć z przyczyną.
```

Writing rules (this is what `serializeEntityFile` does):

- The frontmatter is written without line wrapping. Key order is the order of the fields in the data and in the JSON export.
- A list of small maps of scalars only is written in flow style, one map per line (`- { name: id, type: bigint, pk: true }`). A map is small when its written form has up to about 120 characters. A list in which at least one item is too long or has nesting stays in block style.
- A field with a section (`sections` in the kind) goes to the body if it can be written without loss. Otherwise it stays in the frontmatter. Without loss means: a text without a newline, without spaces at the edges and not starting with `#`; a list of non-empty texts of that kind. A nested field (`details.today`) goes to the body only together with the whole `details` object, when every key of it has a section and every value can be written.
- A field moved to the body leaves a placeholder `key:` in the frontmatter in its place. The order of the subkeys (`today`, `value`, ...) follows the order of the sections in the file.
- A section with a heading and no content is `[]` or `''`. A missing heading means a missing field. A placeholder without any section disappears on load.
- A `null` value in a field with a section does not survive a write (a placeholder without a section means a missing field).

Reading rules (`parseEntityFile`):

- A section heading is a line `## Text`. A section declared in the kind is read according to its type: `list` (every non-empty line `- text` is one string; a line without `- ` is taken too, with a warning) or `text` (non-empty lines joined with a space).
- Text before the first heading and sections outside the definition are free notes (`notes`). They do not go into the data or the export, and a write preserves them.

Editing (`patchEntityFile`, `patchEntity`): `set` (a dotted path, for example `screen.title` or `fields.2.name`), `unset`, `sections` (`field: value` or `null` to remove the section). It changes only the given keys through the Document API of the `yaml` library: YAML comments, key order, free notes and the other sections stay. Exactly one empty line stays between the blocks of the body. Flow collections keep the padding style the front matter uses most (`[a, b]` or `[ a, b ]`). The CLI command `entity set` applies the same patch.

## Body field (`body`)

```yaml
id: note
name: Note
body: content
fields:
  title: { type: string, required: true }
  content: { type: text }
```

A kind with `body: <field>` keeps the whole Markdown body of the file in that field, for notes and pages: headings, lists, tables and code stay inside it, there are no sections and no free notes. `body` and `sections` exclude each other.

- Reading: the text after the closing `---`, without one leading and one trailing newline, is the value. An empty body leaves the field out (or keeps a value from the frontmatter). A field both in the frontmatter and in a non-empty body is the warning `body-duplicate`; the body counts.
- Writing (`serializeEntityFile`): the frontmatter without the field, an empty line, the value and a newline. A file in this form gives the same bytes after `parse -> serialize`.
- Editing (`patchEntityFile`): `set` or `unset` of the field rewrites only the body; other keys change the frontmatter and keep the body. The edit form shows the field as a multiline text.
- Lint: `kind-body-sections` (an error) when the kind also has `sections`, `kind-body-field` (an error) when the field is missing or is not `text` or `string`.
- The body field is prose for the index: its wikilinks give `link` edges with the field name as the path.

## Link targets: features, concepts and stages

Beside entities a `ref` field and a wikilink can point to the parts of the product that are not entity files:

| Target kind | Value in a `ref` | Wikilink | Index address |
| --- | --- | --- | --- |
| `@feature` | the switch id (or a choice id) | `[[@feature/<id>]]` | the switch entity, `<switch kind>/<id>` |
| `@concept` | the concept id | `[[@concept/<id>]]` | `@concept/<id>` |
| `@stage` | `<concept id>/<stage id>` | `[[@stage/<concept>/<stage>]]` | `@stage/<concept>/<stage>` |

```yaml
features: { type: list, of: { type: ref, kind: "@feature" } }
stage: { type: ref, kind: "@stage" }
```

- The `@` prefix cannot collide with a kind id (a kind is a file name in `kinds/`), so a project may still have its own kind called `feature`. `@feature` always means the switches of `switches.yaml`, whatever the switch kind is called, which lets packs and templates point at features without knowing the project.
- `check` validates such values like entity references (`ref-missing` for an unknown switch, concept or stage) and accepts the target kinds in `kind` and `kinds` of a `ref` field only (not in `children`, `map` keys or `embed`). Wikilinks to an unknown target are `link-missing`.
- The edit form offers the switches, concepts or stages as options; the `list` view and the page show them as links.

## Link fields (`url`)

```yaml
figma: { type: url, description: Link to the design frame. }
```

- Value: one absolute URL with the `http` or `https` scheme and a host, without spaces around it. Anything else is the error `url-invalid` in `check`, `entity new`, `entity set` and the edit form. The edit form shows the field as a one line text.
- Display, with no view configuration: every card of an entity with a filled `url` field shows a small icon button per link (the shared `LinkIcons` component: `a.bp-link-icon` with `target="_blank"`, `rel="noopener noreferrer"`, `data-link-field` and `data-design` for figma.com). The icon is a Figma mark for `figma.com` and its subdomains and a generic external link icon otherwise; its tooltip and accessible name are the field name and the host, for example `figma (figma.com)`. Pressing it opens the link and does not select, drag or open the card. It appears in the tree view (compact node, full card, node panel header), on board cards (`graph`), on status board cards (`kanban`), in the first cell of list rows and, with its host, on the entity page and in the details panel. HTML card templates (`templates/cards`) do not get the icon inside the sanitized template; the board draws it over the corner of the card instead.
- Pasting: the details panel and the entity page list the `url` fields of the entity. An empty one offers "Add link", a filled one "Change" and "Clear"; the URL goes through the shared name dialog (an input of type `url`), is validated and saved through the entity patch path (the same as `entity set`). Entities that come from an overlay are read only.
- Index and `FORMAT.md`: the field shows as `url` in `index/format/<kind>.md`, and `FORMAT.md` names the url fields of the project. The code reads link fields through `linkFieldsOf(kind, data)` from `@core/data`.
- Mapping: when a project has `url` fields, `map-brief` and both formats of `hook` add a "Design links" section ([mapping.md](mapping.md)).

## Entity kind: extensions

- `export: false` on a top-level field of a kind: the field stays in the entity file, the index and the UI, but the JSON export (`requil export`, `exports/<name>.yaml`) leaves it out. Meant for fields that only steer the tool, such as a tree view's scope marks or design links, in projects whose export must keep its shape. `FORMAT.md` shows it as `kept out of exports` next to the type.
- `idFrom`: an id template for a kind with `idField: false`, used by the JSON import, for example `"{source}-{table}"`. The result goes through slugify (up to 48 characters), and repeats get `-2`, `-3`.
- `summary`: the template of the entity summary in `index/entities.tsv` (the `core/template` engine): a string or a list of variants (the first variant with filled fields wins). It substitutes `{field}` and `{field.subfield}`, walks through references (`{lane.name}`), and knows the filters `|join`, `|count`, `|label`, `|plain` (drops the markup of wikilinks, which become their text or target, of Markdown links, headings, bold and code, and folds whitespace) and `|cut:N` (cuts the text to N characters at a word boundary and appends `...`; filters can be chained, for example `{areas|join|cut:130}` or `{goal|plain|cut:120}`). An empty result is the warning `summary-empty`, a summary shorter than 20 characters `summary-short`, longer than 160 `summary-long`, the same summary in two entities of one kind `summary-duplicate`.

## Hierarchy through a reference to the parent (`ref` with `parent: true`)

```yaml
stage: { type: ref, kind: stage, parent: true }
```

A top-level field of a kind with the type `ref` and `parent: true` points to the parent of the entity. The agent index builds the hierarchy from it in the same way as from the `children` field of the parent: `index/tree.tsv`, `path`, `subtree`, conditions inherited from ancestors (`^`) and the "Hierarchies" line in `INDEX.md` (`decision.stage -> stage (parent)`). The edge in `edges.tsv` stays a `ref` relation (child -> parent). The core reads this option from the kind definition, with no dependency on views; a `tree` view with the key `parent: <field>` should point to the same field. Set in `projects/product-model` and in the template `templates/projects/product-model` (the `stage` field).

## Reference to a list item (`ref` with `item`)

```yaml
links:
  type: list
  of:
    type: object
    fields:
      table: { type: ref, kind: table }
      field: { type: ref, kind: table, item: fields.name }
```

`item: <list>.<key>` means: the value is the `key` of one of the items of the list `<list>` in the entity pointed to by a neighboring `ref` field of the same kind (here `table`). When the list is a list of texts, `item` is just the name of the list. Lint:

- no neighboring field that points to an entity: an error,
- no such item: a warning, because the item may be added by an overlay of another entity. Lint does not warn when the same entity adds the item itself in a `map` field with keys of that kind (for example a feature adds a field to a table and refers to it at the same time).

## Typed references (`ref` with `by`, `also`, `separator`, `loose`)

```yaml
ref: { type: ref, kind: step, by: anchor, also: [landing] }
target: { type: ref, kind: table, item: fields.name, separator: ".", loose: true }
```

- `by: <field>`: the value points to the entity of the target kind whose field `<field>` has that value (instead of the `id`). Lint reports that no such entity exists (`ref-missing`) and a value that repeats in the field `<field>` of several entities of the target kind when some reference uses it (`ref-by-ambiguous`, an error), the index gives a `ref` edge to the entity found, and templates (`{ref.title}`) and `findReferenced` follow this field. The `by` field must exist in the target kind (`kind-ref-option`).
- `also: [value, ...]`: allowed values that are not an entity (for example an anchor resolved by the view). Lint does not report them and the index creates no edge.
- `separator: "<character>"` (with `item: <list>.<key>`): the value is `id<character>item` in one text, for example `account.email`. The entity is the longest prefix before a separator that is an entity id (an id can contain the separator). The item is looked up in the list `<list>` by the key `<key>`; a missing item is the warning `ref-item-missing`, unless the item is added by any entity in a `map` field with keys of that kind (a switch overlay). The edge in the index: `item` to `kind/id#<list>.<item>`, and when the value is just the `id`, `ref` to `kind/id` (every target with `#` has the `item` relation).
- `loose: true`: allows plain text. A value that is empty or does not start with the id of an existing entity is skipped, with no finding and no edge. The item is then the leading characters of the key (letters, digits, `_`, `-`), so `workspace.started_at (fallback)` points to the item `started_at`. A value of the form `word<separator>word` without spaces whose beginning is not the id of any entity gives the warning `ref-loose-suspect` (a likely typo, for example `acount.status`).
- A `ref` field with `separator` and `required` can be the natural key of a list item (like a `string` field).
- The editor in the UI: the list of values for a field with `by` is the values of that field in the target entities plus `also` (`refOptionValues` from `@core/data`).

## View file: common fields

Every `views/<id>.yaml` has `id` (equal to the file name), `name` and `type`, then the keys of its type ([views/](views/)). One more key is common to every type:

- `tabGroup`: the display name of a tab group, for example `tabGroup: Reference`. Views with the same value share one tab in the bar; there is no separate group entity, and the tab order still follows `views` in `project.yaml` (the group tab stands where its first member is). It is a non-empty string (after trimming) of at most 40 characters; anything else is the error `view-invalid`. The tree view's `group` key is a different thing (a decoration of nodes), which is why the tab group has its own name.

## Lint (`checkProject`, `lintBundle`, `checkBundle`)

`checkBundle` = the findings of loading (`bundle.findings`) and of lint. `checkProject` (`@core/views`) = `checkBundle` + validation of `switches.yaml` (the schema and cycles in `requires`: the error `requires-cycle`) + `details.yaml` + the configuration of every view. This one function is used by the CLI `check` and by the findings panel in the UI (computed once per project load). Lint checks:

- YAML syntax, the schema of `project.yaml`, of kinds and of views; the id of a kind and of a view matching the file name; `body` of a kind (`kind-body-sections`, `kind-body-field`),
- entity id: a valid file name (letters, digits, `-`, `_`, `.`, no leading dot, up to 96 characters), the `idField` field equal to the file name. The same pattern applies on write: creating an entity from the UI and `import-json` reject an invalid id with the error `id-invalid` and write nothing,
- `_order.yaml`: unknown ids, repeats, entities outside the list (warnings),
- field types, required fields, `enum` values, unknown keys (a warning, unless `open: true`),
- every `ref` (also with `by`, `also`, `separator`, `loose`, and to `@feature`, `@concept` and `@stage`), `children` and `map` keys with `keys`; `alias:id` references to projects from `uses` (unknown alias: an error, project not loaded: a warning),
- `embed` entities are registered as entities of their kind, so they can be referenced; a repeated id warns, unless `switches.yaml` has a `merge` overlay for that kind,
- a child pointed to by several parents (a warning),
- tracked repositories: a repeated `id` in `repos` of `project.yaml` (the error `repo-duplicate`),
- common fields at every level: `state` from the list, `state: built` without `evidence` (a warning), the shape of `evidence`, `repo` in an evidence entry declared in `repos` (the error `evidence-repo-unknown`), `plannedBy` pointing to a concept of the project and its stage or feature (`planned-by-type`, `planned-by-unknown`; see [mapping.md](mapping.md)), `temporary` as `true` or a stage address (`temporary-type`, `temporary-unknown`), `aliases` as a list of texts, conditions (`conditions.when` and `conditions.unless`) pointing to an existing entity of the kind `kind` from `switches.yaml`. When a project uses presence conditions and has no `switches.yaml` with the `kind` field, the conditions are not checked (the warning `switches-missing`). A project without conditions does not get this warning.

## JSON export (`exports/<name>.yaml`)

```yaml
indent: 1
root:
  - { key: tables, kind: table }
  - { key: choices, kind: choice, as: map }
  - { key: tree, kind: step, roots: true }
  - { key: migration, kind: migration, as: single, id: plan }
ids: {}
```

- `as: list` (default): an array of entities in the order of `_order.yaml`; `roots: true` takes only the entities that are nobody's child.
- `as: map`: an object `id -> data` (the `idField` field is skipped).
- `as: single`: one entity (`id`) as an object.
- `children` fields are expanded recursively into full objects in place of the key.
- `indent`: the indentation of `JSON.stringify`.
- `ids`: optional id templates per kind, taking precedence over `idFrom` from the kind.

`assemble` builds the document, `disassemble` splits it back into entities and orders. The key order of every object passes both ways unchanged.

## App API: entity routes

The dev server serves the app's API under `/api/projects/<project id>/`. The entity routes:

| Route | Body | Result |
| --- | --- | --- |
| `POST entities/<kind>` | `{ id?, data }` | Creates an entity. Without `id` the id is a slug of the kind's title field (`name`, `title`, otherwise the first required or first `string` field; the kind id when it is empty), made unique with `-2`, `-3`. Blank values are dropped, the keys go in the order of the kind's fields, and the file is written by `serializeEntityFile` (front matter, sections or the body field). The id is appended to `_order.yaml` through the Document API; a kind without the file gets one only when it already has entities (otherwise `check` would warn `order-missing`). The project is validated with the new file the way `check` does it, and the errors of the new entity refuse the write: `400 { error, findings }`. An invalid id is `400` (`id-invalid`), an existing one `409`, an unknown kind `404`. Success: `201 { kind, id }` and the generated index is refreshed. |
| `POST entities/<kind>/<id>` | the data | The same create with an explicit id (the older form). |
| `POST tree-steps` | `{ kind, id?, data, parent?: { kind, id, field, after? }, orderAfter?, targetAnchor?: { kind, id, field, value } }` | Creates an entity as a step of a tree in one validated write (`stageTreeStep` and `writeTreeStep` in `src/server/project-fs/tree-step.ts`): the new entity as in `POST entities/<kind>`; with `parent` its id goes into the list `field` of the parent, right after `after` when that id is in the list, else at the end; `orderAfter` puts the id right after that id in `_order.yaml` instead of at the end; `targetAnchor` first sets the anchor `field` of the target to `value` when it has none (a new transition can then point at it). Each touched entity is validated with the others' new files the way `check` does it, nothing is written on a refusal (`400`, `404`, `409` with the reason). Success: `201 { kind, id, written }`. The `tree` view uses it for its add actions ([views/tree.md](views/tree.md)). |
| `PATCH entities/<kind>/<id>` | `{ set?, unset?, sections? }` | `patchEntity`: only the given keys change (comments, key order, notes and other sections stay). The status board uses it with one key. |
| `DELETE entities/<kind>/<id>[?force=true]` | none | Deletes the file and its `_order.yaml` line, and removes its id from every `children` field that lists it (the parent is patched in the same request, through the entity patch path, so the list keeps its style). While other entities point at it (any index relation except `mention`, not counting the `children` lists that are cleaned) it refuses with `409 { error, referrers }` unless `force` is given. |

The CLI mirrors the first and the last: `entity new` and `entity rm` (below).

## CLI

`node bin/requil.mjs <command>` or `npm run requil -- <command>`:

- `check <directory> [--no-write]`: `checkProject` (loading, validation, lint, `switches.yaml`, `details.yaml`, views), the evidence files of tracked repositories with a local checkout (`evidence-file-missing`, see [mapping.md](mapping.md)) and the plugin rules (loading and every rule separately: an exception in a rule is the error `plugin-rule-error` with the rule id, findings outside the schema are `plugin-rule-invalid`), wikilinks and summaries (`link-missing`, `link-alias`, `link-ambiguous`, `summary-*`), printing the findings, writing the agent index (`INDEX.md`, `FORMAT.md`, `index/`). `--no-write` does not write and reports `index-stale` when the index is out of date. Exit code 1 when there are errors.
- `export <directory> <name> [--out file]`: the JSON document to the output or to a file.
- `import-json <directory> <name> <file.json | file.html#scriptId>`: splits the document into entity files. It deletes and rewrites the `.md` files and `_order.yaml` only of the kinds covered by the export (the kinds from `root` and their `children`). Free notes of existing files with the same id stay.
- `index <directory> [--verify]`: only writes the index; `--verify` writes nothing and ends with exit code 1 when the index is out of date.
- `find`, `list`, `show`, `card`, `refs`, `path`, `subtree`, `impact`: queries for agents, `new`: a new project; described in [agent-index.md](agent-index.md).
- `concept <project dir> [concept id] [--features a,b,c | --selected]`: the list of concepts or the brief of one concept; see [concepts.md](concepts.md).
- `concept area <project dir> <kind/id> [--concept <id> | --name <name>] [--stage <id> | --new-stage <name>] [--remove] [--dry-run]`: plans an area of a tree into a concept and stage with `plannedBy` on its first step; with `--switch` (and `--set key=value`) it gives the area its own switch instead; see [concepts.md](concepts.md).
- `map-brief <project dir> [--repo <id>] [--since <rev>]` and `hook <project dir> --repo <id> [--format skill|agents] [--out <file>] [--force]`: the brief for updating the map after changes landed on the main branch and the instructions for application repositories; see [mapping.md](mapping.md).
- `entity new <project dir> <kind> [--id <id>] [--under <kind/id>] [--after <kind/id>] [--set key=value ...]`: creates an entity through the same planner as the create route (a list field takes comma-separated values, `number` and `boolean` fields are converted); validation errors print the findings, an existing id or an unknown kind refuses; exit code 1 and nothing written in every refusal. With `--under` or `--after` it goes through `POST tree-steps`: `--under <kind/id>` adds it as a child of that entity in the same validated write: appended to the parent's `children` field for its kind (or, without one, the new entity's `ref` field with `parent: true` is set to the parent); `--after <kind/id>` places it right after that sibling in the parent's list (the parent is found from the sibling when `--under` is missing), or, for a root, right after it in `_order.yaml`. An unknown parent or sibling, or a parent that cannot hold the kind, is exit code 1. `entity rm <project dir> <kind/id> [--force]`: deletes it and removes it from the `children` lists that hold it (printed as `removed from the children list of <files>`), refused with the list of referrers while others point at it. Both refresh the index.
- `pack list`, `pack show <pack id>`, `pack add <project dir> <pack id> [--samples] [--skip-existing] [--dry-run]`: kind packs from `templates/packs/` added to an existing project, with a plan, refusal on missing kinds or conflicts, and the `packs` record in `project.yaml`; see [packs.md](packs.md).
- Every command has a list of allowed flags (`src/cli/command-flags.ts`); an unknown flag ends with exit code 1 and suggests the closest one.

The agent index ([agent-index.md](agent-index.md)): `INDEX.md` (the project map with recipes and the line `Source: sha256:<12>`), `FORMAT.md` (the common format rules), `index/format/<kind>.md` (the fields of the kind one per line and a trimmed example), `index/entities.tsv`, `index/edges.tsv`, `index/tree.tsv`, `index/impact.tsv`. All of them are deterministic (no dates), so a diff shows only real changes. Project loading and change watching skip `index/`, `INDEX.md` and `FORMAT.md`.

`project.yaml` can enable mentions (unlinked ids in text, the `mention` relation): `index: { mentions: { kinds: [table], compoundOnly: true } }`. Wikilinks `[[kind/id]]`, `[[@feature/id]]`, `[[@concept/id]]`, `[[@stage/concept/stage]]` and `[[target|text]]` in sections, free notes, the body field and `text` fields give the `link` relation.

## Round-trip test

`npm run test:roundtrip`: assembles `projects/reference-project` with the `schema` export and compares it byte for byte with the `schema` script from `reference/reference-project/db-playground.html`; it checks that `parse -> serialize` of every entity file gives an identical file, and that `patchEntityFile` preserves comments, key order and notes.
