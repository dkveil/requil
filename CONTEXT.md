# Requil glossary

The words of the product, in the order you meet them. Use these terms in code, docs and issues.

**Project.** A folder with `project.yaml` that describes one product as Markdown and YAML files. The files are the source of truth; the UI and the CLI read and write them.

**Registry.** The list of projects the app opens: `examples/registry.yaml` (tracked examples) plus `projects/registry.local.yaml` (local, git-ignored). Projects created in the app go to `projects/`.

**Entity.** One thing on the map, stored as `entities/<kind>/<id>.md` with YAML fields and optional Markdown sections. Its address is `kind/id`; a list item inside it is `kind/id#list.key`.

**Kind.** The type of an entity (for example screen, endpoint, table), defined in `kinds/<kind>.yaml`: its fields, summary template and how it is drawn. The tool knows no kinds; every project brings its own.

**Reference.** A field that points to another entity. References form the edges of the graph and drive the queries `refs`, `card` and `path`.

**View.** A tab that shows project data: board (graph of cards and edges), tree (hierarchy), list (filterable rows), status board (columns by status), link graph (everything that links to everything), stages (the documentation of the stages of each concept), document (page made of blocks) or HTML page (free-form content in a sandbox). Views are configured in `views/<id>.yaml`.

**Card and card template.** A card is how an entity is drawn on a board. A card template is an HTML file (`card.html`, with a `template.yaml`) that replaces the built-in card for a kind.

**Feature (switch).** A named option that can be turned on or off in `switches.yaml`. Entities and list items can depend on a feature, so the map shows the product with or without it.

**Choice.** A group of features of which exactly one is on, for example one pricing model out of several.

**Overlay.** A rule that says what a feature adds to, merges into, extends or removes from other entities when it is on.

**Concept.** A named set of features that people discuss and decide on as a whole, stored in `concepts/<id>.yaml`. A concept can be hidden in every view at once and produces a brief for a coding agent.

**Stage.** A step of work inside a concept: an ordered list of the concept's features to build together.

**Brief.** A compact Markdown text for a coding agent: a concept or stage with its features and their impact (`concept`), or what to update on the map after code changes (`map-brief`).

**State.** The `state` of an entity: `built` (exists in the code, needs evidence), `planned` (decided, not built) or `concept` (an idea under discussion).

**Evidence.** The `evidence` of a built entity: where it lives in code, as `repo`, `file` and optionally `endpoint` or `commit`.

**Tracked repository.** An application repository listed under `repos` in `project.yaml`, whose code the map follows. Local checkout paths live in the git-ignored `repos.local.yaml`.

**Mapping.** Updating the map so it matches the code of the tracked repositories, in portions and with evidence. The workflow is described in `docs/specs/mapping.md`.

**Template.** A starter for something new, described by `template.yaml`. A project template is a whole starter project; a card template is an HTML card for boards. Both live in `templates/`.

**Pack.** A reusable piece added to a project that already exists, stored in `templates/packs/<id>/`: kinds, their views, card templates, detail layouts, sample entities and, when the tool lacks something, a plugin that brings it. Installing a pack never overwrites what the project has; it is recorded under `packs` in `project.yaml`.

**Included pack.** A pack named in another pack's `includes`, installed together with it; one the project already has is left as it is. The `docs` pack includes `decision-log`.

**Document.** An entity of a kind that holds prose about the product rather than a part of it: a decision, a milestone (a stage of work as a document) or a note, from the `docs` pack. The index treats a kind with a body field or a `ref` field to `@feature`, `@concept` or `@stage` as a document kind and lists its entities in `index/docs.tsv` and the Documents section of `INDEX.md`.

**Example.** A tracked, neutral project in `examples/` that passes `check` with no findings and serves as a demo and a test fixture.

**Skill.** A folder with `SKILL.md` that teaches an agent one task with Requil (reading, editing, creating projects, views, plugins, mapping). User-facing skills live in `skills/`; the contributor skill `requil-dev` lives in `requil/.claude/skills/`.

**Plugin.** Project-specific code in the project folder: a renderer, a rule for `check` or an importer. It extends one project without changing the tool.

**Wikilink.** A link in prose: `[[kind/id]]`, `[[kind/id#list.key]]` or with a label `[[kind/id|text]]`. It gives the `link` relation in the index and is a button in the app, with a hover preview.

**Link target.** Anything a wikilink or a `ref` field can point to: an entity, a feature (`@feature/<id>`, the switch entity), a concept (`@concept/<id>`) or a stage (`@stage/<concept>/<stage>`). Concepts and stages are nodes of the index without being entities.

**Body field.** A kind with `body: <field>` keeps the whole Markdown body of its files in one field, for notes and pages; it has no sections.

**Page.** The full page reading view of one entity in the app (`?page=<kind>/<id>`): properties, texts rendered as Markdown and the relations as backlinks.

**Status board.** A `kanban` view: one kind in columns by the value of one `enum` field (or the common `state`). Dragging a card to another column, or its "Move to" menu, changes that one key in the entity file; "New" in a column creates an entity with that value.

**Link graph.** A `links` view: every entity, feature, concept and stage of the index as a dot sized by its connections, every link as a line, laid out by a force directed layout that stays put across reloads. Hover, search, a kind legend and a depth control focus it; dragging a node pins it.

**Local graph.** The small link graph on an entity page: the entity with its neighbours one or two steps away; a click opens the neighbour's page.

**Building a board by hand.** On a board (`graph` view) a person adds cards with a double click or the "+" control, links two cards by dragging the handle of one onto the other (which writes a `ref` field), removes such a link with `Delete` and edits or deletes a card from its menu.

**Panel order.** Floating panels that overlap stack by use: the one pressed, dragged or opened last is on top.

**Create form.** The edit form in create mode, opened from a list, the command palette, a page or a board column. It writes a new entity file through the same validation as `check`; the CLI equivalent is `requil entity new`.

**Link autocomplete.** Typing `[[` in a text field of the edit form opens a popup of link targets (entities, features, concepts, stages) that inserts the full wikilink.

**Index.** What makes reading cheap for agents: the generated `INDEX.md` (project map), `FORMAT.md` and `index/*.tsv`, plus the CLI queries `find`, `list`, `show`, `card`, `refs`, `path`, `subtree` and `impact`. `check` refreshes them.

**Look and color scheme.** The app has one look, defined by `base.css` plus the minimal layer `theme-minimal.css`, and three color schemes: light, dark and system (follows the operating system, the default). The scheme is a preference of the viewer, kept in the browser, not in the project.

## How the pieces fit

A project holds entities of the kinds it defines. Views draw those entities, using card templates for boards. Features, choices and overlays let the same map show different variants of the product; concepts group features and stages break a concept into work. Entities carry a state and evidence, so the map can say what is built and where. Agents read the map through the index and the CLI, and edit the files guided by skills. Project templates and examples give new projects a start, and packs add ready-made kinds and views to a project later; the tool in `requil/` knows none of the domain words, they all come from project data.
