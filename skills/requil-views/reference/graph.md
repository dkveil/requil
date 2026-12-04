# The `graph` view in short

Full description: `docs/specs/views/graph.md`. Schema: `src/core/views/graph-view.schema.ts`.

## Skeleton

```yaml
id: architecture
name: Architecture
type: graph
home: { x: 20, y: 80, z: 1 }
autoLayout: { label: Arrange, title: Arrange in columns by links }
nodes:
  - kind: service
    card: { type: list, title: "{name}", subtitle: "{summary}", items: links, itemText: ["{label}: {to.name}", "{to.name}"] }
  - kind: external
    card: { type: list, title: "{name}", subtitle: "{summary}", items: notes }
edges:
  - { kind: service, list: links, target: to, layout: true }
```

It works in `projects/product-model/views/architektura.yaml`.

## Cards (`nodes[].card.type`)

| Type | Keys |
| --- | --- |
| `list` | `title`, `subtitle`, `items` (a list of the entity), `itemText` (a template for items that are objects) |
| `note` | like `list`, without the subtitle |
| `record` | `title`, `subtitle`, `rows: { list, key, columns: [{ tag: b|span, text }], badges: [{ field, text }], values }`, `footer: { lines, backrefs, notes }` |
| `plugin` | `renderer` (a name from the project plugin), `options` |
| `html` | `template` (a project `.html` file, by convention `cards/<name>.html`), `width` (pixels) |

Node: `kind`, `card`, optionally `position` (the fields that hold the position, by default `x`, `y`), `layout: tree | satellite`, `color`, `className`, `domPrefix`.

## HTML cards (`type: html`)

The agent writes its own card as an HTML template. Start from the card template `templates/cards/standard/card.html` of the Requil repository (an equivalent of the `list` card); a fuller example is `examples/cards/service.html` in this skill.

```yaml
nodes:
  - kind: service
    accent: "#0d9488"
    card: { type: html, template: cards/service.html, width: 320 }
```

```html
<style>
  .route { display: flex; gap: 8px; align-items: baseline; }
  .badge { padding: 1px 5px; border-radius: 3px; color: var(--bp-accent, currentColor); background: color-mix(in srgb, var(--bp-accent, currentColor) 14%, transparent); }
</style>
<header>
  <div class="route"><span class="badge">{status|label}</span><h2>{name}</h2></div>
  <p data-if="summary">{summary}</p>
</header>
<ul data-if="links">
  <li data-each="links" title="{to}"><b>{to.name}</b><em data-if="label">{label}</em></li>
</ul>
<footer data-if="state">State: {state}</footer>
```

Template language:

| Syntax | Meaning |
| --- | --- |
| `{path}` | A view template expression in the entity scope (`{owner.name}`, `{tags\|count}`, `{status\|label}`). Escaped. Works in text and attribute values. |
| `{$id}`, `{$kind}`, `{$kindName}` | The entity id, the kind id, the kind name. |
| `data-each="list"` | Repeats the element for every item; inside, `{path}` reads the item, `{^path}` the entity, `{$item}` the item itself (lists of strings). Switch items get `bp-feature` / `bp-removed` and `data-feature`, hidden items are skipped. |
| `data-if="path"` | Keeps the element only when the value is not missing, not empty text, not an empty list and not `false`. Per item on a `data-each` element. |
| `<style>` | CSS for the cards of this template only (nested under the card: `&` is the card, `.x` matches inside). One stylesheet per template. |

Rules that keep a card consistent with the built-in ones:

- Build from `header` > `h2` + `p`, `ul` > `li` > `b`, `span`, `em` (badge), `footer`: the look already styles them inside a card (`base.css` plus `theme-minimal.css`, in the light and the dark scheme).
- Colors: `currentColor`, `var(--bp-accent)` (the node `accent`), `color-mix(... transparent)`. No fixed colors, they break the dark theme.
- Do not print the kind in the template when the node has `label` (the kind strip already shows it).
- Classes are used as written (no `bp-` prefix). Card size: `width` in the node config or `& { width: ... }` in the style; edges and "Arrange" use the measured width.

Sanitizing (the template is untrusted): only text, structure, list, table, `a` and `img` elements stay; `script`, `iframe`, `object`, `embed`, `link`, `meta`, forms, `svg` and the like are removed with their content. Attributes: `class`, `title`, `style`, `role`, `lang`, `dir`, `data-*`, `aria-*`, table spans, `href` (relative, `http`, `https`, `mailto` only), `img src` (inline `data:image/...` only). `id`, `data-bp-*`, `on*`, `javascript:` values, `@import` and remote `url()` are removed. A missing template file is the error `card-template-missing` in `check`.

## Edges (`edges[]`)

- They always iterate the list `list` of an entity of kind `kind`. A list item must be an object.
- `target`: the item field with the id of the target node (without it the target is the node itself). `source`: the same for the source.
- `targetKind`/`sourceKind`: when the kind does not follow from the definition of the `ref` field.
- `sourceRow`: the field with the key of a `record` card row (the edge leaves from the row, for example from a column with a foreign key).
- `layout: true`: the edge builds the tree for the auto layout button.
- An edge is drawn only when both cards are on the board.

Limitation: a single `ref` field (for example `area: billing`) and a list of bare ids (`leadsTo: [a, b]`) do not give edges. Use a list of objects `links: [{ to: a }]` instead.

Card positions: entity fields or `ui/layout.json` (written by the app, do not edit by hand).
