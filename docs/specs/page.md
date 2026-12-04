# The entity page

A full page reading view of one entity: the note of the visual documentation. It lies over the current view (the view stays mounted underneath) and shows the entity with its properties, its texts as Markdown and its backlinks. Code: `requil/src/features/entity-page/`, the Markdown and wikilink components in `requil/src/features/details/`.

## Opening and closing

| From | How |
| --- | --- |
| Details panel | The page icon button (`.bp-details-page`) next to the close button, for every entity of a kind of the project (switches included). |
| `list` view | A double click on a row or `Enter` on a focused row. `Space` selects or deselects the row. |
| Command palette | `Shift+Enter` (or a click with `Shift`) on an entity result. `Enter` keeps its old meaning. |
| URL | `?project=<id>&page=<kind>/<id>`. The parameter follows the page, so a reload or a shared link reopens it. |
| Another page | A wikilink, a reference in the properties or an entry of the relations opens that page. |

- Opening a page and moving from page to page push a browser history entry; browser back returns to the previous page.
- `Escape` or the close button returns to the view underneath and drops `page` from the URL (a history replace, so back goes to the last page). While the edit form is open `Escape` cancels editing first.
- Opening another project closes the page.
- A page whose entity does not exist says so; the view underneath is untouched.

The store keeps the target in `page` (`{ kind, id }` or `null`, action `openPage`); `usePageHistory` syncs it with the URL and `popstate`.

## Layout

A fixed layer (`.bp-page-layer`, above the panels, below dialogs and the palette) with:

1. a sticky bar: the breadcrumb (project name, the plural of the kind, the title) and the actions `Show in view` (only when some view shows the kind; it closes the page and calls `navigate`), `New` (opens the create form for another entity of the same kind; after saving the new entity's page opens), `Edit` and `Delete` (only for an entity with its own file; `Delete` asks for confirmation and names the entities that still link to it, see [views/list.md](views/list.md)) and close,
2. a centered reading column (`.bp-page`, about 720 px of text): the kind name, the title (`{name}`, `{title}` or the id),
3. properties (`.bp-page-properties`): the fields that are not text, in file order, with a readable label (`plannedBy` becomes `Planned by`). A `ref` (also to `@feature`, `@concept` and `@stage`) and `children` are link chips, `enum` values and `boolean` values quiet tags, `state` a tag with a colored dot, lists of texts chips, lists of objects a count. The title field, the id field, the text fields, the section fields, the body field and `evidence` are not repeated here,
4. the texts as Markdown: the free notes, the body field, the sections of the kind in their order (a `## heading` each, `list` sections as bullets) and the remaining `text` fields (with their label as heading),
5. the local graph (below),
6. the shared relations block (outgoing, incoming and mentions) as the backlinks of the page.

`Edit` swaps the properties and texts for the existing edit form (`EntityEditor`); the body field is a multiline field that grows with its content. Typing `[[` in a text field of the form opens the link autocomplete ([views/list.md](views/list.md), "Link autocomplete").

## Local graph

A block "Local graph" (`.bp-local-graph`) between the texts and the relations: the entity in the middle with its neighbours up to depth 1 ("2" in the small segmented control reaches one step further, at most 80 nodes), drawn by the same component as the [`links` view](views/links.md) in a small mode (a fixed frame, every label shown, hover dims the rest).

- The graph is the default link graph of the project (every kind, references, links and hierarchy, the switch state applied) and is built only once the block scrolls into view, then reused for every page of the same index; opening a page stays as fast as before.
- A click on a neighbour opens its page (a concept or a stage is revealed in the concepts panel).
- The header collapses the block. Open or closed and the depth are remembered in the UI state (`ui/state.json`, `views["@page"]`).
- Features have the block on their page; their details panel stays as it is.

## Links on a page

- A link to an entity opens its page. A switch (feature) has an ordinary page: its fields and the documents that point at it.
- A link to `@concept/<id>` or `@stage/<concept>/<stage>` closes the page and reveals the concept in the concepts panel (the panel opens, the concept expands, the stage is scrolled into view and flashes). Concepts and stages have no page; their file is YAML and the panel is their home.

## Markdown

`MarkdownText` (`@features/details`) is the one component that renders long text: details paragraphs and list items, `text` fields in the `list` view details, and the page.

- Library: `marked` (GFM: headings, emphasis, lists, links, inline and fenced code, tables, block quotes, task list items). Task items are drawn as `.bp-md-task` with `data-task="done"` or `"open"`, not as inputs.
- The HTML goes through the card sanitizer (`parseCardTemplate` from `@shared/lib/html-card`) and is built as React elements, never as raw HTML: scripts, event attributes and unsafe URLs are dropped. `style` attributes and foreign classes are dropped too. Every `<a>` opens in a new tab with `rel="noopener noreferrer"`.
- Wikilinks are replaced by placeholders before Markdown runs (code spans and fences excluded, as in the index), so they keep working inside paragraphs, lists and tables and become the shared `WikiLink` buttons.
- A text without a line break renders inline. When it holds no Markdown syntax the DOM is exactly the one of `WikiText`, so short single line texts look as before. A text with line breaks renders as a `div.bp-md` block.

## Hover preview

`WikiLink` shows a small popover (`.bp-link-preview`, `role="tooltip"`) about 380 ms after the pointer enters a link or the link gets focus: the kind (with the item for `kind/id#list.key`), the title and the one line summary from the index (wikilinks in it shown as their titles). It hides on leave, blur, click and scroll, has `pointer-events: none` and never blocks a click. It works wherever wikilinks render: the details panel, the `list` view details and the page.

## Look

Base rules in `entity-page.css` and `details/markdown.css`, the minimal layer in their `[data-bp-theme=minimal]` blocks with `--m-*` tokens for the light and the dark scheme. Text 15 px with a line height of 1.7, headings on a small scale, code and tables on the soft surface color. The layer fades in (no movement with `prefers-reduced-motion`).

## Test

`npm run test:docs-core` covers opening from the details panel, from the list (double click and `Enter`), from the palette and by URL, page to page navigation and browser back, `Escape`, the relations, the hover preview, a concept link, the Markdown rendering with the sanitizer, and console errors in both schemes.
