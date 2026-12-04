# Changelog

## Unreleased

### Map and views
- Local web app (React, Vite dev server with an API plugin) that renders a project folder as views and writes edits back to the files.
- View types: board (cards and edges on a pannable, zoomable canvas), tree (compact and full mode), list, document (blocks) and HTML page (sandboxed iframe).
- Views are managed from the tab bar; the details panel, command palette, shortcuts dialog and the theme switch (light, dark, system) are in the shell.
- Custom HTML card templates for kinds on boards.
- Draggable panels, with the legend in its own panel.
- Tree view: a click in the screen map focuses the entry (smooth zoom to its subtree, the rest dimmed) instead of filtering, an eye button per entry hides its subtree from the diagram, the legend is a collapsible island in the bottom right corner and the card mode offers compact and full.
- The closed features button is draggable and shares its position with the features panel; the closed panel buttons look like one set of islands.
- Tab groups: views with the same `tabGroup` share one tab with a list of them; move a view to a group, rename a group or ungroup from the tab menus, or pick a group in the new view dialog. Edits change only the touched lines of the view files.
- The zoom bar uses icon buttons, and the project menu is shorter: the current project on top, one line per other project, a compact section for search, findings and shortcuts, and the theme as one segmented control.

### Documentation
- Features, concepts and stages are link targets: wikilinks `[[@feature/<id>]]`, `[[@concept/<id>]]`, `[[@stage/<concept>/<stage>]]` and `ref` fields with `kind: "@feature"`, `"@concept"` or `"@stage"`, validated by `check`, in the index (concept and stage nodes, their stage and feature edges) and in every query; the concept brief lists the related documents.
- Markdown in texts (headings, emphasis, lists, links, code, tables, block quotes, task items) in the details panel, the list details and the page, through `marked` and the card sanitizer, with wikilinks inside.
- A `body` field for kinds of notes and pages: the whole Markdown body of the file is one field, read and written byte for byte.
- The entity page: a full page reading view with properties, Markdown texts and backlinks, opened from the details panel, a list row, the command palette or the URL, with page to page navigation, browser back and a hover preview for every wikilink.
- The details of a feature always show the documents that point at it; a link to a concept or stage reveals it in the concepts panel.

### Concepts and stages
- Concepts: named sets of features stored in `concepts/<id>.yaml`, with status, color and group; a concepts panel on the left and per-concept hiding of features in every view.
- Stages inside a concept: an ordered plan of features, with their own brief and addresses such as `<concept>/<stage>`.
- Features with overlays, choices, requirements, cost, balance and impact, computed by a domain-free engine from `switches.yaml`.

### Agent index and CLI
- Generated `INDEX.md`, `FORMAT.md` and `index/*.tsv` that let an agent read a project in a few thousand characters.
- CLI: `check`, `index`, `find`, `list`, `show`, `card`, `refs`, `path`, `subtree`, `impact`, `concept`, `export`, `import-json`, `new`, `map-brief`, `hook` and `pack`.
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
- Agent skills `requil-read`, `requil-edit`, `requil-new-project`, `requil-views`, `requil-plugin`, `requil-map-code` and the contributor skill `requil-dev`.
- Repository layout with `templates/`, `skills/`, `examples/`, a git-ignored `projects/` workspace and documents for contributors.

### Removed
- The classic theme (the 1:1 reproduction of the reference page), its reference mode and the reference comparison suite (`test:parity`, `test:screenshots`) were retired. The look is now `base.css` plus the minimal layer, with three color schemes: light, dark and system (the default). Old `?theme=` values and saved preferences (`minimal`, `minimal-dark`, `minimal-system`, `classic`) still work. A saved tree `focus` and the `auto` card mode are still read and ignored.
