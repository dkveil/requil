# Requil: tool spec

Status: implemented. The spec did not wait for approval (the user's decision of 2026-12-02: continuous work until 2026-12-03 07:00). Decisions made without the user are collected in section 12 for review, and the test results are in section 14.

Detailed documents: [format.md](format.md) (entity files, kinds, exports, CLI), [packs.md](packs.md) (kind packs added to an existing project), [switches.md](switches.md) (switches, overlays, cost, impact, templates), [details.md](details.md) (details panel), [agent-index.md](agent-index.md) (index and commands for agents), [ui-theme.md](ui-theme.md) (themes), [views/graph.md](views/graph.md), [views/tree.md](views/tree.md), [views/doc.md](views/doc.md), [views/list.md](views/list.md).

Paths are relative to the bundle directory (the one that holds `GOAL.md`).

## 1. Goal and scope

`requil/` is a local tool for mapping products. The files are for agents (readable without running the app, clean diffs), the UI is for people (boards, trees, lists, switches, details). The tool knows no domain: entity kinds, views, switches and texts come from the project data. Completion criterion: `reference/reference-project/db-playground.html` reproduced 1:1 as the project `projects/reference-project/`, where the only custom code of that project is the screen mockup renderer.

Out of scope: a query language, an editor of entity kinds in the UI, accounts, several people working at once, cloud, MCP, Electron, importer implementations, project diff, concept promotion (section 11).

## 2. Glossary

- Project: a directory with configuration, entity kinds, entities, views, UI state and plugins.
- Entity kind (kind): a definition of fields, types, references and descriptive sections. It is data.
- Entity: one file, one object of a given kind.
- Switch: an entity of the kind named in `switches.yaml` that can be turned on or off. A choice is a group of switches of which exactly one is always on.
- Overlay: a change that an enabled switch applies to other entities (a new entity, added fields, fields marked as removed, footnotes, merged lists).
- Presence condition: the keys `when` and `unless` on an entity or on any nested object. A project can give them its own names (`conditions` in `project.yaml`).
- View: a configuration of type `graph`, `tree`, `doc` or `list`, or a view from a plugin.

## 3. Data format

### 3.1 Comparison

| Criterion | YAML | JSON with a schema | Markdown with YAML frontmatter |
| --- | --- | --- | --- |
| An agent reads and edits without a tool | yes | yes, but quotes and commas are easy to break | yes |
| One entity per file, readable diff | yes | so-so: long texts on one line, no comments | yes |
| Prose next to data | poorly: `|` blocks with indentation, no headings | no: text in strings with `\n` | yes: the file body is plain Markdown with headings |
| Parsing in the browser and in Node | yes, `yaml` is already a dependency | yes, natively | yes, `yaml` reads the frontmatter, 40 lines of own code split the body |
| Minimum of dependencies | 0 new | 0 new, but a JSON Schema validator would be a new dependency | 0 new |
| Comments and field order when the UI saves | yes (`yaml` Document API) | there are no comments | yes (like YAML) |

### 3.2 Decision

Markdown with YAML frontmatter. Structured data lives in the frontmatter, prose (descriptions, rationale, open questions) lives in the body as `## Heading` sections. Reasons: it is the only format that puts prose next to data without losing readability, it adds no dependency, and validation is done by the kind definitions (zod is already a dependency), so JSON Schema brings nothing beyond a new package. Definitions and configuration (kinds, views, switches) are plain YAML, because they contain no prose.

### 3.3 Entity file

Path: `entities/<kind>/<id>.md`. The file name is the `id` (letters, digits, `-`, `_`, `.`, up to 96 characters).

```markdown
---
id: auth-local
group: Do ustalenia
choice: auth
name: Logowanie i 2FA u nas
summary: Hasło i ustawienia 2FA w naszej bazie.
details:
short: U nas
---

## Jak jest dziś

- Hasło i ustawienia 2FA są w bazie starego panelu.

## Do ustalenia

- To jeden z dwóch wariantów.
```

Rules:

- The frontmatter is a YAML map. Key order is significant and preserved.
- The body sections are declared in the kind definition (`sections`): each one maps a heading to a field (nested ones too, for example `details.today`) and has the type `list` (bullets `- ...`, each bullet is one string) or `text` (a paragraph, one string).
- A field moved to the body can have a key without a value in the frontmatter (`details:`). This is a placeholder: it sets the position of the field among the keys. Without the placeholder the field goes to the end. The order of the subkeys follows the order of the sections in the body.
- A section with a heading and no content is an empty list or an empty string. A missing heading means a missing field.
- Section text is not interpreted as Markdown: a list bullet is a raw string up to the end of the line. A string with a newline stays in the frontmatter.
- Text before the first section heading and sections not declared in the kind are free notes. The tool preserves them and they do not go into exports.
- The order of entities in a collection: `entities/<kind>/_order.yaml` (a list of `id`). An entity outside the list goes to the end alphabetically, and lint reports a warning.

### 3.4 Common fields

Every entity and every nested object can have:

- `state`: `built`, `planned` or `concept`.
- `evidence`: a list of entries `{ file }`, `{ commit }` or `{ endpoint }`, optionally with a `note` and a `repo` (a tracked repository, see docs/specs/mapping.md). The claim `state: built` without `evidence` is a lint warning.
- `plannedBy: <concept>/<stage or feature>`: the plan an element came from, kept after it is built (docs/specs/mapping.md).
- `when: <switch id>`: exists only when the switch is on.
- `unless: <switch id>`: disappears when the switch is on.

A project can rename the condition keys: `conditions: { when: feature, unless: hiddenBy }`.

## 4. Project

```
projects/<id>/
  project.yaml          name, description, conditions, references to other projects, plugins, view order, tracked repositories, installed packs
  repos.local.yaml      local checkout paths of the tracked repositories on this machine (optional, git-ignored, see docs/specs/mapping.md)
  switches.yaml         configuration of switches, overlays, cost and impact (optional)
  details.yaml          layout of the details panels (optional)
  kinds/<kind>.yaml     entity kind definitions
  entities/<kind>/      entities and _order.yaml
  views/<id>.yaml       views
  concepts/<id>.yaml    concepts: named sets of switches (optional, see docs/specs/concepts.md)
  exports/<name>.yaml   assembling entities into one JSON document (optional)
  plugins/<name>/       the project's own code
  ui/state.json         UI state: switches, active view, modes (written by the UI)
  ui/layout.json        layout: node positions on boards (written by the UI)
  INDEX.md, FORMAT.md   generated for agents
```

Content (`entities`, `kinds`, `views`) and UI state (`ui/`) are separate: moving a table or clicking a switch never changes a content file.

### 4.1 Registry

The registry is a file with a list of paths; relative paths are resolved from the registry file. With the `REQUIL_REGISTRY` variable the tool reads that file and its sibling with the `.local` suffix (`registry.local.yaml`), and new projects go next to it. Without the variable it reads, in this order, the tracked `examples/registry.yaml` and the local `projects/registry.local.yaml` of the repository (either may be missing); projects created or cloned in the app go to `projects/<id>/` and are appended to `projects/registry.local.yaml`, which is created on demand. `projects/` is git-ignored. Project templates live in `templates/projects/<id>/` of the repository (kinds, views, `project.yaml`, no entities) with a `template.yaml` manifest (schema `docs/schemas/template.v1.json`); the template list in the app takes the name and description from `template.yaml` and falls back to `project.yaml`. Scaffolding does not copy `template.yaml`, a template `README.md` or `preview.png`, and it copies the template's `.gitignore` (`ui/state.json`, `repos.local.yaml`). HTML card templates for boards live in `templates/cards/<id>/` (`template.yaml`, `card.html`). Kind packs, reusable pieces added to an existing project (kinds, views, card templates, detail layouts, plugins, samples), live in `templates/packs/<id>/`; the format, install rules and surfaces are in [packs.md](packs.md).

Creating a project in the UI: empty, from a template, as a copy of the kinds and views of another project (without entities and without UI state), or from a git repository URL (a clone next to the registry, every project found in it is registered). Switching projects: a list in the top bar. A project inside a git repository gets a status line, check, pull, commit and push in the project menu and a notice when the remote changed: [repository.md](repository.md).

### 4.2 References between projects

`project.yaml`:

```yaml
uses:
  - { as: prod, path: ../production-map }
```

A reference to an entity of another project is `<alias>:<id>` in a field of type `ref` (the kind follows from the field definition), for example `fk: prod:account`. Entities from a project named in `uses` are read-only: the tool loads them, resolves references and shows them as nodes marked with their origin, but it never writes to someone else's directory. Lint reports a reference to a nonexistent alias or entity.

## 5. Entity kinds

`kinds/<kind>.yaml`:

```yaml
id: table
name: Tabela
plural: Tabele
description: Tabela bazy panelu.
idField: id            # key that holds the id in the data; false = id only in the file name
summary: "{summary}"   # template of the one sentence for INDEX.md
fields:
  summary: { type: text, required: true }
  x: { type: number }
  fields:
    type: list
    of:
      type: object
      fields:
        name: { type: string, required: true }
        type: { type: string }
        pk: { type: boolean }
        fk: { type: ref, kind: table }
        values: { type: list, of: { type: string } }
sections:
  - { field: details.today, heading: Jak jest dziś, type: list }
```

Field types: `string`, `text`, `number`, `boolean`, `enum` (`values` with `value` and `label`), `ref` (`kind` or `kinds`, optionally `item` for a reference to a list item in an entity, `by` for a reference by the value of another field, `also` for values allowed without an entity, `separator` for the form `id.item` in one text, `loose` for text that does not have to be a reference; described in [format.md](format.md)), `list` (`of`), `object` (`fields`), `map` (`of`, optionally `keys` as a `ref`), `children` (a list of `id` of child entities of a given kind: the hierarchy), `embed` (an entity of another kind stored inside, for example a table added by a feature), `any`.

The definition produces: entity validation, reference lint (every `ref`, `children`, map keys, `when`/`unless` conditions), the format description in `FORMAT.md` and the edit form in the UI. The `lint_schema.py` of the reference page is no longer needed: its checks are references and values from lists, which follow from the definitions.

## 6. Switches, choices, overlays

Configuration in `switches.yaml` (schema and description: `docs/specs/switches.md`). The engine is a pure function of the state:

- `requires`: turning a switch on turns on the required ones, turning it off turns off the dependent ones (cascade).
- choice: turning an option on turns off the others; one is always on.
- default values and their revisions (changing the defaults for saved states).
- overlays: `add` (new entities), `extend` (appended list items), `remove` (items marked as removed), `merge` (merging the lists of an entity with the same `id`). Every item of the result carries the information which switch brought it in.
- `when`/`unless` conditions on entities and nested objects.
- switch cost (numbers from overlays with Polish plural forms) and impact (a list of changes in other entities, from text templates and with links to the entity in a view).

Switches and choices work in all views: the switches panel is part of the shell, and every view gets the same effective state.

Text templates: `"{title} ({lane.name})"`. A path in braces walks through fields and references (`lane` is a `ref`, so `lane.name` reads the entity). `^` is the parent object. Filters: `|join`, `|count` and `|label` (the label of an `enum` field, for a reference the summary of the target entity or its `id`; described in [switches.md](switches.md)). A template can be a list of variants: the first one whose paths all have a value wins. This is not a query language: there are no conditions, loops or functions.

## 7. Views

`views/<id>.yaml` has `id`, `name`, `type` and the configuration of the type. The configuration of each type is described in `docs/specs/views/<type>.md`.

- `graph`: a board. Nodes are entities of the listed kinds drawn with built-in card renderers or a renderer from a plugin. Edges come from `ref` fields. Starting positions come from entity fields, position changes go to `ui/layout.json`. Auto layout in columns by links, fit to content, zoom, reset. Nodes with no position at all are placed automatically on the first render (when the view has `autoLayout`), next to the ones already arranged. A click on a card can open the details (`onCardClick: details`).
- `tree`: a hierarchy of one or several kinds from a children field or from a reference to the parent; the minimum is the kind, the hierarchy source and the title template, while groups, variants, anchors, mockups and chips are optional. Compact mode (diagram) and full mode (cards), branch filter, index, node details panel, transitions between branches.
- `doc`: a page made of blocks (heading, paragraph, steps, cards with a table, table, list) with filters.
- `list`: a table of entities with filters and entity details, with an edit form.

Common to all views: the switches panel, the details panel, links from the details to an entity in another view (the view centers and highlights the entity), view state in `ui/state.json`.

Look: the style of the reference page carried over 1:1 as the core stylesheet (`src/app/styles/classic.css`, classes with the `bp-` prefix). The DOM structure of the views matches the reference page, so the parity tests read both screens with the same extractor.

Themes ([ui-theme.md](ui-theme.md)): classic (default, 1:1 with the reference page) and minimal (the overlay `src/app/styles/theme-minimal.css` under the attribute `data-bp-theme="minimal"`) in a light variant, a dark variant and one that follows the system. The same DOM and the same texts; the choice is in the project menu and is remembered in the browser.

Relations block: the details panel (and the details of the `list` view) can show a "Relations" section (the `relations` block in `details.yaml`, described in [details.md](details.md)): outgoing references ("Points to") and incoming ones ("Referenced by") from the core index, grouped by kind and relation, with counters and buttons that lead to the entity. Style: `src/features/details/details-relations.css` and the `.bp-list-relations` classes in `src/features/list-view/list-view.css`, in both themes.

## 8. Plugins

`project.yaml`: `plugins: [plugins/screen-mockup]`. A plugin is a directory with two ES modules:

- `index.tsx` (or `index.ts`, `index.jsx`, `index.js`): the export `plugin` of type `BlueprintPlugin`, the UI part loaded by the browser;
- `rules.ts` (optional): the exports `rules` and `importers`, the logic part without React. The CLI loads `rules.ts` first and, when it is missing, `index.*` (then it reads the rules and importers from `plugin`). The browser loads only `index.*` and runs the rules from `plugin` once per project load (the findings go to the list of load findings); a plugin that wants its rules in the UI too re-exports them from `rules.ts` in `plugin`.

Types (`src/core/model/plugin.types.ts`, the import `import type { ... } from '@core/model'` works in a plugin):

```ts
type PluginUi = {
  renderers?: Record<string, RendererComponent>;
  views?: Record<string, ViewComponent>;
};

type PluginLogic = {
  rules?: Rule[];
  importers?: Importer[];
};

type BlueprintPlugin = { id: string } & PluginUi & PluginLogic;

type RendererProps = { value: unknown; entity?: Entity; bundle: Bundle; isOn: (item: unknown) => boolean; options?: Record<string, unknown> };

type ViewProps = { view: ViewDef; context: ViewContext };

type ViewContext = {
  bundle: Bundle;
  engine: SwitchEngine;
  switchState: SwitchState;
  isOn: (item: unknown) => boolean;
  viewState: Record<string, unknown>;
  setViewState: (patch: Record<string, unknown>) => void;
  navigate: (target: { view?: string; kind: string; id: string }) => void;
  showDetails: (target: { kind: string; id: string }) => void;
  renderers: Record<string, RendererComponent>;
  findRenderer: (name: string) => RendererComponent | null;
};

type Rule = { id: string; check: (context: RuleContext) => Finding[] };
```

A view from a plugin gets in `context` the project, the engine and the switch state, `isOn`, its own state from `ui/state.json` with a save function, navigation to an entity in another view, opening of the details panel and the renderers of all plugins of the project. Built-in views may ignore `context`.

### 8.1 Importers (interface only)

An importer reads code (a Liquibase changelog, Next.js routes, `routes.rb`) and returns the entities that exist in the code. The tool shows the difference and writes files only after consent. For now only the interface exists, nothing runs it.

Configuration in `project.yaml`:

```yaml
importers:
  - { plugin: liquibase, id: changelog, sourceRoot: ../../backend, options: { changelog: db/changelog.xml } }
```

`plugin` is the `id` of a plugin from `plugins`, `id` is the `id` of an importer in that plugin, `sourceRoot` is the code directory relative to the project, `options` are passed to the importer unchanged.

```ts
type Importer = {
  id: string;
  title: string;
  describe: () => { reads: string[]; produces: string[] };
  run: (context: ImporterContext) => Promise<ImportResult>;
};

type ImporterContext = {
  sourceRoot: string;
  options: Record<string, unknown>;
  readFile: (path: string) => Promise<string>;
  glob: (pattern: string) => Promise<string[]>;
  bundle: Bundle;
};

type ImportResult = {
  entities: { kind: string; id: string; data: { state: 'built'; evidence: Evidence[] } & Record<string, unknown> }[];
  missing: { kind: string; id: string; reason?: string }[];
  findings: Finding[];
};
```

- `entities`: entities found in the code; each has `state: built` and a non-empty `evidence` list (`{ file }`, `{ commit }` or `{ endpoint }`, optionally a `note`).
- `missing`: project entities that are no longer in the code (candidates for a state change or removal).
- `findings`: remarks of the importer.

The result is checked with the schema `ImportResultSchema` (`src/shared/plugins/import-result.schema.ts`): `id` must match the entity id pattern (`ENTITY_ID_PATTERN`: letters, digits, `-`, `_`, `.`, up to 96 characters). The `importers` entry in `project.yaml` is part of the project schema (`ImporterRefSchema`, `src/core/schema/importer-ref.schema.ts`): a bad entry is the error `project-invalid`. `check` warns with `importer-plugin-missing` when `plugin` is neither the `id` nor the directory name of any plugin from `plugins`, and with `importer-missing` when the plugin has no importer with that `id` (warnings, because importer implementations come later).

The project `reference-project` has one plugin: the screen mockup renderer. Everything else is done by the core.

## 9. Agent layer

Details of the layer (addresses, index files, relations, query commands, token budgets, freshness): [agent-index.md](agent-index.md).

- `INDEX.md`: a generated project map meant to be read in full (kinds with entity counts, hierarchies, switches, views, recipes "question -> grep or command", source fingerprint), under 1.2k tokens.
- `FORMAT.md` and `index/format/<kind>.md`: generated format rules and the format of each kind (fields, types, references, sections, example).
- `index/*.tsv`: listings for grep (entities, edges, hierarchy, switch impact), one fact per line.
- CLI: `node bin/requil.mjs check <project directory>` (or `npm run check -- <directory>`): loading, entity validation, reference lint, validation of `switches.yaml`, `details.yaml` and the configuration of every view, rules from the project's plugins, `importers` entries, index refresh, exit code 1 on errors. Also `export` (assembles the JSON document), `import-json` (splits a JSON document into entity files), `index [--verify]`, the query commands `find`, `list`, `show`, `card`, `refs`, `path`, `subtree`, `impact` and `new` (a new project without the UI).
- Agent skills in the root `skills/` directory (`requil-read`, `requil-edit`, `requil-new-project`, `requil-views`, `requil-plugin`, `requil-map-code`), the contributor skill `requil-dev` in `requil/.claude/skills/`, and a short `AGENTS.md` (with `CLAUDE.md`) in the tool, in every project and in every template. Description and installation: `docs/agents/README.md`.
- The CLI works without a build step and without new dependencies: `bin/run-ts.mjs` loads the TypeScript code through Vite, which is already a dependency.
- The core (`src/core`) is pure functions over the loaded project, without React and without the DOM. The same code runs in the browser and in the CLI, and will run in an MCP server or in Electron.

## 10. Writing

- The UI writes state (`ui/state.json`) and layout (`ui/layout.json`) separately from content.
- Editing content from the UI changes only the given keys through the `yaml` Document API: comments, field order and free notes in the body stay.
- The server watches the project directory. A file change made by an agent refreshes the open app.

## 11. Later stage (description only)

- Project diff: comparing two projects with shared kinds by `id`: entities only in A, only in B, different fields. The result is a `list` view with a filter by the kind of difference. It builds on the core `assemble`, which gives the canonical form of an entity.
- Concept promotion: moving an entity from a concepts project to the production map: a copy of the file, a change of `state` from `concept` to `planned`, replacing `alias:id` references with local ones, an entry in `evidence`. Always with the user's consent, with a diff preview.
- Importer implementations, an MCP server (the tools `list`, `read`, `check`, `write` over the core), Electron.

## 12. Decisions made without the user (for review)

1. Format: Markdown with YAML frontmatter for entities, YAML for configuration (section 3).
2. Zero new runtime dependencies. The only new dependency is `playwright` as a devDependency for the parity tests: it does not go into the app and has no runtime cost.
3. The board and the tree are drawn on an own canvas (pan, zoom, HTML cards, SVG edges) as in the reference page, not through `@xyflow/react`. Reason: 1:1 with the reference page and a shared test extractor. Tailwind is not used by the new UI: the style of the reference page is plain CSS with the `bp-` prefix. Both dependencies stayed in `package.json` for the user to decide.
4. The previous SPA code with fixed kinds (boards, catalog, concepts, stages) was replaced. The previous data from `requil/model/` was moved to the project `projects/product-model/`, and its kinds and views are the `product-model` template.
5. A new layer `src/core` (alias `@core`) next to the app layers: code shared by the browser, the server and the CLI.
6. UI state and layout are in project files (`ui/`), not in localStorage, so that an agent sees them too.
7. Constants of the reference page that were written in its HTML code (colors and names of systems, labels of node kinds, labels of migration statuses) became project data (the kind `system`, value lists in the definitions, view configuration). They do not go into the JSON export.
8. The spec did not wait for approval.
9. DOM contract: the views render the structure of the reference page with classes and ids prefixed with `bp-` and with the `data-*` attributes of the reference page (for example `data-table`, `data-feature`). These names sound domain-specific, but they are only style names and test anchors: the behavior is driven by project data. Renaming them is a mechanical replacement in `classic.css`, the components and the test extractor.
10. The reference page keeps all three tabs in the DOM and hides the inactive ones, the tool mounts only the active view. The parity test treats an unmounted element the same as a hidden one (the same goes for the selection and the filter read from a hidden layer). This is the only normalization in the test besides the class prefix.
11. The project picker button is the first element of the tab bar. This is the only visible difference from the reference page (the tabs are shifted to the right).
12. The style of the screen mockups (`.bp-screen`, `.bp-si`) lives in the project's plugin, not in the core stylesheet.
13. The checks from `lint_schema.py` that cannot be derived from the kind definitions were not carried over, because they would require a second code file in the project: tables of the panel database must point to a table, use of a table from a feature without its switch, column names in `removes`, a decision not pinned to anything, text hygiene. The mechanism is ready: `check` runs the plugin rules (`rules`). A transition that points to an anchor instead of an id (`ref` with `by` and `also`) and migration column targets in the form `table.column` (`ref` with `separator`, `item` and `loose`) are already checked by the kind definitions.
14. The old SPA code lives in `legacy/` next to the tool (outside the tool's repo), to be removed after review.
15. `playwright` 1.65.2 downloaded its own Chromium browser (revision 1255) into the Playwright cache.
16. The minimal theme is a CSS overlay on the same DOM, switched in the project menu and remembered in the browser (`localStorage`, key `blueprint.theme`), not in the project files: it is a preference of the viewer. The classic theme stays the default and the only one compared with the reference page pixel by pixel.
17. Dark mode only for the minimal theme (other values of the same tokens); the classic theme has no dark mode.
18. The agent index is TSV files (one fact per line, grep) instead of Markdown tables: the cheapest format in the measurement (`agent-index.md`, section 2). `INDEX.md` stays a short map in Markdown.
19. Wikilinks `[[kind/id]]` are optional: they work in prose and `check` verifies them, but the existing prose of `reference-project` was not rewritten (that would change the JSON export and the round-trip test).
20. Mentions of ids in text (the `mention` relation) are off by default and enabled per project (`index.mentions` in `project.yaml`), because in the measurement most hits were ordinary words.
21. The `ref` type got the options `by` (a reference by the value of another field), `also` (values allowed without an entity), `separator` (the form `id.item` in one text) and `loose` (text that does not have to be a reference), so that the checks of the reference page can be expressed with a kind definition instead of project code.
22. The app server accepts write requests only from its own address (the `Origin` header equal to the server address) and only with `Content-Type: application/json`; files outside the tool directory, the registry and the projects from the registry are not served.
23. The `new` command creates a project in any directory with the same function as the UI; a project made as a copy gets `AGENTS.md` and `CLAUDE.md` from the `empty` template (the instructions of the source project concern its data).
24. The template filter `|label` for a reference gives the summary of the target entity from the `summary` template of its kind (in line with the index contract), not the `name` field, because the core does not know field names. The default `{field}` is unchanged.
25. The board places nodes without a position only on the first render and only with `autoLayout` in the view; nodes added later (for example by a switch) wait for "Arrange", so that the layout does not change by itself during work.
26. The projects to be released start in the default state: `reference-project` without `ui/` (like the reference page), `product-model` with only `ui/layout.json` (a readable layout of the three boards). The tests work on copies of the projects.
27. UI improvements after the review of patterns on Mobbin ([../research/ui-mobbin.md](../research/ui-mobbin.md)): a command palette (Ctrl+K or `/`), a shortcuts dialog (`?`), findings split into errors and warnings, new project modes as cards, a list with visible active filters and a details panel in a grid. The new shell elements are mounted outside the containers compared with the reference page and appear only when invoked. Toggles instead of checkboxes and the remaining polish apply only to the minimal theme.
28. The index after the second review: a fifth column `condition` in `edges.tsv`, the condition of an entity as a conjunction with its ancestors and an alternative of embeddings, the `item` relation for every target with `#`, an unknown command flag ends with exit code 1, the hierarchy also from a `ref` field with the option `parent: true`, warnings about summaries (`summary-short`, `summary-long`, `summary-duplicate`).
29. The user-facing agent skills live in the root `skills/` directory (`requil-dev` in `requil/.claude/skills/`) and were not installed in the user's home directory. Installation instructions: [../agents/README.md](../agents/README.md).
30. The language of the tool is English (the user's decision of 2026-12-03, for the open source release). The texts of the UI shell and the default labels of the views are in English, with no mechanism for several languages: a project that wants other labels sets them in `details.yaml` and `views/*.yaml`. The project `reference-project` has Polish labels written out explicitly, so the 1:1 match with the reference page stays. The values of the `state` field are `built`, `planned`, `concept` (previously Polish); the `product-model` data was converted. Validation messages, CLI output, the generated `INDEX.md` and `FORMAT.md`, the skills and the documents are in English as well.

## 13. Stage plan

1. Core: format, loading, kinds, lint, `INDEX.md`, `FORMAT.md`, CLI, JSON assembly.
2. The engine of switches, overlays, templates, cost and impact.
3. Server, registry, UI shell, plugins.
4. The views `graph`, `tree`, `doc`, `list`, the switches panel and the details panel.
5. Export of the reference page to `projects/reference-project/` and a byte-exact round-trip test.
6. The mockup renderer and Playwright tests comparing with the reference page.

## 14. Tests and results (2026-12-03)

All commands run in `requil/`. The tests work on copies of the projects in a temporary directory (they do not create `ui/` in `projects/` or `examples/`). `npm test` runs `test:roundtrip`, `test:engine`, `test:core`, `test:index`, `test:editor`, `test:views`, `test:concepts`, `test:repo`, `test:cards`, `test:mapping`, `test:templates`, `test:packs` and `test:parity` in turn. The suites that need the local-only fixtures (`projects/reference-project`, `projects/product-model`, `reference/`: `test:roundtrip`, `test:engine`, `test:core`, `test:index`, `test:editor`, `test:views`, `test:parity`) print `SKIPPED: local fixture <path> is not present` and exit with code 0 when a fixture is missing. The `REQUIL_LOCAL_FIXTURES` variable replaces the repository root when looking up those fixtures (for example a directory that does not exist, to see the skips).

| Command | What it checks | Result |
| --- | --- | --- |
| `npm run typecheck`, `npm run build` | types and the app build | exit code 0 |
| `npm run test:roundtrip` | the JSON assembled from `projects/reference-project/` against the content of `<script id="schema">` of the reference page, byte for byte; `parse -> serialize` of every entity file; comments preserved on edit | byte-identical (252382 characters), 234/234 files |
| `npm run test:engine` | the switch engine against functions cut on the fly from the code of the reference page (state, cascades, overlays, cost, open questions, impact) in 51 states, plus 5 deliberate configuration mutations | 85688 comparisons, 0 differences, all mutations detected |
| `npm run test:core` | `requires` cycle, broken `switches.yaml`, id validation, `unset`, typed references (`by`, `also`, `separator`, `loose`), the template filter `|label` (9 templates), `importers` entries (missing plugin, missing importer, bad entry), API protection (Content-Type, Origin), `fs.allow` without a restart, index refresh by the server after a file change and after an edit from the UI | 27/27 |
| `npm run test:index` | token budgets (table below), typed references, determinism (19 files, 0 differences after the second run), detection of a stale index, edge consistency (878 edges, 0 `ref` without a target), commands on `product-model`, `list` (17/17 `table` entities, paging, unknown kind exit code 1), `new` (template, copy with `AGENTS.md`, registry, duplicate id exit code 1), wikilinks and mentions | OK |
| `npm run test:editor` | editing an entity through the server and through `patchEntity`: comments, key order and notes stay; a change on disk during the edit | 25/25 |
| `npm run test:views` | Playwright: a tree from a children field and from a reference to the parent (both modes), the `product-model` tree (27 nodes), a plugin with only `rules.ts` in the CLI, a plugin rule on the findings list in the app (1 entry, 1 run), the `product-model` boards without `ui/` (10, 21 and 4 cards, 0 overlaps, the layout saved and the same after reloading) | 12/12 checks OK |
| `npm run test:parity` | Playwright: the reference page and the tool side by side, 23 states (default, everything off, everything on, 20 random), scopes: switches, database model, details, flows (both modes, every branch filter, mockups), migration, navigation between views, node overlaps | 1513171 comparisons, 0 differences in content and geometry, 0 console errors, 0 overlaps (296 s) |
| `node tests/parity/run.mjs --only=overlaps --theme=minimal` and `--theme=minimal-dark` | node overlaps in the minimal theme, 23 states | 0 overlaps, 0 console errors in both variants |
| `npm run test:packs` | plan and install of every shipped pack into a temporary project (0 errors after install, index refreshed); refusal for a missing required kind and for conflicts with nothing written; `skipExisting`; samples on and off; comments and key order of `project.yaml` and `details.yaml` kept; the `packs` record; dry run writes nothing; the plugin rule of a pack runs after install; CLI exit codes; API routes | 56/56 |
| `npm run test:templates` | every `templates/projects/*`, `templates/cards/*` and `templates/packs/*` has a `template.yaml` valid against `docs/schemas/template.v1.json` and the tool's zod schema, with `id` and `type` matching the folder; declared `contents` match the files; no generated files in templates; `.gitignore` in every template and example; `check` on a temporary copy of every project template and example gives 0 errors and 0 warnings; the committed index of every example is current; every card template passes the HTML card sanitizer without losing an element, attribute or style rule | 37/37 |
| `npm run check -- ../projects/reference-project` | validation, lint, configuration, plugins, index | 0 errors, 0 warnings |
| `npm run check -- ../projects/product-model` | as above | 0 errors, 8 warnings (external systems `built` without `evidence`, known) |
| `node bin/requil.mjs index ../projects/reference-project --verify` | the index is up to date | exit code 0 |
| `node tests/parity/screenshots.mjs` (three themes), `node tests/parity/pixel-diff.mjs` | screenshots to `docs/parity/{reference,tool,minimal,minimal-dark}/` and a pixel comparison of the reference page with the tool | a difference of 0.24-0.33% of pixels, outside the tab bar at most 129 pixels out of 1.7 million |

Token budgets (`npm run test:index`, `reference-project`, tokens = characters / 3.5):

| Question | Before | After | Limit |
| --- | --- | --- | --- |
| project map (`INDEX.md`) | 17797 (`INDEX.md` + `FORMAT.md`) | 1054 | 1200 |
| who points to `table/account` (whole entity): grep `edges.tsv` | 20800 (46 files) | 681 | 1000 |
| who points to `table/account` with columns: grep `edges.tsv` | 20800 (46 files) | 1482 | 1600 |
| who points to `table/account`: `refs --in` | 20800 (46 files) | 627 | 1000 |
| what `self-signup` changes: `impact` | 4900 (18 files) | 179 | 600 |
| branch to `step/bulk-summary`: `path` | 13700 (90 files) | 186 | 200 |

`INDEX.md` of the project `product-model`: 686 tokens.

The parity test detects real differences: changing one word in the description of one table of the project gives 2 differences and exit code 1.
