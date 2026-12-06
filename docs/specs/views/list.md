# The `list` view

A table of the entities of the given kinds with filters, sorting and a details panel on the right. The edit form of an entity opens from the details panel. Code: `requil/src/features/list-view/` (configuration schema: `requil/src/core/views/list-view.schema.ts`) and `requil/src/features/entity-editor/`.

## Example

```yaml
id: katalog
name: Katalog
type: list
kinds: [module, service, external, decision, table, concept, stage]
title: ["{name}", "{id}"]
subtitle: ["{summary}", "{goal}"]
columns:
  - { label: Nazwa, template: ["{name}", "{id}"] }
  - { label: Rodzaj, source: kind }
  - { label: Stan, field: state }
  - { label: Etap, field: stage }
  - { label: Opis, template: ["{summary}", "{goal}"], wide: true }
filters:
  - { field: stage, label: Etap }
  - { field: concept, label: Koncept }
sort: { column: 0, dir: asc }
```

## Keys

| Key | Default | Meaning |
| --- | --- | --- |
| `kinds` | required | The list of entity kinds shown in the table. Row order without sorting: the kinds in this order, within each kind the order from `_order.yaml`. |
| `columns` | one column `Id` | The table columns (below). |
| `title` | `{id}` | The template of the entity title: the details heading, the labels of links to entities, the option labels in filters and in the `ref` fields of the form. It can be a list of variants. |
| `subtitle` | none | The template of the paragraph under the details heading. |
| `filters` | `[]` | Filters by field value: `field` (a dotted path) and `label`. The options are the values that occur in the entities; `enum` shows the label, `ref` the title of the entity pointed to, a list gives a separate option for every item. |
| `sort` | none | The initial sorting: `column` (the column index from 0) and `dir` (`asc` or `desc`). |
| `stateFilter` | `true` | A filter of the common field `state` (the values `built`, `planned`, `concept` and "None"). |
| `editable` | `true` | The "Edit" and "Delete" buttons in the details and the "New" button in the toolbar. |
| `common` | `{ state: state, evidence: evidence }` | The key names of the common fields. |
| `labels` | shell texts | Interface texts: `kind`, `state`, `evidence`, `search`, `all`, `none`, `empty`, `pick`, `backrefs`, `edit`, `delete`, `addedBy`, `readOnly`, `count`. |
| `detailsWidth` | `380` | The width of the details panel in pixels. |

A column has a `label` and one value source:

- `source: id` or `source: kind` (the entity id or the kind name from the definition),
- `field: <path>`: the field value formatted according to the kind definition (`enum` gives the label, `ref` the title of the entity pointed to, `boolean` "yes" or "no", a list its items separated by commas),
- `template: <template>`: a text template (section 6 of the spec).

Column options: `mono: true` (a fixed-width font), `wide: true` (a wider column with smaller text).

## Behavior

- The rows are the effective state of the engine (`engine.effective`), without the entities turned off by `when` and `unless` conditions. Entities added by a switch are marked with a color and their details say which switch added them; they cannot be edited.
- Search looks through the id and the texts of all columns (every word must occur).
- A click on a column header toggles the sorting: ascending, descending, initial. Empty values are always at the end.
- The details show the fields of the entity in the order from the file. A field with a body section has the section heading. Lists of objects are a small table, objects a key and value list. List items from switch overlays are marked, removed ones are struck through.
- A reference (`ref`, `children`, `map` keys) is a link: a click calls `navigate` of the store and leads to the first view whose configuration lists the kind of the entity; the list view then selects the entity, clears the filters and scrolls to the row. A reference to another project (`alias:id`) is read-only, marked with the alias.
- "Referenced by": the entities of the project whose `ref` fields, `children` fields or `map` keys point to this entity.
- Common fields: `state` as a tag next to the heading, `evidence` as a list of entries.
- The view state (filters, text, sorting, selected entity) is saved in `ui/state.json` under `views.<view id>`.
- `Enter` on a focused row or a double click opens the entity page ([../page.md](../page.md)); `Space` selects or deselects the row. Fields of type `text` are rendered as Markdown in the details.
- The DOM identifier of a row: `bp-list-row-<kind>-<id>` (characters other than letters, digits, `-` and `_` replaced with `_`). The view registers the capabilities `isEntityShown` and `domId` for the panels.

## Stage highlight

While stages are lit ([../concepts.md](../concepts.md), "Highlighting stages across the app"), a row whose entity belongs to a lit stage (its plan, a condition inside it, or a lit feature that adds it or its items) gets `data-bp-stage-lit` and an accent bar in the concept color on its first cell; the other rows are dimmed (`data-bp-stage-dim`, a little brighter than the canvas dimming so the text stays readable).

## Edit form

The form is built from the kind definition:

- scalar fields: `string` (a text field), `text` (a multiline field), `number`, `boolean` (a checkbox), `enum` (a list of values), `ref` without `item` (a pick from the entities of the given kinds; an `alias:id` reference is read-only),
- the common field `state` (when the kind does not define it itself),
- descriptive sections: `text` as a multiline field, `list` as one bullet per line.

Compound fields (`list` without a section, `object`, `map`, `children`, `embed`) are not edited in the form. Saving sends only the changed fields (`set`, and a cleared field as `unset`) through the `patchEntity` action; the server changes the given keys through the Document API of the `yaml` library, so YAML comments, key order, free notes and sections outside the definition stay. Proof: `node tests/editor/run.mjs`.

## Creating and deleting

- The toolbar has a "New <kind name>" button when the view lists one kind, or "New…" with a small menu of the kinds when it lists several. The command palette has a "New <kind name>…" command for every kind of the project.
- Both open the edit form in create mode in the shared dialog: the required fields first (and the title field), the rest under "More fields" when the kind has more than five fields, plus an optional "Id" whose placeholder is the id that will be derived from the title. Saving sends the filled fields to the create route ([../format.md](../format.md), "App API"); the server refuses invalid data with the `check` findings, which the form shows. After saving the list selects the new row; from the palette the first view that shows the kind selects it, and without such a view the page opens.
- "Delete" in the details header opens a confirmation dialog that names the entities that still link to this one (from the project index, every relation except mentions). Without such links it says so and deletes; with them the button reads "Delete anyway" and the delete is forced, which leaves their links broken for `check` to report.

## Link autocomplete

In the multiline fields of the form (text fields, list sections, the body field) and in the single line text fields, typing `[[` opens a small popup at the caret with the link targets of the project index: entities grouped by kind, then features (inserted as `@feature/<id>`), concepts and stages. Typing filters them by id and title; every word must match. The arrow keys (the shared menu stepping), `Enter` or `Tab` insert the full link (`[[kind/id]]`, `[[@feature/id]]`, ...) through the browser's text insertion, so undo takes it back; `Escape` closes the popup, keeps the text and does not close the dialog or the page. A composition in progress (IME) never opens or drives the popup.
