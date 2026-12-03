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

Node: `kind`, `card`, optionally `position` (the fields that hold the position, by default `x`, `y`), `layout: tree | satellite`, `color`, `className`, `domPrefix`.

## Edges (`edges[]`)

- They always iterate the list `list` of an entity of kind `kind`. A list item must be an object.
- `target`: the item field with the id of the target node (without it the target is the node itself). `source`: the same for the source.
- `targetKind`/`sourceKind`: when the kind does not follow from the definition of the `ref` field.
- `sourceRow`: the field with the key of a `record` card row (the edge leaves from the row, for example from a column with a foreign key).
- `layout: true`: the edge builds the tree for the auto layout button.
- An edge is drawn only when both cards are on the board.

Limitation: a single `ref` field (for example `area: billing`) and a list of bare ids (`leadsTo: [a, b]`) do not give edges. Use a list of objects `links: [{ to: a }]` instead.

Card positions: entity fields or `ui/layout.json` (written by the app, do not edit by hand).
