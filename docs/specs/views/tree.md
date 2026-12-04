# The `tree` view: hierarchy

The view draws entities of one or several kinds as a tree. It has two modes: compact (a diagram with nodes of a fixed size) and full (cards with the whole content of the node). Next to the canvas there are two panels: the index (`#bp-flow-index`, the screen map) with the branch filter, the card mode and the legends, and the node panel (`#bp-node-detail`) opened by clicking a node in compact mode. Outside the classic theme the index focuses instead of filtering, controls layer visibility, and the legends live in a floating legend island (section "Outside reference mode").

Code: `requil/src/features/tree-view/`. Configuration schema: `requil/src/core/views/tree-view.schema.ts` (zod, a pure module, also used by the CLI). Examples: `projects/reference-project/views/flows.yaml` (a full configuration), `projects/product-model/views/plan.yaml` (several kinds, hierarchy through a reference to the parent).

## Minimum

```yaml
id: drzewo
name: Drzewo
type: tree
kind: node
children: children
title: "{name}"
```

Three things are required: the kind (`kind` or `kinds`), the hierarchy source (`children` or `parent`) and the title template (`title`). Everything else is optional and has default values.

## Data

- Hierarchy from a children field: `children: <field>` points to the list of `id` of the child entities. The roots are the entities that no entity of the tree lists as a child.
- Hierarchy from a reference to the parent: `parent: <field>` points to the `ref` field in the child with the `id` of the parent. A list of fields (`parent: [feature, stage]`) takes the first non-empty one, so kinds can point to the parent with different fields. The roots are the entities without a parent (or with a parent outside the tree). Entities in a reference cycle become roots.
- Several kinds: `kinds` is a list of kinds, where every entry is a kind name or an object `{ kind, title, text, caption, index }` with its own templates, which take precedence over the shared templates. Node order: the order of the kinds, then `_order.yaml`. The `id` values must be unique within the tree (on a repeat the first entity wins).
- Templates are evaluated against the entity of the node (templates are described in section 6 of the spec). The variables `{$kind}` (the kind id) and `{$kindName}` (the kind name from the definition) are available too.
- A node and every list item (chips, notes, effects, mockup items) are subject to presence conditions (`when`/`unless` or the names from the project's `conditions`). An item with a `when` condition gets the class `bp-feature` and the attribute `data-feature`.

## Configuration keys

| Key | Meaning |
| --- | --- |
| `kind` / `kinds` | The kind or the list of kinds of the nodes (exactly one of the two). |
| `children` / `parent` | The field with the list of children or the field with the reference to the parent (exactly one of the two). |
| `title` | The template of the node title (required). |
| `text` | The template of the card text. |
| `caption` | The template of the caption above the card title (after the variant label). Without a variant it is also the caption of the node on the diagram. |
| `edgeLabel` | The template of the label of the edge from the parent to the node. |
| `heading` | The template of the heading above a root. |
| `variant` | The shape variant: `field` (the variant field, an enum with labels in the kind definition), `diamond` (the values drawn as a diamond in compact mode). The node gets the class `bp-k-<value>`, the index shows a legend of the variants. |
| `anchors` | Anchors and transitions: `field` (the anchor field, the target of the branch filter), `goto` (the transition field: a node with the field filled in shows the name of the anchor it leads to, and a click jumps to it), `aliases` (`{ anchor, switch, on, off }`: a transition to `anchor` leads to `on` when the switch is enabled, otherwise to `off`). |
| `group` | Decoration with a group: `field` (the reference field in the node), `kind` (the kind of the group entity), `name` and `color` (templates against the group entity), `owner` (the template of the group owner, default `{id}`) and `own` (the `owner` value of the own group). A node from a group other than the own one gets the class `bp-outside` and the group name in the caption, an edge between groups is colored, transitions take the color of the own group, the index shows a legend of the groups. |
| `screen` | Mockup: `field` (the field with the mockup object), `renderer` (the name of a renderer from the plugin), `title` (the field with the mockup title, shown under the node name). A node with a mockup has the class `bp-has-screen` and a thumbnail on the diagram; without `screen` the index does not show the thumbnails toggle. |
| `notes` | Notes: `list` (the list field), `text` (a template against the note). |
| `chips` | Chip sections: `title`, `list`, `label` and `text` (templates, they can be a list of variants), `dot` (the template of the dot color), `link` (optional: `field` with the entity id, `kind`, `view`, `attribute`; a chip with the field filled in becomes a `data-<attribute>` button that leads to the entity in the view `view`). The templates are evaluated against the list item (`^` is the node). |
| `effects` | Background steps: `list`, `title` (the section heading), `group` (the field with the group of the effect), `name` and `text` (templates against the effect). An effect shows the same chip sections as a node. |
| `touches` | Where to take the groups "touched" by a node from (the chips under the node on the diagram): a list of `{ list, group }`. The node's own group is skipped. |
| `labels` | Texts: `transition`, `from`, `to`, `index`, `all`, `focusHeading` (the template of the heading under a branch filter, evaluated against the root), `modesTitle`, `modesAria`, `modes.auto/compact/full`, `thumbs`, `variantsLegend`, `groupsLegend`, `close`, `closeAria`, `hide` (default `Hide`: the tooltip of the eye button, and together with the entry label its accessible name), `showAll` (default `Show all`: the action in the "all" row while something is hidden), `legend` (default `Legend`: the title of the legend island). Every label is optional. |
| `home` | The starting view of the canvas `{ x, y, z }`. |
| `compact` | Constants of compact mode: `stepX`, `stepY`, `nodeWidth`, `nodeHeight`, `pad`, `headingSpace`, `headingLift`, `thumbHeight`, `thumbGap`, `attachGap`, `bus`, `cornerRadius`, `labelCharWidth`, `labelPadding`. |
| `full` | Constants of full mode: `cardWidth`, `gapX`, `gapY`, `rootGap`, `headingHeight`, `anchorY`, `bus`, `cornerRadius`, `labelOffsetX`, `labelOffsetY`. |
| `index` | Index: `label` (the template of an index entry; a node with an empty label does not go into the index; per kind through `kinds[].index`), the indents `indent`, `indentStep`, `maxDepth`. |
| `viewport` | Fit and jumps: `indexPad` (the left margin with the index open), `panelPad` (the right one with the node panel open), `edgePad`, `jumpOffset`, `jumpShiftX`, `jumpScreenY`, `jumpMinZoom`. |
| `defaults` | The initial state: `cardMode` (`auto`, `compact`, `full`), `showThumbs`, `indexOpen`. |

The layout constants have default values in the schema equal to the reference page.

## Behavior

- The `auto` mode shows full cards when the branch filter is set, otherwise the diagram.
- The branch filter looks for the node with the given anchor among the visible nodes and shows only its subtree. Changing the filter or the mode clears the selection and fits the canvas.
- Compact mode: a layout in columns by depth, a leaf takes a row, a parent stands in the row of its first child. Mockup thumbnails increase the row height.
- Full mode: cards measured after render (measured only after a change of the data, mode, roots or layout), children in the next column, edges with rounded corners.
- Card caption: the variant label and `caption` separated by ` · `; in the node panel the group name goes between them.
- A jump to an entity from another view (`navigate` in the store) and to an anchor: when the node is outside the filter, the filter is removed; the canvas centers the node; in compact mode the node stays selected, in full mode the card flashes.

## Outside reference mode

The classic theme is the reference mode (`useReferenceMode` from `src/shared/lib/theme`, [ui-theme.md](../ui-theme.md)): there the view behaves exactly as described above. In the other themes:

- Focus instead of filter: a click on an index entry keeps the whole diagram on screen and animates the canvas (ease out, about 360 ms, no animation with `prefers-reduced-motion`) so that the nodes of the entry's subtree (in compact and in full mode, thumbnails and group chips included) fit the free area, with the same left and right paddings as the regular fit and a zoom of at most 125%. Everything outside the subtree (nodes, edges with at least one end outside, root headings, thumbnails, group chips) gets `data-bp-out` and is dimmed. The entry is `aria-pressed`, its descendants are shown as part of the focus (`data-bp-spot="in"` on the row), the other entries are muted (`data-bp-spot="out"`). A second click on the entry, a click on the "all" row or Escape (when no dialog, menu or text field has focus) clears the focus and fits the whole diagram. A jump to a node outside the focus clears the focus.
- Layer visibility: every entry row has an eye button (`aria-pressed` while hidden) that removes the entry's subtree from the layout, as if it did not exist. The eye shows on row hover and keyboard focus and stays visible for a hidden entry; descendants of a hidden entry are muted and have no eye of their own. While something is hidden the "all" row shows "Show all". The entry count in the index header counts every entry. A jump to a hidden node (an anchor transition, an entity from another view, the command palette) makes it and its hidden ancestors visible first. Hiding the focused subtree clears the focus; the focus fit ignores hidden nodes. A click on a hidden entry shows it and focuses it.
- Card mode: there is no filtered state, so the `auto` option is not offered and a saved `auto` is read as `compact`.
- Legend: the variant and group legends are not rendered in the index; they are in the legend island `#bp-flow-legend` in the bottom right corner (it is also shown in the classic theme when the project has concepts). The island is draggable by its title, and the title is a button that collapses and expands it (`legendOpen` in the view state, open by default). While the island stays in its corner (not dragged), it publishes its height as `--bp-legend-space` on the root element and the features panel and the node panel in the right column end above it (their maximum height shrinks by the island height and a 12 px gap), so they do not overlap; collapsing the island gives the space back.

## View state

Saved in `ui/state.json` under `views.<id>`: `focus` (the anchor of the filter, reference mode only), `cardMode`, `showThumbs`, `indexOpen`, and outside reference mode `spotlight` (the node id of the focused entry), `hidden` (the list of node ids of the hidden entries) and `legendOpen`. Focus and visibility use node ids rather than anchors, so they work in trees without `anchors`. The selected node is not saved.

## Capabilities for the panels

`registerViewCapabilities('tree', ...)`: `isEntityShown` returns true when the kind belongs to the tree and the node is reachable from the visible roots through visible children (regardless of the branch filter); `domId` is the entity id (the value of `data-node`).

## Tests

- `node tests/parity/run.mjs --only=flows,overlaps,nav`: the `flows` view of the project `reference-project` 1:1 with the reference page.
- `node tests/views/run.mjs`: a temporary project with one kind and the minimal configuration (`kind`, `children` or `parent`, `title`) in both modes without console errors, and the `plan` view of the project `product-model` (27 nodes); the screenshot `docs/parity/tool/product-model-tree.png`.
- `node tests/tree-focus/run.mjs` (`npm run test:tree-focus`): a temporary project with a nested tree and a switch. In the classic theme a click still filters, there are no eye buttons and the legend stays in the index; in the minimal theme a click keeps every node, dims the rest and moves the canvas, a second click and Escape clear the focus, the eye hides a subtree and persists across a reload, "Show all", a jump to a hidden node, no `auto` mode, the legend island, the closed features button drag, and that the closed features button and the open features panel are never visible together (at rest, opened, after dragging the panel, reopened, after a reload).
