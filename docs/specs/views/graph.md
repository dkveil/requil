# The `graph` view (board)

A board with entity cards and edges from `ref` fields. Pan, zoom, "Fit" and "Reset" come from the shared canvas of the shell. The view adds cards, SVG edges, card dragging with grid snapping, auto layout in columns by links, highlighting of the elements brought in by the switch pointed at in the panel, and a jump to a card (`navigate`). Code: `requil/src/features/graph-view/`, schema: `requil/src/core/views/graph-view.schema.ts`.

The component knows no domain: kinds, fields, labels, colors and layout constants come from the view file. The DOM structure of the board: `#bp-model-layer > svg#bp-edges + div#bp-tables`, a card is `article.bp-table` with `data-id`.

## Top-level keys

| Key | Default | Meaning |
| --- | --- | --- |
| `id`, `name`, `type: graph` | required | As in every view. |
| `tabGroup` | none | The tab group, as in every view ([format.md](../format.md)). |
| `home` | `{ x: 20, y: 20, z: 1 }` | The start of the view and the target of the "Reset" button. |
| `card` | `{ width: 280, anchorY: 18, grid: 20 }` | The card width used in edge geometry and when centering (HTML cards use their measured width instead, see below), the height of the edge attachment point below the top edge of the card, the grid step for dragging and auto layout. |
| `edge` | `{ sameColumnBend: 70, minBend: 40, dotRadius: 3 }` | The bend of the curve when both cards are in the same column, the minimal bend in the other cases, the radius of the dot at the end of an edge. |
| `focus` | `{ zoom: 1, screenY: 140 }` | Jump to a card: the zoom and the position of the top edge of the card on the screen. The card is centered horizontally. |
| `autoLayout` | none | When present, the button `#bp-auto-layout` appears in the canvas bar. Fields: `mode` (`tree` or `kinds`: columns in the order of `nodes`, the cards in a column placed by their neighbors from earlier columns), `label` ("Arrange"), `title`, `left` (60), `top` (100), `columnWidth` (360), `gap` (40). It also enables the placement of nodes without a position on the first render (below). |
| `onCardClick` | none | `details`: a click on a card (without dragging) opens the details panel of the entity (`showDetails`). Without the key a click opens nothing. |
| `refEdges` | `false` | Also draw an edge for every top level `ref` field (single or a list) of a card that points to another card on the board. These edges can be drawn and removed by hand (below). The starter board sets it. |
| `editable` | `true` | `false` turns off building by hand: the "+" control, the double click, the link handles and the card menu. |
| `labels` | shell texts | `empty`, `emptyHint`, `addCard`, `copyPrompt`, `copied`, `pickKind`. |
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
- `type: html`: a card drawn from an HTML template of the project: `template` (a project path to an `.html` file, by convention `cards/<name>.html`), optional `width` (the card width in pixels). See "HTML cards" below.

### HTML cards

```yaml
nodes:
  - kind: endpoint
    accent: "#0d9488"
    card: { type: html, template: cards/endpoint.html, width: 300 }
```

Loading: `load-views.ts` attaches the text of the template file to the card as `card.html` when the bundle is built (the server reads every `.html` file of the project). A missing file gives the error finding `card-template-missing` (file: the view YAML) and the card shows a placeholder with the entity id and the missing path. A `template` that is not an `.html` file is a `view-config` error. Copying a project copies its `cards/` folder.

The card is the usual `article.bp-table` with `data-id`, the kind strip (`label`, `meta`), the accent, the state and switch classes; dragging, selection, `onCardClick: details` and the jump to a card work as for the other cards. The expanded template goes into `div.bp-html-card` inside it. The article gets `data-bp-card-template="<key>"`, where the key is the template path without `.html`, slugified (`cards/endpoint.html` is `cards-endpoint`). `width` goes into the inline style of the article.

Template language (`src/shared/lib/html-card/`, the scopes in `src/features/graph-view/model/html-card-scope.ts`):

- `{path}` placeholders are `@core/template` expressions (reference hops, `^` for the parent scope, filters such as `|label`, `|count`, `|cut:40`) evaluated in the scope of the entity. They work in text and in attribute values, and the result is HTML-escaped. Variables: `{$id}` (the entity id), `{$kind}`, `{$kindName}` (the kind name); inside a repeated element `{$item}` is the item itself (useful for lists of strings).
- `data-each="<list path>"` repeats the element for every item of the list; the scope becomes the item and `{^path}` reads the entity. Items of the entity lists come from the switch engine like in `list` cards: hidden items are skipped, items added or removed by a switch get `bp-feature` or `bp-removed` (and `bp-lit` for the switch pointed at in the panel) and `data-feature`. Nested `data-each` reads lists of the item.
- `data-if="<path>"` keeps the element only when the value is present: not missing, not empty text, not an empty list and not `false`. On an element with `data-each` it is evaluated for every item.
- `<style>` elements of the template are collected (wherever they are) into one stylesheet per template. The CSS is wrapped with native CSS nesting in `[data-bp-card-template="<key>"]{ ... }`, so it applies only to the cards of that template (`&` is the article itself, which lets a template change the card size or background). The board renders one `style[data-bp-card-style="<key>"]` element per template, not one per card.
- Classes in a template are used as written, with no `bp-` prefix. The elements of the built-in cards (`header`, `h2`, `p`, `ul`, `li`, `b`, `span`, `em`, `small`, `footer`) get the theme styles of `.bp-table`, so a template built from them matches the other cards in both color schemes. Use `currentColor` and `var(--bp-accent)` instead of fixed colors.

Sanitizing (templates are untrusted, a project can come from someone else's repository). The template is parsed with `DOMParser` (no script runs and nothing loads while parsing) and rebuilt from an allowlist; the expander applies the same allowlist again and escapes every text and attribute value.

- Elements kept: `div`, `span`, `section`, `header`, `footer`, `article`, `aside`, `nav`, `figure`, `figcaption`, `h1` to `h6`, `p`, `br`, `hr`, `blockquote`, `pre`, `address`, `b`, `strong`, `i`, `em`, `u`, `s`, `small`, `mark`, `code`, `kbd`, `samp`, `var`, `sub`, `sup`, `abbr`, `cite`, `q`, `time`, `del`, `ins`, `ul`, `ol`, `li`, `dl`, `dt`, `dd`, `table`, `caption`, `colgroup`, `col`, `thead`, `tbody`, `tfoot`, `tr`, `th`, `td`, `a`, `img`. Every other element is removed together with its content (among them `script`, `iframe`, `object`, `embed`, `link`, `meta`, `base`, `template`, `form`, `input`, `button`, `select`, `textarea`, `svg`, `math`, `video`, `audio`).
- Attributes kept: `class`, `title`, `style`, `role`, `lang`, `dir`, `data-*` (except `data-bp-*`, reserved for the tool), `aria-*`; `colspan`, `rowspan`, `headers` on cells, `scope`, `abbr` on `th`, `span` on `col`/`colgroup`, `start`, `reversed`, `type` on `ol`, `value` on `li`, `datetime` on `time`/`del`/`ins`, `href` on `a`, `src`, `alt`, `width`, `height` on `img`. `id` and every `on*` attribute are removed.
- `href`: only relative links and `http:`, `https:`, `mailto:`; links open in a new tab (`target="_blank" rel="noopener noreferrer"`). A value with `javascript:`, `vbscript:` or `expression(` (also after a placeholder is filled, with whitespace and control characters ignored) is removed.
- `img`: kept only with an inline `data:image/...` source; a remote picture is removed with its element, so opening a project makes no network requests.
- `style` attributes with `javascript:`, `expression(`, `image-set(`, `behavior`, `-moz-binding`, `@import` or a remote `url(` are removed.
- Template CSS: comments, backslash escapes, `@import`, `@charset`, `@namespace` and declarations with `expression(`, `javascript:`, `behavior`, `-moz-binding` or `image-set(` are removed, `url(...)` other than `data:` becomes `none`. CSS whose braces would close the wrapper is dropped as a whole.

The starting point is the card template `templates/cards/standard/card.html` of the repository (a clean equivalent of the `list` card with a comment explaining the language), described by its `template.yaml`; card templates are not project templates, project scaffolding only lists `templates/projects/`. The `demo` project and the `product` template draw the `endpoint` kind with `cards/endpoint.html`.

## Edge (`edges[]`)

For every node of the kind `kind` and every item of the list `list`:

- `source`: the field of the item with the id of the source node. Without it the source is the node itself.
- `target`: the field of the item with the id of the target node. Without it the target is the node itself.
- `sourceKind`, `targetKind`: the kind of the node pointed to. By default from the definition of the `ref` field in the kind, then `kind`.
- `sourceRow`: the field of the item with the key of the row of the source card that the edge leaves from. Without a row the edge leaves from the height `card.anchorY`.
- `className`: classes of the `<g>` group (without the prefix). An item from an overlay adds `bp-feature`.
- `layout: true`: the edge builds the auto layout tree (the parent is the target, the child is the source; removed items and loops are skipped).

An edge is drawn only when both cards are on the board. The geometry is computed after render from the `offsetLeft`/`offsetTop` of the cards and the row. The width of a card is `card.width`, except for HTML cards (`data-bp-card-template`), whose measured `offsetWidth` is used, so edges attach to their real edge whatever `width` or template CSS sets. Two cards are in the same column when they overlap horizontally.

## Auto layout

`tree` nodes connected by `layout` edges are arranged from the roots (nodes without a parent) in columns `left + n * columnWidth`, children one below another with the spacing `gap`, sorted by the number of parents. A column that holds an HTML card wider than `columnWidth - gap` moves the next columns right, so the step after it is the measured width of its widest HTML card plus `gap` (the same in the `kinds` mode and when placing nodes without a position; boards without HTML cards are unchanged). Nodes without links go to the first column below the first root. `satellite` nodes go to the column after the tree. The result is saved to `ui/layout.json` (nodes that were not arranged get their starting position), then the view fits itself to the cards.

### Nodes without a position

A node has no position when it has no entry in `ui/layout.json` and no numeric position fields (`position`). When the view has `autoLayout`, on the first render of the board (after mounting, once) such nodes are placed automatically and added to `ui/layout.json` (the other entries stay):

- Start: to the right of the cards already arranged (the right edge of the farthest card plus `gap`, rounded up to the grid step), at the height of the topmost of them; when no card has a position, `left` and `top` from `autoLayout`.
- Nodes connected to each other by `layout` edges (and `satellite` nodes) are arranged by the auto layout described above.
- The rest go in columns by kind (the order of the `nodes` definitions), one card below another with the spacing `gap`; a column wraps when it exceeds the height of the arranged tree, but not less than 900 px.
- Cards do not overlap each other or the cards already arranged. Nodes that appear later (for example after a switch is turned on) are not placed automatically: the "Arrange" button is for that.

In `reference-project` every node has a position from the entity fields, so nothing changes there. The check: `npm run test:views` (the `product-model` boards without `ui/`: 0 overlaps, the layout saved and the same after reloading), the screenshot `requil/tests/out/views/product-model-fundament.png`.

## Building a board by hand

Boards are filled by agents, but a person can build one too. Everything below writes through the same create and patch routes as the rest of the app, so a board driven only by its configuration draws exactly as before.

- Empty board (no card to show): a centered island with "Add a card" and "Copy a prompt for an agent". The prompt names the project directory (`bundle.root`), the view and its file, the kinds of the board and the skills `requil-edit` and `requil-views`, and ends with `requil check`.
- Double click on the empty canvas: a small kind picker at that spot (the kinds of `nodes`; skipped when there is one), then the shared create form. The new card appears where the user clicked: its position goes to `ui/layout.json` like a dragged card, snapped to the grid.
- The "+" card icon in the canvas bar (`#bp-add-card`) does the same at the middle of the viewport.
- Linking (only with `refEdges: true`): a card shows a small round handle at its right edge on hover. Drag it to another card:
  - exactly one top level `ref` field of the source kind accepts the target kind: it is written;
  - several do: a small menu asks which one;
  - none does: the drop is refused with a short notice ("No reference field of Screen accepts a Store.");
  - a list field gets the target appended; a single field that already holds another value asks before replacing it; a value that is already there is refused.
  The edge appears at once and goes away again, with a notice, when the write is refused.
- A click on an edge drawn from a `ref` field selects it; `Delete` (or `Backspace`) asks for confirmation and removes that value (a list keeps the rest, an emptied list or a single field is unset).
- Right click on a card: "Open page", "Edit" (the shared edit form in a dialog) and "Delete" (the guarded delete of the page). A board view has no notion of hidden cards, so there is no "Remove from this board".
- Read only cards (added by a switch overlay, from a project in `uses`, or with no entity file) have no handle, "Edit" and "Delete" are disabled, and they cannot be the target of a new link.

## Stage highlight

While stages are lit ([../concepts.md](../concepts.md), "Highlighting stages across the app"), a card is a member when its entity is planned into a lit stage (its own `plannedBy` or switch condition), when a condition inside it is a feature of a lit stage, or when a lit feature adds the card or one of its rows or notes. Members get `data-bp-stage-lit` (an outline in the concept color), the other cards `data-bp-stage-dim`. Rows and notes added by a lit feature get the hover highlight background. An edge added by a lit feature is lit, an edge with an end outside the members is dimmed. Hovering a feature row of the map panel wins over the lit stages.

## Example

`projects/reference-project/views/model.yaml` (the "Model bazy" tab of the reference page): notes, external systems with a color from the kind `system`, tables with column rows, PK/FK/UQ badges, constraints, decisions and footnotes, edges from foreign keys and from the links of external systems.
