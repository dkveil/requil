# The `graph` view (board)

A board with entity cards and edges from `ref` fields. Pan, zoom, "Fit" and "Reset" come from the shared canvas of the shell. The view adds cards, SVG edges, card dragging with grid snapping, auto layout in columns by links, highlighting of the elements brought in by the switch pointed at in the panel, and a jump to a card (`navigate`). Code: `requil/src/features/graph-view/`, schema: `requil/src/core/views/graph-view.schema.ts`.

The component knows no domain: kinds, fields, labels, colors and layout constants come from the view file. The DOM structure matches the board of the reference page: `#bp-model-layer > svg#bp-edges + div#bp-tables`, a card is `article.bp-table` with `data-id`.

## Top-level keys

| Key | Default | Meaning |
| --- | --- | --- |
| `id`, `name`, `type: graph` | required | As in every view. |
| `home` | `{ x: 20, y: 20, z: 1 }` | The start of the view and the target of the "Reset" button. |
| `card` | `{ width: 280, anchorY: 18, grid: 20 }` | The card width used in edge geometry and when centering, the height of the edge attachment point below the top edge of the card, the grid step for dragging and auto layout. |
| `edge` | `{ sameColumnBend: 70, minBend: 40, dotRadius: 3 }` | The bend of the curve when both cards are in the same column, the minimal bend in the other cases, the radius of the dot at the end of an edge. |
| `focus` | `{ zoom: 1, screenY: 140 }` | Jump to a card: the zoom and the position of the top edge of the card on the screen. The card is centered horizontally. |
| `autoLayout` | none | When present, the button `#bp-auto-layout` appears in the canvas bar. Fields: `mode` (`tree` or `kinds`: columns in the order of `nodes`, the cards in a column placed by their neighbors from earlier columns), `label` ("Arrange"), `title`, `left` (60), `top` (100), `columnWidth` (360), `gap` (40). It also enables the placement of nodes without a position on the first render (below). |
| `onCardClick` | none | `details`: a click on a card (without dragging) opens the details panel of the entity (`showDetails`). Without the key a click opens nothing (as in the reference page). |
| `nodes` | required | The list of node definitions. The order of the definitions is the order of the cards in the DOM. |
| `edges` | `[]` | The list of edge definitions. |

## Node (`nodes[]`)

| Key | Default | Meaning |
| --- | --- | --- |
| `kind` | required | The entity kind. Nodes are the entities from `engine.effective(...)` (with overlays) that meet the presence conditions. |
| `domPrefix` | `""` | The prefix of the card's `data-id` and of the position key in `ui/layout.json`. |
| `className` | none | Additional classes of the card (without the `bp-` prefix, the view adds it). |
| `position` | `{ x: x, y: y }` | The entity fields with the starting position. A saved layout takes precedence. |
| `layout` | `tree` | `tree`: the card takes part in the column layout. `satellite`: the card goes to the last column, at the height of the average of the centers of the cards it is connected to by edges. |
| `color` | none | A color from the entity that refers back: `kind`, `match` (the field that points to this node), `value` (the field with the color), `default`, `cssVar` (`--app`). It goes into the card style as a CSS variable. |
| `label` | none | The kind label above the card title, for example `Screen`. |
| `accent` | none | The kind color (a CSS value): the left edge of the card and the color of the label. |
| `meta` | none | A template of short information next to the label, for example the state and the feature. An empty result draws nothing. |
| `card` | required | The card renderer (below). |

A card of an entity with the common field `state` gets the attribute `data-bp-state`; the states `planned` and `concept` have a dashed border, `concept` also has the title in italics.

An entity brought in by an `add` overlay gets the class `bp-feature` and `data-feature` with the switch id. List items from overlays (`by`, `removedBy`) get `bp-feature` or `bp-removed` and `data-feature`.

### Cards

- `type: record`: a record card. `title`, `subtitle` (`@core/template` templates, `{id}` is the entity id), `rows`, `footer`.
  - `rows.list`: the list of the entity with the rows. `rows.key`: the field of the row key, printed in the attribute `data-<keyAttribute>`. `columns`: a list of `{ tag: b | span, text: template }` (the template scope is the list item, `^` is the entity). `badges`: a list of `{ field, text }`, the first one with a truthy value wins and goes into `<em>`. `values`: `{ field, separator }`, a list of values in `<small>`.
  - `footer.lines`: a list of the entity printed as `<div>`. `footer.backrefs`: buttons of the entities that point to the node through the list `field` (`kind`, `field`, `attribute` for `data-<attribute>`, `className`, `text` as a template on the referring entity). A click opens the panel and the details of that entity. `footer.notes`: a list of the entity printed as `<p>` (footnotes). The footer disappears when all three are empty.
- `type: list`: a card with a bullet list: `title`, an optional `subtitle`, `items` (a list of the entity), an optional `itemText` (a template for object items).
- `type: note`: a note card, like `list`, without a subtitle.
- `type: plugin`: `renderer` (the name of a renderer from the project's plugin, `useRenderer`), optional `options`. The renderer gets `value` (the entity data), `entity`, `bundle`, `isOn`, `options`.

## Edge (`edges[]`)

For every node of the kind `kind` and every item of the list `list`:

- `source`: the field of the item with the id of the source node. Without it the source is the node itself.
- `target`: the field of the item with the id of the target node. Without it the target is the node itself.
- `sourceKind`, `targetKind`: the kind of the node pointed to. By default from the definition of the `ref` field in the kind, then `kind`.
- `sourceRow`: the field of the item with the key of the row of the source card that the edge leaves from. Without a row the edge leaves from the height `card.anchorY`.
- `className`: classes of the `<g>` group (without the prefix). An item from an overlay adds `bp-feature`.
- `layout: true`: the edge builds the auto layout tree (the parent is the target, the child is the source; removed items and loops are skipped).

An edge is drawn only when both cards are on the board. The geometry is computed after render from the `offsetLeft`/`offsetTop` of the cards and the row, as in the reference page.

## Auto layout

`tree` nodes connected by `layout` edges are arranged from the roots (nodes without a parent) in columns `left + n * columnWidth`, children one below another with the spacing `gap`, sorted by the number of parents. Nodes without links go to the first column below the first root. `satellite` nodes go to the column after the tree. The result is saved to `ui/layout.json` (nodes that were not arranged get their starting position), then the view fits itself to the cards.

### Nodes without a position

A node has no position when it has no entry in `ui/layout.json` and no numeric position fields (`position`). When the view has `autoLayout`, on the first render of the board (after mounting, once) such nodes are placed automatically and added to `ui/layout.json` (the other entries stay):

- Start: to the right of the cards already arranged (the right edge of the farthest card plus `gap`, rounded up to the grid step), at the height of the topmost of them; when no card has a position, `left` and `top` from `autoLayout`.
- Nodes connected to each other by `layout` edges (and `satellite` nodes) are arranged by the auto layout described above.
- The rest go in columns by kind (the order of the `nodes` definitions), one card below another with the spacing `gap`; a column wraps when it exceeds the height of the arranged tree, but not less than 900 px.
- Cards do not overlap each other or the cards already arranged. Nodes that appear later (for example after a switch is turned on) are not placed automatically: the "Arrange" button is for that.

In `reference-project` every node has a position from the entity fields, so nothing changes there. The check: `npm run test:views` (the `product-model` boards without `ui/`: 0 overlaps, the layout saved and the same after reloading), the screenshot `docs/parity/tool/product-model-fundament.png`.

## Example

`projects/reference-project/views/model.yaml` (the "Model bazy" tab of the reference page): notes, external systems with a color from the kind `system`, tables with column rows, PK/FK/UQ badges, constraints, decisions and footnotes, edges from foreign keys and from the links of external systems.
