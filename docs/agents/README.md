# AI agents in Requil

Skills and instructions that let an agent (Claude Code, Codex and similar) read a project cheaply, change entities, create projects, configure views, write plugins, map code and develop the tool itself. All of them are in English, with field and command names as in the tool.

## What is there

Skills in the Agent Skills format (`SKILL.md` with the frontmatter `name` and `description`, details in `reference/` and `examples/` read only when needed). The user-facing skills are in the root `skills/` directory of the repository; the contributor skill `requil-dev` is in `requil/.claude/skills/`:

| Skill | What for | `SKILL.md` lines |
| --- | --- | --- |
| `requil-read` | reading a project: `INDEX.md`, grep in `index/*.tsv` (without `grep -P`), the commands `find`/`list`/`card`/`refs`/`path`/`subtree`/`impact`/`show`, condition notation, budgets, starting the app | 89 |
| `requil-edit` | adding, changing, renaming and deleting entities, `_order.yaml`, references, common fields, `check` and finding codes | 88 |
| `requil-new-project` | a new project (template, copy, from scratch), designing kinds and summaries, the registry, the first view, when to use switches | 77 |
| `requil-views` | the views `list`, `graph`, `tree`, `doc`, `details.yaml`, `switches.yaml` on verified examples | 84 |
| `requil-plugin` | a project plugin: renderer, view with context, rules (with a trial that gives a warning), the importer interface, plugin or core | 75 |
| `requil-map-code` | mapping code and production onto entities with `state: built` and `evidence`, in portions, without guessing | 66 |
| `requil-dev` | developing the tool: layers, conventions, recipes (view type, block, command), the test gate, the 1:1 rule | 67 |

Standing instructions:

- `requil/AGENTS.md` (and `CLAUDE.md` with the line `@AGENTS.md`): an agent developing the tool.
- `examples/{demo,sandbox}/AGENTS.md`, `templates/projects/{empty,product,product-model}/AGENTS.md` and the `AGENTS.md` of every local project in `projects/` (and `CLAUDE.md` next to each): an agent working on project data. They are short, because the map and the recipes are carried by the generated `INDEX.md`. A project created from a template gets them automatically (a copy of the template). A project created as a copy of another project (the UI or `requil new --copy`) gets them from the `empty` template.

## Installation

The contributor skill `requil-dev` works right away when the agent works in the `requil/` directory (Claude Code reads the project's `.claude/skills/`). The user-facing skills in `skills/` are installed by copying or linking them (there is no install command):

- Globally for Claude Code: copy or link the directories `skills/requil-*` into `~/.claude/skills/`.
- In a repository with project data (or this repository): copy or link them into `<repo>/.claude/skills/`.
- A link: `ln -s <repo>/skills/requil-read ~/.claude/skills/requil-read` (Linux, macOS, Git Bash with permission for symlinks). On Windows without administrator rights: `mklink /J %USERPROFILE%\.claude\skills\requil-read <repo>\skills\requil-read` (a junction).
- Other agents (for example Codex): copy the directories into their skills directory, if they support one. Every `AGENTS.md` of a project and of the tool lists the `SKILL.md` paths, so an agent without skill support reads them directly.

The skills contain no absolute paths and do not depend on their own location. The agent takes the tool path from the "Recipes" heading of the project's `INDEX.md` (from a project in `projects/` or `examples/` it is `../../requil`), or from the project's `AGENTS.md`, or asks the user.

## `AGENTS.md` files in a project and the index

Project loading skips `AGENTS.md` and `CLAUDE.md` in the project directory (`SKIPPED_ROOT_FILES` in `src/server/project-fs/read-project-files.ts`), so they do not go into the `sha256` fingerprint in `INDEX.md`: changing them does not invalidate the index, and `check` does not treat them as entities.

## How it was verified

All commands, paths and field names in the skills were checked in the code (`src/cli/`, `src/core/model/*.types.ts`, the schemas in `src/core/schema/`, `src/core/views/`, `src/core/switches/`) and by running them on copies of the projects in a temporary directory. The YAML examples (`requil-new-project/examples/starter/`, `requil-views/examples/`, `requil-plugin/examples/`) give `check` with exit code 0. In addition the app (a Vite server with the registry in a temporary directory, Playwright) opened all views of the examples (`list`, `graph`, `tree`, `doc`, a view from a plugin, a `plugin` card) without console errors and without a view configuration error.

### Trial 1: reading (`requil-read`) on a copy of `reference-project`

| Step | Characters |
| --- | --- |
| `SKILL.md` | 6 003 |
| `INDEX.md` | 3 898 |
| "who points to `table/account`": `card . table/account` (entities grouped by relation and kind) | 1 081 |
| the same scope edge by edge: `refs . table/account --in` (page of 40 out of 67) | 1 751 |
| "what `self-signup` changes": `impact . self-signup` | 666 |
| "the path to `step/bulk-summary`": `path . step/bulk-summary` | 408 |

In total 6.1k characters from the project data (`INDEX.md`, `card`, `impact`, `path`), 6.7k with the full edge list. Previously the same three questions required about 150 entity files (about 140k characters) plus the old `INDEX.md` and `FORMAT.md`. The conclusion from the trial: for the question "who points to" `card` answers more cheaply than `refs` (edges to list items, for example `#fields.status`, multiply the `refs` lines); the skill now says so.

### Trial 2: editing (`requil-edit`) on a copy of `reference-project`

Added the table `table/invoice_export` with the foreign key `fk: workspace` and the decision `decision/invoice-export-format` with `tables: [invoice_export]` and a wikilink in a section, both ids added to `_order.yaml`. Read: `FORMAT.md` (3 558 characters), `index/format/table.md` (1 212), `index/format/decision.md` (1 539), the ends of `_order.yaml`. Result: `check` exit code 0, 0 errors, 0 warnings, `index --verify` exit code 0, `card` shows the `ref` and `link` edges from the decision. A gap found by the trial: a column list with one item with `values: [csv, pdf]` in flow style passes `check`, but the tool would write it in block style (the round-trip test counts the style). The skill now describes the style rule.

### Trial 3: a new project (`requil-new-project`)

A copy of the `empty` project template into a temporary directory, `project.yaml` with a new `id`, the kinds `author` and `book` (`book.author: ref`, `genre: enum`, sections), a `list` view with filters, one entity of each. Result: `check` exit code 0, 0 findings, the index written (6 files), the summaries in `entities.tsv` with the author through a reference. The view opens in the app without errors. A gap: the `summary` template gives the raw `enum` value (`novel`, not `Powieść`); the skill describes it.

## Known gaps of the tool (as of 2026-12-03, after the index fixes)

- `INDEX.md` contains the tool path relative to the project (the shortcut `requil`): moving the project or the tool gives `index-stale` until the next `check`. When the path cannot be computed (another drive), `INDEX.md` writes `<tool>`.
- The hierarchy is computed separately by the `tree` view (the key `parent` or `children` in the view) and by the index (a `children` field or a `ref` with `parent: true` in the kind). The view does not read `parent: true` yet; both must point to the same field.
- The index (`core/index/walk-data.ts`) and `collectRefs` (`core/data`, used by the UI and by `buildBackrefIndex`) are two walkers of the field definitions: the index gives paths with the natural key, item conditions and embeddings, `collectRefs` gives position numbers and no embeddings. The sets of entities pointing to `table/account` agree (the test `checks-consistency`).
- The hint for the rest in `card` is `refs ... --rel <relation> --kind <kind>` without `--offset` (`refs` counts edges, the card counts unique addresses).
- The edges of the `graph` view require a list of objects (`edges[].list`); a single `ref` field or a list of bare ids gives no edges.
- A wikilink in a field used in `summary` stays in the summary as `[[kind/id]]`.

Removed on 2026-12-03: an unknown CLI flag gives exit code 1 with a suggestion; `INDEX.md` has the shortcut `requil` with the tool path, the `uses` line, the legend of conditions only with switches and grep without `-P`; full conditions (ancestors, the alternative of embeddings) in `entities.tsv`, `card` and `show`; the `condition` column in `edges.tsv`; the `item` relation for every target with `#` and item queries (`refs`/`card` with `#list.key`); `ref-by-ambiguous`, `ref-loose-suspect`, no edges to nonexistent targets; the hierarchy from `parent: true`; wikilinks to items, in code and with an unknown alias (`link-alias`); mentions only from prose; compact `--json` with a limit and a budget, `--limit 0`, `find --kind` and the place of the hit with the key; the warnings `summary-short`, `summary-long`, `summary-duplicate` and the filter `|cut:N`; comparisons without locale; the log of a refresh error in the server; plugin rules with a separate `try` (`plugin-rule-error`, `plugin-rule-invalid`). Earlier: the CLI loads the plugin's `rules.ts`; the filter `|label`; "Relations: none"; the commands `list` and `new`.
