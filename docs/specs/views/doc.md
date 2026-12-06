# The `doc` view: a page made of blocks

The `doc` view is a plain scrollable page (no canvas, the zoom bar hidden) made of blocks. It reads data from one source entity and from the entities that this entity points to (`children` fields and `ref` lists). All texts, field names and classes come from the view file. Code: `requil/src/features/doc-view/`, schema: `requil/src/core/views/doc-view.schema.ts`.

## Top-level keys

| Key | Required | Meaning |
| --- | --- | --- |
| `id`, `name`, `type` | yes | `type: doc`. |
| `tabGroup` | no | The tab group, as in every view ([format.md](../format.md)). |
| `source` | yes | `{ kind, id }`: the entity from which the block paths are resolved. |
| `blocks` | no | The list of page blocks when the source entity exists. |
| `empty` | no | The list of blocks when there is no source entity. |
| `layer` | yes | The id of the page layer (in the DOM with the `bp-` prefix). The ready-made style in `base.css` has `migration-layer`. |
| `page` | yes | The class of the page container (in `base.css`: `mig`). |
| `link` | no | Links to entities in another view (below). |

DOM: `<section id="bp-<layer>"><div class="bp-<page>">blocks</div></section>` and a hidden `<div id="bp-bar" hidden>` (the view has no canvas, so the zoom bar is hidden).

## Paths and templates

- `items`, `field`, `when` are paths relative to the current scope (at the top the source entity, in a card the entity of the card, in a table row the list item). Paths work as in `@core/template` (`resolvePath`).
- A list of items (`items`): a field of type `children` gives the entities of the given kind (in the order from the field), a `ref` list gives the entities pointed to, any other list gives its items. Items with a presence condition (`when`/`unless` or the names from `conditions`) that is not met in the current switch state are skipped.
- Texts are `@core/template` templates (a string or a list of variants). In a list item the variable `{$item}` is the item itself (useful for lists of strings). In filter labels the variable `{$count}` is the number of matching items.

## Row parts (`parts`, `cell`)

| `type` | Keys | DOM |
| --- | --- | --- |
| `text` | `text` | text |
| `code` | `text`, `before`, `maxLength`, `optional` | `before` as text, then `<code>` with the text cut to `maxLength` characters. `optional: true` skips the whole part when the text is empty. |
| `small` | `text`, `optional` | `<small>` |
| `badge` | `field`, `label` (`enum` or `value`), `className` (default `badge`), `prefix`, `map` | `<i class="bp-badge bp-<class>">`. The class is `map[value]` (when there is a `map`, a missing entry gives no class) or `prefix` + value. The text with `label: enum` is the label of the value from the field definition of the kind (`values[].label`), with no label the value itself; with `label: value` the value itself. |
| `link` | `field`, `separator` | A link to an entity (below). When the field is a list, the links are joined with `separator` (default: a space). |

## Links to entities

```yaml
link: { kind: table, view: model, attribute: go-table, className: go-inline, separator: ".", empty: "-" }
```

The part before the first `separator` is taken from the field value. If it is the `id` of an entity of the kind `kind` that exists in the project in any switch state, the result is `<button class="bp-<className>" data-<attribute>="<id>">value</button>`, and a click leads to the entity in the view `view` (store: `navigate`, the target view centers and highlights the entity). Otherwise plain text stays (an empty value gives `empty`).

"Exists in any state" is computed purely from the data: the base entities of the kind `kind`, the entities embedded in switches through `add` and `merge` overlays of that kind, and the map keys of `extend` overlays of that kind (`possibleEntityIds` in `model/possible-entity-ids.ts`; the engine has no such function).

## Blocks

| `type` | Keys | DOM |
| --- | --- | --- |
| `heading` | `text`, `level` (1-6, default 1) | `<h1>` ... `<h6>` |
| `paragraph` | `text`, `className` | `<p>` |
| `chips` | `items`, `parts`, `className` | `<div>` with a `<span>` per item, the parts inside |
| `steps` | `items`, `title`, `text`, `note`, `className` | `<ol>`, in each point `<b>` (title), `<span>` (text), `<em>` (note) |
| `filters` | `id`, `items`, `field`, `attribute`, `options`, `className` | `<div>` with a button per option: `data-<attribute>="<value>"`, `aria-pressed`, a label with `{$count}`. The option `all: true` does not filter and counts all items. The selected value is in the view state under the key `id` (`ui/state.json`, `views.<view id>.<filter id>`), by default the first option. |
| `cards` | `items`, `filter`, `className`, `classFrom`, `tag`, `title`, `badge`, `text`, `links`, `table`, `list` | A card per item (after the filter `filter`, which is the `id` of a `filters` block), described below. |
| `table` | `items`, `columns`, `rowClass`, `className` | `<table>`; `<thead>` only when some column has a `header`; a row per item, a cell from the `cell` parts. An empty list gives no table. |
| `list` | `items`, `text` (default `{$item}`), `className` | `<ul>` with `<li>`. An empty list gives nothing. |
| `section` | `title`, `className`, `when`, `blocks` | `<section>` with an `<h2>` and the blocks inside. With `when` the section disappears when the given list is empty or the field is empty. Sections do not nest. |

`classFrom` and `rowClass`: `{ field, prefix, map }`, the class is `map[value]` or `prefix` + value.

Card:

```html
<article class="bp-<className> bp-<classFrom>">
  <header><h2><span class="bp-<tag.className>">tag</span>title</h2><i class="bp-badge ...">badge</i></header>
  <p>text</p>
  <div class="bp-<links.className>">links.prefix link link</div>   (when the links field is not empty)
  <table>...</table>                                              (when the table has rows)
  <ul class="bp-<list.className>">...</ul>                        (when the list is not empty)
</article>
```

`tag`: `{ field, map, fallback, className }`, the text is `map[value]` or `fallback`.

## Stage highlight

While stages are lit ([../concepts.md](../concepts.md), "Highlighting stages across the app"), the cards of a `cards` block and the items of a `steps` block whose value belongs to a lit stage (its plan, read through its parents in the template scope, or a condition inside it) get `data-bp-stage-lit` and an accent bar in the concept color; the others are dimmed (`data-bp-stage-dim`). Headings, paragraphs, chips, tables and lists are not marked.

## Example

Full example: `projects/reference-project/views/migration.yaml` (the "Migracja" tab of the reference page).

```yaml
id: plan
name: Plan
type: doc
layer: migration-layer
page: mig
source: { kind: plan, id: main }
blocks:
  - { type: heading, text: Plan }
  - type: section
    title: Ryzyka
    className: mig-block
    when: risks
    blocks:
      - { type: list, items: risks }
```
