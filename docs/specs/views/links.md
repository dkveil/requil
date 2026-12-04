# The `links` view (link graph)

The graph of everything that links to everything: every entity, feature, concept and stage of the project index as a dot, every link between them as a thin line. It needs no hand made layout and works with zero configuration. Code: `requil/src/features/links-view/` (configuration schema: `requil/src/core/views/links-view.schema.ts`).

## Example

```yaml
id: links
name: Links
type: links
```

That is the whole starter ("Link graph" in the add view menu). The `docs` pack ships a narrower one, `docs-map` ("Map of links"), over its documents plus `@feature`, `@concept` and `@stage`. A narrower graph:

```yaml
id: services-map
name: Services map
type: links
kinds: [screen, service, "@feature"]
relations: [references, hierarchy]
hideOrphans: true
```

## Keys

| Key | Default | Meaning |
| --- | --- | --- |
| `kinds` | every kind plus `@feature`, `@concept`, `@stage` | The kinds to draw. A kind id, or `@feature` (the switch kinds), `@concept`, `@stage`. Listing the switch kind is the same as `@feature`. |
| `relations` | `[references, links, hierarchy]` | The edges to draw. `references`: the index relations `ref`, `item`, `key`, `embed`, `when`, `unless`; `links`: wikilinks (`link`); `hierarchy`: `child` and `ref` fields with `parent: true`; `mentions`: unlinked mentions (`mention`, only in projects that enable them). |
| `hideOrphans` | `false` | Leave out nodes without any drawn edge. |
| `labels` | shell texts | `search`, `legend`, `depth`, `all`, `unpinAll`, `arranging`, `empty`, `features`, `concepts`, `stages`. |

`check` validates the keys (`view-config`) and, with the project at hand, that every value of `kinds` is a kind of the project or one of the three link target kinds.

## Drawing

- Nodes are the index entities of the chosen kinds (embedded entities included, entities of projects from `uses` left out). Several edges between the same two nodes are one line; a hierarchy edge wins over a reference, a reference over a link.
- A dot is sized by its number of connections. The colour comes from the kind order in the project (a calm fixed palette that reads on the light and the dark surface); features are rings in the switch accent, concepts are dots in their own concept colour with a halo, stages are small diamonds in the colour of their concept.
- Edges are thin lines that keep one screen pixel at every zoom; hierarchy edges are lighter, links dashed, mentions dotted.
- Labels appear from a zoom level upward. Which labels show at which zoom is computed once per layout: labels are placed in order of connections and a label that would overlap one already placed waits for a closer zoom. The label of the hovered node, the selected node and their neighbours is always shown. With 40 visible nodes or fewer every label is shown.
- Entities turned off by the current switch state (the `condition` of the index entity against the enabled switches) are not drawn, like in the other views.

## Layout

- A force directed layout (`model/force-layout.ts`, a pure function with no DOM): links pull, every node pushes (Barnes-Hut approximation), a weak gravity keeps loose parts near the middle. It is seeded by a signature of the node and edge set, so the same index always gives the same picture.
- It runs off the render path in slices of about 8 ms (a quiet "Arranging the graph…" note shows the progress) and the result is cached in the view state (`ui/state.json`, `views.<id>.layout`) with that signature. A reload with the same signature draws at once; when the signature changes the old positions are the start, new nodes are placed near their neighbours and a short low energy run moves the rest only a little.
- Measured on a generated graph of 1500 nodes and 4000 edges: about 0.4 to 0.5 s of layout in Node, under a second until the first drawing in the browser, and panning and zooming with the shared canvas keep the frame rate (the drawing is one SVG with a path per edge class and memoized nodes; labels switch per zoom tier through one attribute, without a React render).

## Interaction

- Hover: the node, its neighbours and the edges between them come forward, the rest dims with the same opacity as the tree view focus (`--m-dim-opacity`).
- Click: selects the node and opens the details panel (a concept or a stage reveals itself in the concepts panel).
- Double click or `Enter` on the selection: opens the entity page; a feature opens its details, a concept or a stage is revealed in the concepts panel. `Escape` clears the selection.
- Drag a node: it moves and stays pinned there (`views.<id>.pins`). "Unpin all" in the canvas bar appears when there are pins.
- Search (in the canvas bar): every word must occur in the title, id or kind. Matches come forward with the rest dimmed, their count shows next to the field and the view fits them.
- Depth (in the canvas bar while a node is selected): "1", "2" or "All" neighbours of the selection; the others fade out and the view fits what is left.
- Legend island (bottom right, the shared `LegendIsland` component that the tree view legend uses, draggable like the other panels): one row per kind with its swatch and count; a click hides or shows the kind (the eye icon as in the screen map). Hidden kinds are saved in `views.<id>.hidden`.
- Filter and depth changes fade in and out in about 200 ms; nothing moves with `prefers-reduced-motion`.
- `navigate` to an entity while the view is active selects it and centers on it. The view registers `isEntityShown` but answers `showsKind` with false, so other views stay the place where "Show in view" and the palette go.

## Local graph

The entity page shows the same drawing in a small mode: see [../page.md](../page.md), "Local graph".

## Test

`npm run test:link-graph`: the pure layout (determinism, stability when a node is added, pins, finite numbers, the time budget for 1500 nodes and 4000 edges), nodes and edges against the index, the kind filter, `kinds`, `relations` and `hideOrphans`, hover dimming, search, click and double click, depth, pins across a reload, the switch state, the local graph, building a board by hand and the panel order.
