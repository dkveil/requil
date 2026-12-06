# Requil

A local tool for mapping products. Project files are for agents (readable without running the app), the UI is for people (boards, trees, lists, switches, details). The tool knows no domain: entity kinds, views and texts come from the project data. Full description of the format: `../docs/specs/requil-spec.md`.

## Running

```
npm ci
npm run dev
```

The app starts at `http://127.0.0.1:4310`. Change the port with the `REQUIL_PORT` variable or the flag `npx vite --port 4311`. The address `?project=<id>` opens a specific project; without the parameter the first project from the registry opens.

`npm run build` checks types and builds the app. Project plugins are not part of the build: the browser loads them at runtime from the dev server.

## Project registry

The registry is a YAML file with a list of paths. By default the tool reads two files of the repository, in this order: the tracked `../examples/registry.yaml` (the example projects) and the git-ignored `../projects/registry.local.yaml` (your local projects); either may be missing. The `REQUIL_REGISTRY` variable points to another registry file instead, read together with its `.local` sibling. Paths are resolved from the registry file; the project `id`, name and description come from its `project.yaml`.

```yaml
projects:
  - path: reference-project
  - path: ../../other-repo/docs/production-map
```

Create a new project in the UI: the button with the project name in the top bar, then "New project…". The choices are: empty, from a template (`../templates/projects/<id>/` with its sample entities, without its `template.yaml`), or a copy of the kinds, views, `switches.yaml`, `details.yaml`, `exports/` and `plugins/` of another project, without entities and without UI state (with `AGENTS.md`, `CLAUDE.md` and `.gitignore` from the `empty` template). By default the directory is created in `../projects/` and the entry is added to `../projects/registry.local.yaml` (created on demand); with `REQUIL_REGISTRY` the directory goes next to that registry file. Without the UI the same is done by `node bin/requil.mjs new <dir> --id <id> --name <name> [--template <id> | --copy <project dir>] [--registry <file>]` (any directory; the entry goes to the given registry or to the default one when it exists).

## Project structure

```
<project>/
  project.yaml          id, name, description, conditions, uses, plugins, view order
  switches.yaml         switches and overlays (optional)
  details.yaml          layout of the details panels (optional)
  kinds/<kind>.yaml     definitions of entity kinds
  entities/<kind>/      entities (<id>.md: YAML front matter and Markdown sections) and _order.yaml
  views/<id>.yaml       views: graph, tree, doc, list or a type from a plugin
  concepts/<id>.yaml    concepts: named sets of switches (optional)
  exports/<name>.yaml   assembling entities into one JSON (optional)
  plugins/<name>/       the project's own code
  ui/state.json         UI state (written by the app)
  ui/layout.json        node positions on boards (written by the app)
  INDEX.md, FORMAT.md   generated for agents
```

A change to a content file on disk (for example by an agent) refreshes the open app. Writes to `ui/` do not refresh the view.

## Plugins

`project.yaml`: `plugins: [plugins/<name>]`. The directory must contain `index.tsx` (or `index.ts`, `index.jsx`, `index.js`); when the entry points to a file, that file is loaded directly. The module exports a named `plugin` object of type `BlueprintPlugin` (`src/core/model/plugin.types.ts`): a UI part (`renderers`, `views`) and an optional logic part (`rules`, `importers`):

```tsx
import { useState } from 'react';
import type { BlueprintPlugin, RendererProps, ViewProps } from '@core/model';
import './my-plugin.css';

const Mockup = ({ value, isOn }: RendererProps) => <div className="my-mockup">{String(value)}</div>;

const MyView = ({ view, context }: ViewProps) => {
  const [count, setCount] = useState(0);
  const first = context.bundle.entities.screen?.[0];
  return (
    <button onClick={() => (first ? context.showDetails({ kind: 'screen', id: first.id }) : setCount(count + 1))}>
      {view.name}: {count}
    </button>
  );
};

export const plugin = { id: 'my-plugin', renderers: { mockup: Mockup }, views: { 'my-type': MyView } } satisfies BlueprintPlugin;
```

A plugin may import `react` (the same instance as the app), types from `@core/model` and its own CSS files (`import './file.css'`). The app runs the `rules` of `plugin` once per project load and shows their findings on the load findings list. A plugin view works when a file in `views/` has `type` equal to a key in the plugin's `views`. It receives `view` (the configuration from YAML) and `context`: `bundle`, `engine`, `switchState`, `isOn`, `viewState` and `setViewState` (view state in `ui/state.json`), `navigate` (jump to an entity in another view), `showDetails` (the entity's details panel), `renderers` and `findRenderer`. A plugin load error goes to the load findings list (project menu).

Rules and importers can live in a separate `rules.ts` next to `index.tsx`, without React:

```ts
import type { Importer, Rule } from '@core/model';

export const rules: Rule[] = [{ id: 'no-summary', check: ({ bundle }) => [] }];
export const importers: Importer[] = [];
```

The CLI (`check`) loads `rules.ts` first and `index.*` only when it is missing. The browser loads only `index.*`, so rules that should be visible in the app must be in `plugin`. Importers are only an interface for now: an entry `importers: [{ plugin, id, sourceRoot, options }]` in `project.yaml` (schema `ImporterRefSchema`, `src/core/schema/importer-ref.schema.ts`; `check` warns with `importer-plugin-missing` when `plugin` is neither the `id` nor the directory name of a plugin from `plugins`, and with `importer-missing` when the plugin has no importer with that `id`), and a result `{ entities, missing, findings }` checked by the schema `ImportResultSchema` (`src/shared/plugins/import-result.schema.ts`); described in chapter 8 of the spec.

## CLI

```
npm run check -- ../projects/reference-project
node bin/requil.mjs            # list of commands (same as: npm run requil)
```

Every command has a list of allowed flags; an unknown flag ends with exit code 1 and a hint with the closest match. Commands:

| Command | What it does |
| --- | --- |
| `check <dir> [--no-write] [--json]` | loads the project, checks kinds, references (also `ref-by-ambiguous`, `ref-loose-suspect`), wikilinks, summaries, view configuration and `switches.yaml`, plugin rules (`plugin-rule-error` when a rule throws) and `importers` entries; without `--no-write` it refreshes `INDEX.md`, `FORMAT.md` and the whole `index/`, with `--no-write` it reports `index-stale`; `--json` prints the counts and findings as one JSON object. Exit code 1 on errors |
| `index <dir> [--verify]` | only writes the index; `--verify` writes nothing, exit code 1 when the index is stale |
| `export <dir> <name> [--out file]` | a JSON document according to `exports/<name>.yaml` |
| `import-json <dir> <name> <file.json \| file.html#id>` | splits a document into entity files |
| `new <dir> --id <id> --name <name> [--template <id> \| --copy <dir>] [--registry <file>]` | a new project (see above) |
| `find`, `list`, `show`, `card`, `refs`, `path`, `subtree`, `impact`, `changes` | queries for agents (see below) |
| `pack list \| show <id> \| add <dir> <id> [--samples] [--skip-existing] [--dry-run]` | packs from `../templates/packs/` (`../docs/specs/packs.md`) |
| `entity new <dir> <kind> [--id id] [--set key=value ...]`, `entity set <dir> <kind/id> [--set key=value ...] [--unset key ...]`, `entity rm <dir> <kind/id> [--force]` | create, change or delete one entity with the validation of `check` |
| `map-brief <dir> [--repo <id>] [--since <rev>]` | read-only brief for updating the map after changes landed in a tracked repository (`../docs/specs/mapping.md`) |
| `hook <dir> --repo <id> [--format skill\|agents] [--out <file> \| --out-dir <skill dir>] [--force]` | instructions that keep the map current, for an application repository: one `SKILL.md` or `AGENTS.md` section with the paths of this machine, or with `--out-dir` the `requil-sync` skill folder whose `scripts/requil-sync.sh` (`doctor`, `init`, `brief`, `check`, `requil`) finds the map and the tool on any machine (`../docs/specs/mapping.md`) |
| `skills list`, `skills install [--project <dir> \| --user] [--agent claude\|codex\|all] [--link] [--force] [--dry-run] [names...]`, `skills status` | install the skills of `../skills/` for Claude Code (`.claude/skills`) or Codex (`.agents/skills`); `REQUIL_HOME` replaces the home directory for `--user` |
| `concept <project dir> [concept id] [--features a,b,c \| --selected]` | the list of concepts or the brief of one concept for a coding agent (`../docs/specs/concepts.md`) |
| `concept area <project dir> <kind/id> (--concept <id> \| --name <name>) [--stage <id> \| --new-stage <name>] [--set key=value ...] [--dry-run]` | gives an area of a tree its switch and puts it into a concept and stage, the same write as the app; `--dry-run` prints the plan, see `../docs/specs/concepts.md` |

## Query commands for agents

An agent reads a project cheaply: `INDEX.md` first (it gives the `requil` shorthand with the tool path), then one command or a grep in `index/*.tsv`, and the entity file last. Commands (`node bin/requil.mjs <command> <dir> ...`, flags `--limit` (`0` = count only), `--offset`, `--budget`, `--json` (compact JSON, also subject to the limit and budget)):

- `find <text> [--kind kind]`: entities by id, alias, summary or field content (the place of the hit with the key of the list item).
- `list <kind[,kind...]> [--where field=value ...] [--fields a,b]`: the entities of the kinds (address and summary), filtered by field values (`status=open,decided`, `status!=done`, `supersedes=` for empty, `decisions=decision/x` on a list field), with field values as extra columns.
- `card <address>`: summary, condition, embeddings, hierarchy, references grouped (a cut group suggests `refs`).
- `refs <address> [--in|--out] [--rel r] [--kind kind]`: edges with their condition; the address `kind/id#list.key` narrows to one list item.
- `path <address>`, `subtree <address> [--depth N]`: the hierarchy from `children` fields and `ref` fields with `parent: true`.
- `impact <switch id>`, `show <address> [--brief] [--sections a,b]`.
- `changes [--since <revision | YYYY-MM-DD>] [--kind kind[,kind...]]`: the entities changed since a revision or a day (14 days by default), uncommitted ones first; file times outside git.

Timings on this machine, with the cached CLI bundle: about 0.2 to 0.3 s per query on `../examples/demo` and on a private project of 234 entities. The CLI runs from a bundle in `node_modules/.cache/requil-cli/`, rebuilt when a file under `src/`, `bin/`, `package.json`, `package-lock.json` or `tsconfig.json` changes (`REQUIL_CLI_CACHE=off` runs from source).

Addresses, index files (`edges.tsv` with the `condition` column), condition notation, relations, token budgets and freshness: `../docs/specs/agent-index.md`.

## Documentation in Requil

The `docs` pack (`node bin/requil.mjs pack add <dir> docs --samples`, already in the `product` and `product-model` templates) adds decisions, milestones and notes in the `Docs` tab group. They link to features, concepts and stages through `ref` fields (`@feature`, `@concept`, `@stage`) and wikilinks. The index lists them in `INDEX.md` (Documents) and `index/docs.tsv`; `list --where`, `refs --in --kind` and `changes` answer the usual questions in one command. Writing them: `../skills/requil-docs/SKILL.md`.

## Look and color schemes

One look, defined by `src/app/styles/base.css` plus the minimal layer `src/app/styles/theme-minimal.css`, with three color schemes: light, dark and system (the default, follows the operating system). Pick one in the project menu (section "Theme"); the choice is remembered in the browser's `localStorage` (`blueprint.theme`); the parameter `?theme=light|dark|system` takes precedence (the old values `minimal`, `minimal-dark`, `minimal-system` and `classic` still work). Description: `../docs/specs/ui-theme.md`.

## Command palette and shortcuts

`Ctrl+K` (`⌘K` on macOS) or `/` outside a text field opens the palette: it searches entities in the project index (identifier, aliases, summary, field values; like the `find` command), views, projects from the registry and commands (themes, "Load findings", "New project…", "Keyboard shortcuts"). Results come in groups with a counter; the arrow keys select, Enter opens (for an entity: goes to a view that shows it), Escape closes and returns focus. `?` shows the list of all shortcuts; the same list is in the project menu.

| Shortcut | Where | Action |
| --- | --- | --- |
| `Ctrl+K`, `/` | everywhere (`/` outside a text field) | command palette |
| `?` | outside a text field | list of shortcuts |
| `Esc` | dialog, menu, panel | closes, focus returns to where it was |
| `+` `=` `-` `0` | canvas | zoom in, zoom out, 100% |
| `J`, `K` | list | next, previous item |
| `↑`, `↓` | focused list row | neighboring row |
| `Enter`, `Space` | list row | select or deselect |

Code: `src/features/command-palette/`, `src/features/shortcuts/` (state of the shell dialogs, global shortcuts, list of shortcuts). Description: `../docs/specs/ui-theme.md`, the section about the shell.

## Tests

| Script | What it checks |
| --- | --- |
| `npm run typecheck`, `npm run build` | types (`tsc --noEmit`) and the app build |
| `npm run test:roundtrip` | the JSON assembled from `projects/reference-project/` against the JSON of the reference page, byte for byte; `parse -> serialize` of every entity file; comments kept on edit |
| `npm run test:engine` | the engine of switches, overlays, cost and impact against the reference code in 51 states plus deliberate mutations |
| `npm run test:core` | a `requires` cycle, a broken `switches.yaml`, id validation, `unset`, typed references, the `|label` template filter, `importers` entries, API protection (Content-Type, Origin), `fs.allow`, index refresh by the server |
| `npm run test:index` | token budgets, typed references, index determinism, detection of a stale index, edge consistency, commands on `product-model`, `list` and `new`, wikilinks and mentions, the documents of the demo (`list --where`, `--fields`, `check --json`, `index/docs.tsv`, `changes`) |
| `npm run test:editor` | editing an entity through the server and `patchEntity`: comments, key order and notes stay |
| `npm run test:views` | Playwright: a tree from a children field and from a reference to the parent, the `product-model` tree, a plugin with only `rules.ts` in the CLI, plugin rules on the findings list in the app, `product-model` boards without `ui/` (placing nodes that have no position, 0 overlaps, saving the layout) |
| `npm run test:concepts` | concepts: loading and checking `concepts/<id>.yaml`, masking the switch state, the concept brief, creating and updating concepts through the server |
| `npm run test:templates` | the templates in `../templates/` and the examples in `../examples/`: `template.yaml` against `../docs/schemas/template.v1.json`, declared `contents` against the files, packs embedded in project templates equal to what an install writes, `check` on a temporary copy, the committed index of the examples, the HTML card sanitizer on every card template |
| `npm run test:packs` | pack planning and install through the core, the CLI and the API, included packs, tab groups in the plan, empty `@` targets |
| `npm run test:skills` | `requil skills list`, `install` and `status` in temporary directories (never the real home), the tool stamp, the launcher `scripts/requil.sh` (identical copies, executable bit, every way it finds the tool, `doctor` exit codes) run through a POSIX `sh` (on Windows the one of Git for Windows), and the CLI cache key |
| `npm run test:cards` | HTML card templates on the board in every color scheme, drag, click, "Arrange" without overlaps, the sanitizer against a malicious template |
| `npm run test:tree-focus` | Playwright: the tree view focus, layer visibility, the legend island and the draggable closed features button |
| `npm run test:tab-groups` | Playwright: tab groups, the project menu, the zoom bar, the theme switch and every `?theme=` value |
| `npm test` | every `test:*` script in sequence (also `test:repo`, `test:mapping`, `test:docs-core`, `test:docs-edit`, `test:link-graph`) |

Tests work on copies of the projects in a temporary directory: they do not change `../projects/` or `../examples/` and do not create `ui/` there. The public tests use `../examples/`. The suites that need the local-only fixtures (`../projects/reference-project`, `../projects/product-model`, `../reference/`) print `SKIPPED: local fixture <path> is not present` and exit with code 0 when one is missing; the `REQUIL_LOCAL_FIXTURES` variable replaces the repository root for that lookup (point it at a directory that does not exist to see the skips). Screenshots that the suites take go to the git-ignored `tests/out/`. Shared test helpers (paths, browser launch, a server on a copy of the projects) live in `tests/support/`.

## Skills and `AGENTS.md`

- `AGENTS.md` (and `CLAUDE.md` with the line `@AGENTS.md`): instructions for an agent developing the tool.
- `../skills/requil-*/SKILL.md`: `requil-read` (reading and the fast queries), `requil-edit` (changing entities), `requil-plan` (stages of a concept and the stage brief), `requil-docs` (decisions, milestones and notes), `requil-new-project` (new project and kinds), `requil-views` (views, details, switches), `requil-plugin`, `requil-map-code`. Installing them: `node bin/requil.mjs skills install --project <dir>` (or `--user`); a copied skill gets the stamp `.requil-tool` with the path of this tool, which its launcher `scripts/requil.sh` reads (`scripts/requil.sh doctor` checks a machine). Details in `../docs/agents/README.md`.
- `.claude/skills/requil-dev/SKILL.md`: developing the tool.
- Every project (and every template in `../templates/projects/`) has its own short `AGENTS.md` and `CLAUDE.md` for an agent working on the data.
