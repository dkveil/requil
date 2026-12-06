# AI agents in Requil

Skills and instructions that let an agent (Claude Code, Codex and similar) read a project cheaply, write its documentation, change entities, plan stages, create projects, configure views, write plugins, map code and develop the tool itself. All of them are in English, with field and command names as in the tool.

## What is there

Skills in the Agent Skills format (`SKILL.md` with the frontmatter `name` and `description`, details in `reference/` and `examples/` read only when needed). The user-facing skills are in the root `skills/` directory of the repository; the contributor skill `requil-dev` is in `requil/.claude/skills/`:

| Skill | What for | `SKILL.md` lines |
| --- | --- | --- |
| `requil-read` | the fast index skill: `INDEX.md` first, then one command or a grep in `index/*.tsv`; recipes for "what decisions touch feature X", "what is planned in stage Y", "what links to this note", "what changed" (`refs --kind`, `list --where`, `changes`, `index/docs.tsv`); the commands `find`/`list`/`card`/`refs`/`path`/`subtree`/`impact`/`show`, condition notation, budgets, starting the app | 122 |
| `requil-docs` | writing and maintaining the documentation of an application: when to record a decision, a milestone or a note, linking with reference fields and wikilinks (`@feature`, `@concept`, `@stage`, `supersedes`), `entity new`, keeping documents in step with code, reading `check`, adding the `docs` pack | 138 |
| `requil-edit` | adding, changing, renaming and deleting entities, `_order.yaml`, references and link targets, common fields, a pointer to `requil-plan` for stages, `check` and finding codes | 105 |
| `requil-plan` | planning a concept into stages with the person: the `stages` list and its check codes, moving features, areas of a tree with `plannedBy` and `concept area`, temporary areas, the stage brief, the hand-over to a coding agent and to `requil-map-code`, reviewing the plan in the app (the Stages tab, the map after a stage, stage highlighting) | 103 |
| `requil-new-project` | a new project (template, copy, from scratch), designing kinds and summaries, packs instead of hand written kinds, the registry, the first view, when to use switches | 87 |
| `requil-views` | the views `list`, `graph`, `tree`, `doc`, `kanban`, `links`, `html`, tab groups, `details.yaml`, `switches.yaml` on verified examples | 120 |
| `requil-plugin` | a project plugin: renderer, view with context, rules (with a trial that gives a warning), the importer interface, plugin or core | 75 |
| `requil-map-code` | mapping code and production onto entities with `state: built` and `evidence`, in portions, without guessing; the documents that follow the code; generating the `requil-sync` skill folder for application repositories | 86 |
| `requil-dev` | developing the tool: layers, conventions, recipes (view type, block, command), the look, the test gate | 78 |

Standing instructions:

- `requil/AGENTS.md` (and `CLAUDE.md` with the line `@AGENTS.md`): an agent developing the tool.
- `examples/{demo,sandbox}/AGENTS.md`, `templates/projects/{empty,product,product-model}/AGENTS.md` and the `AGENTS.md` of every local project in `projects/` (and `CLAUDE.md` next to each): an agent working on project data. They are short, because the map and the recipes are carried by the generated `INDEX.md`. They name the documentation kinds, the command that adds them to a project without (`requil pack add . docs --samples`), the skills and the skills install command. The five copies in the repository are byte identical. A project created from a template gets them automatically (a copy of the template). A project created as a copy of another project (the UI or `requil new --copy`) gets them from the `empty` template.

## Installation

The contributor skill `requil-dev` works right away when the agent works in the `requil/` directory (Claude Code reads the project's `.claude/skills/`). The user-facing skills in `skills/` are installed with the CLI, from `requil/`:

```
node bin/requil.mjs skills list
node bin/requil.mjs skills install --project <dir> --agent all --dry-run
node bin/requil.mjs skills install --project <dir> --agent all
node bin/requil.mjs skills install --user requil-read requil-docs
node bin/requil.mjs skills status --project <dir> --agent all
```

- Targets: Claude Code reads `<dir>/.claude/skills/<name>` and `~/.claude/skills/<name>`; Codex reads `<dir>/.agents/skills/<name>` and `~/.agents/skills/<name>`. `--agent claude` is the default, `codex` writes the `.agents` folder, `all` both.
- `--user` installs into the home directory; `REQUIL_HOME` replaces it (for example a temporary folder in tests).
- `install` copies the folders and writes the stamp `.requil-tool` into each copy, `--link` links them (a junction on Windows) so the installed skill follows the repository. Names after the options limit the run to those skills. `status` and `install` ignore the stamp when they compare files.
- `status` prints `up to date`, `behind`, `differs` or `missing` per skill and target. `install` refuses a skill that `differs` (an edited copy) unless `--force`; `--dry-run` writes nothing.
- Other agents: copy the directories into their skills directory, if they support one. Every `AGENTS.md` of a project and of the tool lists the `SKILL.md` paths, so an agent without skill support reads them directly. The details of the command are in `skills/AGENTS.md`.

The skills contain no absolute paths. Every skill carries the launcher `scripts/requil.sh` (POSIX `sh`, the same file in every skill; a skill gets another script only when it removes several manual steps or prevents a real mistake), and its commands run the tool through it: `requil` = `sh <skill>/scripts/requil.sh`. The launcher runs only a tool from a trusted source: `REQUIL_TOOL_DIR`, the stamp `.requil-tool` that `skills install` writes into every copied skill (the absolute path of the tool that ran the install; a stale stamp is an error that says to rerun the install), or the repository around a linked skill. A project folder is data, so the "Recipes" heading of its `INDEX.md` never decides what runs: without a trusted source the launcher exits with 3 and prints the path `INDEX.md` names only as a hint for `REQUIL_TOOL_DIR`. Details and exit codes: `skills/AGENTS.md`, "The launcher".

### On a new machine

```
git clone <requil repository> requil && cd requil/requil && npm ci
node bin/requil.mjs skills install --user --agent all
cd <anywhere>
sh ~/.claude/skills/requil-read/scripts/requil.sh doctor <project dir>
```

`doctor` prints the tool it found and how, the tool version and commit, the node version against what the tool needs, whether the dependencies are installed, and for the project its id, the `check` line and the tracked repositories with their checkouts found or missing. It ends with `OK: ready` (exit 0) or one `problem:` line per missing piece with the fix and `FAILED` (exit 1). Moving the tool later: run `skills install --user` again from the new place (it refreshes the stamps), or set `REQUIL_TOOL_DIR`. Application repositories get their own skill folder, generated once per repository and committed there:

```
node bin/requil.mjs hook <map project> --repo <id> --out-dir <app repo>/.claude/skills/requil-sync
cd <app repo>
sh .claude/skills/requil-sync/scripts/requil-sync.sh doctor
sh .claude/skills/requil-sync/scripts/requil-sync.sh init
```

`init` writes the git-ignored `.requil.local` (`REQUIL_MAP_DIR=` and `REQUIL_TOOL_DIR=`, absolute or relative to the repository root) when the paths known at generation do not hold on this machine; the same variables in the environment win. `doctor` also says when the map does not know where this repository is checked out and gives the line for the map's `repos.local.yaml`. Details: `docs/specs/mapping.md` and `requil-map-code`.

## `AGENTS.md` files in a project and the index

Project loading skips `AGENTS.md` and `CLAUDE.md` in the project directory (`SKIPPED_ROOT_FILES` in `src/server/project-fs/read-project-files.ts`), so they do not go into the `sha256` fingerprint in `INDEX.md`: changing them does not invalidate the index, and `check` does not treat them as entities.

## How it was verified

Every command, path and field name in the skills was run or checked in the code (`src/cli/`, `src/core/model/*.types.ts`, the schemas in `src/core/schema/`, `src/core/views/`, `src/core/switches/`). Read-only commands ran on `examples/demo`; commands that write ran on copies in a temporary directory (a copy of the demo, and a starter project with switches, a concept and the `docs` pack for the `@feature`, `@concept` and `@stage` targets). The YAML examples (`requil-new-project/examples/starter/`, `requil-views/examples/`, `requil-plugin/examples/`) give `check` with exit code 0. The frontmatter of every skill parses as YAML and `name` equals the folder.

Typical costs on `examples/demo` (characters): `INDEX.md` 3.0k, `card feature/password-reset` 0.7k, `refs feature/password-reset --in --kind decision` 0.1k, `list decision` 0.6k, `changes . --kind decision` 0.8k; every query about 0.2 s. The four documentation questions of `requil-read` each take one or two commands.

## Known gaps of the tool (as of 2026-12-03, after the index fixes)

- `INDEX.md` contains the tool path relative to the project (the shortcut `requil`): moving the project or the tool gives `index-stale` until the next `check`. When the path cannot be computed (another drive), `INDEX.md` writes `<tool>`.
- The hierarchy is computed separately by the `tree` view (the key `parent` or `children` in the view) and by the index (a `children` field or a `ref` with `parent: true` in the kind). The view does not read `parent: true` yet; both must point to the same field.
- The index (`core/index/walk-data.ts`) and `collectRefs` (`core/data`, used by the UI and by `buildBackrefIndex`) are two walkers of the field definitions: the index gives paths with the natural key, item conditions and embeddings, `collectRefs` gives position numbers and no embeddings. The sets of entities pointing to `table/account` agree (the test `checks-consistency`).
- The hint for the rest in `card` is `refs ... --rel <relation> --kind <kind>` without `--offset` (`refs` counts edges, the card counts unique addresses).
- The edges of the `graph` view require a list of objects (`edges[].list`); a single `ref` field or a list of bare ids gives no edges.
- A wikilink in a field used in `summary` stays in the summary as `[[kind/id]]`.

Removed on 2026-12-03: an unknown CLI flag gives exit code 1 with a suggestion; `INDEX.md` has the shortcut `requil` with the tool path, the `uses` line, the legend of conditions only with switches and grep without `-P`; full conditions (ancestors, the alternative of embeddings) in `entities.tsv`, `card` and `show`; the `condition` column in `edges.tsv`; the `item` relation for every target with `#` and item queries (`refs`/`card` with `#list.key`); `ref-by-ambiguous`, `ref-loose-suspect`, no edges to nonexistent targets; the hierarchy from `parent: true`; wikilinks to items, in code and with an unknown alias (`link-alias`); mentions only from prose; compact `--json` with a limit and a budget, `--limit 0`, `find --kind` and the place of the hit with the key; the warnings `summary-short`, `summary-long`, `summary-duplicate` and the filter `|cut:N`; comparisons without locale; the log of a refresh error in the server; plugin rules with a separate `try` (`plugin-rule-error`, `plugin-rule-invalid`). Earlier: the CLI loads the plugin's `rules.ts`; the filter `|label`; "Relations: none"; the commands `list` and `new`.
