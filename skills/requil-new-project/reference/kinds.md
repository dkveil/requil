# Kind definition (`kinds/<kind>.yaml`)

Schema in the code: `src/core/schema/kind-def.schema.ts`, `field-def.schema.ts`. Full description: `docs/specs/requil-spec.md` chapter 5 and `docs/specs/format.md`.

## Kind keys

| Key | Default | Meaning |
| --- | --- | --- |
| `id` | required | equal to the file name |
| `name` | required | singular name |
| `plural` | none | plural name (in `INDEX.md`) |
| `description` | none | the first sentence goes into `INDEX.md` |
| `idField` | `id` | the key that holds the id in the data; `false` = the id is only in the file name |
| `idFrom` | none | id template for `import-json` when `idField: false` |
| `summary` | none | summary template for `index/entities.tsv` (a string or a list of variants) |
| `fields` | `{}` | a map `name -> field` |
| `sections` | none | a list `{ field, heading, type: list | text }`: fields written as `## heading` |
| `open` | none | `true` = unknown keys without warnings |

## Field types

Every field can have `required: true`, `description` and `export: false` (a top-level field left out of the JSON export).

| `type` | Additional keys | Value in the entity |
| --- | --- | --- |
| `string` | | text on one line |
| `text` | | longer text; wikilinks work |
| `number`, `boolean` | | a number, `true`/`false` |
| `url` | | one absolute http or https URL; cards show it as an icon (a Figma mark for figma.com) |
| `enum` | `values: [{ value, label }]` | one of the `value`s |
| `ref` | `kind` or `kinds: [..]`, options below | `id`, `alias:id` |
| `list` | `of: <field>` | a YAML list |
| `object` | `fields`, optionally `open: true` | a map |
| `map` | `of: <field>`, optionally `keys: { kind }` | a map `key -> value`; with `keys` the keys are entity ids |
| `children` | `kind` | a list of ids of child entities (hierarchy, `index/tree.tsv`) |
| `embed` | `kind` | a whole entity of another kind inside |
| `any` | | no validation (avoid) |

## `ref` field options

- `item: list.key`: the value is the key of a list item in the entity from the neighboring `ref` field of the same kind; an `item` edge to `kind/id#list.key`.
- `by: field`: the value points to an entity by the value of its field instead of the `id` (for example an anchor); a value repeated in several entities is the `ref-by-ambiguous` error.
- `also: [a, b]`: allowed values that are not entities; no finding and no edge.
- `separator: "."` (with `item`): a value `id.item` in one text; an `item` edge to the item, a bare `id` gives `ref`.
- `loose: true`: allows plain text; a value `word.word` whose beginning is not an entity id gives the `ref-loose-suspect` warning.
- `parent: true`: the field points to the parent; the index builds the hierarchy from it (`index/tree.tsv`, `requil path`, `requil subtree`), the same as from a `children` field. Set it on the field that the `tree` view uses as `parent`.

The shared fields `state`, `evidence`, `aliases` and the `when`/`unless` conditions work without a declaration (do not add them to `fields`).

## Templates (`summary`, view titles)

- `{field}`, `{field.subfield}`; a `ref` field jumps to the referenced entity: `{area.name}`, `{lane.id}`.
- `{list|join}` joins with a comma, `{list|count}` gives the length, `{field|cut:120}` cuts the text to 120 characters at a word boundary and appends `...` (filters can be chained: `{areas|join|cut:130}`).
- `^` is the parent scope (`{^title}`) in templates evaluated on a list item.
- A list of templates is variants: the first one in which every path has a value wins; when none does, the last one.
- No conditions, loops or functions.
- An `enum` field in a template: `{field}` gives the raw value (`novel`), `{field|label}` the label (`Novel`); `list` columns with `field:` show the label. `{reference|label}` gives the summary of the target entity (the `summary` template of its kind) or its `id`. A wikilink in a field used in a template stays in the summary as `[[kind/id]]`.

## A good `summary`

- One sentence, 40 to 140 characters, with context that tells the entity apart from its neighbors: `"{name} ({area.name}): {purpose|cut:100}"`, not just `"{name}"`. `check` warns: `summary-short` (below 20 characters), `summary-long` (above 160), `summary-duplicate` (the same summary in two entities of a kind).
- The last variant without optional fields, so that every entity has a summary (otherwise `summary-empty`).
- Do not put long sections in: the summary must fit in a line of `entities.tsv`.

## Models from the shipped packs and templates

- Columns with a foreign key: `templates/packs/data-model/kinds/table.yaml` (a list of objects, `fk: { type: ref, kind: table }`).
- A decision with sections: `templates/packs/decision-log/kinds/decision.yaml`.
- Hierarchy through a reference to the parent (`parent: { type: ref, kind: step, parent: true }`, `stage: { type: ref, kind: stage, parent: true }`) and references to several kinds (`kinds`): `templates/packs/user-flows/kinds/step.yaml`, `templates/projects/product/kinds/*.yaml`, `templates/projects/product-model/kinds/module.yaml`.
- Switches with overlays (`embed`, `map` with `keys`): `../requil-views/examples/kinds/option.yaml`.
