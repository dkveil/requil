# Changelog

## Unreleased

### Map and views
- Local web app (React, Vite dev server with an API plugin) that renders a project folder as views and writes edits back to the files.
- View types: board (cards and edges on a pannable, zoomable canvas), tree (compact and full mode), list, status board (`kanban`), document (blocks) and HTML page (sandboxed iframe).
- Status board (`kanban`): one kind in columns by an `enum` field or the common `state`, with a "No status" column when needed, quiet filled columns and cards, the list search and quick filters, drag and drop or a keyboard "Move to" menu that changes one key in the file (optimistic, rolled back on a refused write), "New" per column with the status preset, and a starter in the add view menu. The `decision-log` pack ships `decisions-board`.
- Link graph (`links`): the project index as a graph of dots and lines with zero configuration (optional `kinds`, `relations`, `hideOrphans`, `labels`), a seeded force directed layout computed off the render path and cached in the view state, labels by zoom and priority, hover and search focus, a kind legend island that filters, depth around the selection, pinning by drag with "Unpin all", the switch state applied, and a starter in the add view menu. Measured: 1500 nodes and 4000 edges laid out in about half a second.
- Local graph on the entity page: the entity and its neighbours (depth 1 or 2) in the same drawing, built lazily, collapsible, a click opens the neighbour.
- Building a board by hand: an empty board offers "Add a card" and "Copy a prompt for an agent", a double click or the "+" control creates a card where it should stand, `refEdges: true` draws edges for `ref` fields that are created by dragging a card's handle onto another card (one field, a choice of fields or a refusal with a reason, replace after a question) and removed with `Delete`, and a card menu with Open page, Edit and Delete; read only cards stay untouched.
- Floating panels come to the front when pressed, dragged or opened; menus, the page and dialogs stay above them.
- Views are managed from the tab bar; the details panel, command palette, shortcuts dialog and the theme switch (light, dark, system) are in the shell.
- Custom HTML card templates for kinds on boards.
- Draggable panels, with the legend in its own panel. The legend title stays in place while its content scrolls.
- Tree view joined paths: a "Join paths" toggle (default from `anchors.draw: link`) turns transition stubs into link edges to the real target, so shared screens exist once; columns follow the rank over tree and link edges, back links are dashed, links route through the gaps and channels around nodes and share their last segment, and the node panel and full cards list "Leads to" and "Reached from".
- Tree view scope boundaries: `scope: { field }` stops the focus at nodes that start their own scope (lit as exits), a "Whole branch" button widens it, the index shows scopes as sections and a flag button marks a scope start in the entity file.
- Kind fields with `export: false` stay out of the JSON export.
- Link fields: a `url` field type (absolute http or https, `url-invalid` otherwise) shown with no configuration as a small icon button on tree nodes, full cards and the node panel, board and status board cards, list rows, the entity page and the details panel; figma.com links get a Figma mark. The details panel and the entity page add, change and clear a link through a dialog and the entity patch path. The demo screens carry two placeholder Figma links.
- Mapping: `map-brief` and both `hook` formats recommend the Figma MCP server and tell the agent to record frame URLs when the project has `url` fields.
- Tree view: a click in the screen map focuses the entry (smooth zoom to its subtree, the rest dimmed) instead of filtering, an eye button per entry hides its subtree from the diagram, the legend is a collapsible island in the bottom right corner and the card mode offers compact and full.
- The closed features button is draggable and shares its position with the features panel; the closed panel buttons look like one set of islands.
- Tab groups: views with the same `tabGroup` share one tab with a list of them; move a view to a group, rename a group or ungroup from the tab menus, or pick a group in the new view dialog. Edits change only the touched lines of the view files.
- The Repository section of the project menu is one row: the branch, a short state and icon buttons for the actions that apply, with details or errors in a quiet second line.
- Link graph labels avoid each other around the hovered or selected node: placed by priority, shortened or skipped when they would overlap, the hovered label always in full; the same on the local graph.
- The entity page and the relations block use filled chips and buttons without borders in both schemes.
- The zoom bar uses icon buttons, and the project menu is shorter: the current project on top, one line per other project, a compact section for search, findings and shortcuts, and the theme as one segmented control.

### Documentation
- Features, concepts and stages are link targets: wikilinks `[[@feature/<id>]]`, `[[@concept/<id>]]`, `[[@stage/<concept>/<stage>]]` and `ref` fields with `kind: "@feature"`, `"@concept"` or `"@stage"`, validated by `check`, in the index (concept and stage nodes, their stage and feature edges) and in every query; the concept brief lists the related documents.
- Markdown in texts (headings, emphasis, lists, links, code, tables, block quotes, task items) in the details panel, the list details and the page, through `marked` and the card sanitizer, with wikilinks inside.
- A `body` field for kinds of notes and pages: the whole Markdown body of the file is one field, read and written byte for byte.
- The entity page: a full page reading view with properties, Markdown texts and backlinks, opened from the details panel, a list row, the command palette or the URL, with page to page navigation, browser back and a hover preview for every wikilink.
- The details of a feature always show the documents that point at it; a link to a concept or stage reveals it in the concepts panel.
- Writing in the app: "New" in the list toolbar, the command palette, the entity page and every status board column opens the edit form in create mode (required fields first, the rest under "More fields", an optional id derived from the title), validated like `check` before anything is written; "Delete" in the page and the list details asks for confirmation and names what still links to the entity.
- Link autocomplete: `[[` in a text field of the edit form opens a popup of entities, features, concepts and stages that inserts the full wikilink, with keyboard control, undo and IME safety.

### Concepts and stages
- Concepts: named sets of features stored in `concepts/<id>.yaml`, with status, color and group; a concepts panel on the left and per-concept hiding of features in every view.
- Stages inside a concept: an ordered plan of features, with their own brief and addresses such as `<concept>/<stage>`.
- Planning an area of a tree: "Plan this area…" in the row menu of the tree index gives the entry's branch (up to nested scope starts) a switch and puts it into a new or an existing concept, optionally into an existing or a new stage, in one validated server operation (`POST /concepts-from-area`), with a summary before anything is written; index rows show a dot in the concept color that reveals the concept. The scope flag moved into the same row menu.
- Stages and built state on the paths: tree nodes show the stage of their area (a badge on the area start, a thin accent inside, in the concept color, from the switch of the node or its nearest ancestor, else `plannedBy`), a check with the evidence as tooltip on built nodes, a legend section with nodes and built nodes per stage that follows the "Map after" choice, and three index toggles, "Plan marks", "Dim what is not built" and "Only what is built" (the current state of the application: the last one removes what is not built and keeps the dimmed path to each built node). `requil concept area` does the area write from the CLI with `--dry-run`, and `check` warns with `concept-stage-tree-order` when an area sits in an earlier stage than the area it hangs under.
- Planning an area without a switch: "Plan this area…" now writes `plannedBy: <concept>/<stage>` (or `<concept>` for no stage yet) on the first step through `POST /area-plan`, creating the concept or a new stage (with no features) when chosen. The dialog is two choices and one button: a concept preselected from the project, a stage as one radio choice with "No stage yet" and "New stage" (the next free name prefilled), a live summary (steps, nested areas keeping their own plan, what the node has today, the result), "Remove from the plan" for an own plan, and the old switch flow behind "Also make this area switchable" with required fields first, derived values prefilled, pick lists of existing values and the rest under "More fields". `requil concept area` writes `plannedBy` by default (`--remove`, `--dry-run`) and makes a switch with `--switch`. The plan resolver takes the nearest own plan, switch or `plannedBy`; the map after a stage and hidden concepts remove `plannedBy` areas from the tree, and `concept-stage-tree-order` also checks `plannedBy` areas.
- Stages are easy to find on the paths: the legend lists the concepts with a "Plan stages…" action and a line that says how to start, index rows of area starts carry the stage as a chip, the node panel and full cards show the stage with "Change" (or "Plan this area…"), and a focused entry gets one line with its stage and a "Plan…" button. New view labels `planStages`, `planHint`, `stage`, `notPlanned`, `changePlan`, `planFocused`.
- Features with overlays, choices, requirements, cost, balance and impact, computed by a domain-free engine from `switches.yaml`.

### Agent index and CLI
- Documents are first class in the index: `index/docs.tsv` (address, status, targets) and a Documents section in `INDEX.md` with counts per status; `INDEX.md` names the three commands to start with.
- `list` takes several kinds, `--where field=value` (alternatives, `!=`, empty, list fields, ids or addresses) and `--fields`; `changes` lists the entities changed since a git revision or a day, uncommitted ones first; `entity set` changes fields of an entity in place with the validation of `entity new`, keeping the flow style of the front matter (also for edits from the app); `check --json`; the template filter `|plain` keeps summaries of linked prose readable.
- The CLI runs from a cached bundle rebuilt when its sources change: about 0.2 s per call instead of about 1 to 3.4 s.
- `requil skills list | install | status`: installs the skills for Claude Code (`.claude/skills`) or Codex (`.agents/skills`) in a project or the home directory, copied or linked, refuses to overwrite edited copies without `--force`, and reports copies that are behind.
- Generated `INDEX.md`, `FORMAT.md` and `index/*.tsv` that let an agent read a project in a few thousand characters.
- CLI: `check`, `index`, `find`, `list`, `show`, `card`, `refs`, `path`, `subtree`, `impact`, `concept`, `export`, `import-json`, `new`, `map-brief`, `hook`, `pack` and `entity new` / `entity rm` (create with validation and a derived id; delete guarded by the entities that still point at it).
- `check` validates entities, references, switches, concepts, views, tracked repositories and project plugin rules, and exits with code 1 on errors.

### Repository support
- Projects inside a git repository, or cloned from a repository URL (including GitHub shorthand), with a change monitor and the actions fetch, pull, commit and push through local `git` and `gh`.

### Mapping
- Tracked repositories (`repos` in `project.yaml`, machine paths in `repos.local.yaml`) and `evidence` entries with a repository, file and commit.
- `map-brief` for updating the map after code changes and `hook` for generating the instructions an application repository carries to keep the map current.
- Entity states `built`, `planned` and `concept`.

### Templates and skills
- Project templates `empty`, `product` and `product-model`, a standard HTML card template, and project creation from a template or a copy.
- Kind packs in `templates/packs/` that add kinds, views, card templates, detail layouts, samples and plugins to an existing project: `requil pack list | show | add`, `GET /api/packs`, `POST /api/projects/:id/packs` and "Add from a pack…" in the tab bar, with a plan shown before anything is written, refusal on missing kinds or conflicts, `--skip-existing` and a `packs` record in `project.yaml`. Shipped packs: `decision-log`, `data-model`, `user-flows` and `release-notes` (a plugin with a timeline view type and a check rule).
- Agent skills `requil-read`, `requil-edit`, `requil-docs`, `requil-new-project`, `requil-views`, `requil-plugin`, `requil-map-code` and the contributor skill `requil-dev`; `requil-read` is the fast index skill and `requil-docs` covers writing decisions, milestones and notes.
- The `docs` pack: the documentation folder of a project (decisions through the included `decision-log`, milestones, notes and a map of links in the `Docs` tab group). Packs can include packs (`includes`), the install plan reports included packs and the tab groups of the added views, and `decision-log` 0.2.0 adds `concept` and `supersedes`. The `product` and `product-model` templates ship with the pack (the `product-model` decision kind is now the pack's), and `examples/demo` has documents linked to its screens, endpoints, tables, features and stages.
- Repository layout with `templates/`, `skills/`, `examples/`, a git-ignored `projects/` workspace and documents for contributors.

### Removed
- The classic theme (the 1:1 reproduction of the reference page), its reference mode and the reference comparison suite (`test:parity`, `test:screenshots`) were retired. The look is now `base.css` plus the minimal layer, with three color schemes: light, dark and system (the default). Old `?theme=` values and saved preferences (`minimal`, `minimal-dark`, `minimal-system`, `classic`) still work. A saved tree `focus` and the `auto` card mode are still read and ignored.
