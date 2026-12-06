# Mapping: the map follows the code

A Requil project can be the mapped current state of an application whose parts live in separate repositories (for example a frontend and a backend). People add those repositories to the project. After changes land on the main branch of a repository, the person asks their agent to update the map; every application repository carries instructions (a skill or an `AGENTS.md` section) that make its agents do this. Mapping does not depend on CI, because CI has no access to the map.

## Model

### Tracked repositories (`repos` in `project.yaml`)

```yaml
repos:
  - { id: web, role: frontend, path: ../web-app, url: git@example.com:team/web.git, branch: main, mapped: 3f2c9e1d0a7b }
  - { id: api, role: backend, url: git@example.com:team/api.git }
```

| Key | Required | Meaning |
| --- | --- | --- |
| `id` | yes | Short name: letters, digits, `-`, `_`, `.`, up to 48 characters. Used in evidence and in the commands. A repeated id is the error `repo-duplicate`. |
| `role` | no | Free text, for example `frontend` or `backend`. |
| `path` | no | Where the repository is checked out on this machine, relative to the project directory or absolute. Optional, because machines differ. |
| `url` | no | The remote. |
| `branch` | no | The main branch, `main` by default. |
| `mapped` | no | The commit hash up to which the map has been updated. |

A bad entry (for example an id with a space) makes `project.yaml` invalid (`project-invalid`). Type `TrackedRepo` in `src/core/model/bundle.types.ts`, schema `TrackedRepoSchema` in `src/core/schema/tracked-repo.schema.ts`.

### Local paths (`repos.local.yaml`)

An optional file next to `project.yaml`, local to the machine:

```yaml
web: { path: ../../code/web-app }
api: { path: D:/work/api }
```

It overrides `path` of the tracked repository with the same id (relative to the project directory or absolute). It must be git-ignored: add `repos.local.yaml` to the `.gitignore` of the repository that holds the map. It is not a project source file: loading, the change watcher and the index fingerprint skip it, so the generated index does not depend on the machine. A file that does not match `{ <repo id>: { path } }` is the warning `repos-local-invalid` and is ignored; an id that is not in `repos` is the warning `repos-local-unknown`. Code: `src/server/repos/` (`resolveRepos`).

### Evidence with a repository

The common field `evidence` accepts `repo` in every entry: `{ repo: web, file: src/cart/pay-button.tsx, note: pay action }`. `file` is a path from the root of that repository. With exactly one tracked repository `repo` may be omitted.

- Lint (core, no file system): a `repo` that is not an id from `repos` is the error `evidence-repo-unknown`.
- `check` (CLI, file system): for every evidence entry with `file` whose repository (the named one, or the only tracked one) has an existing local path, the file must exist there; a missing file is the warning `evidence-file-missing`. Repositories without a local path are skipped. When the project tracks repositories, `check` prints one info line: `Evidence files: 12 checked, 1 missing; 3 skipped in repositories without a local checkout (api: 3)`, plus the number of entries without `repo` when several repositories are tracked (those cannot be checked).

### `plannedBy`

An optional common key on an entity or any nested object: `plannedBy: <concept>/<stage>` or `<concept>/<feature>` (or just `<concept>`). It has two uses:

- The lightweight way to plan a node and its subtree into a concept or a stage before anything is built: the `tree` view reads it on the node or its nearest ancestor ([concepts.md](concepts.md), "Planning an area of a tree"), so "this branch is stage 1" needs no switch. `<concept>` alone means "in the concept, no stage yet".
- The trace left after promotion: it records the plan an element came from after the element has been promoted from a feature into the baseline (see the procedure), so the link survives hiding or finishing the concept.

- Not a non-empty text: the error `planned-by-type`.
- When the project has concepts: a concept id that does not exist, or a part that is neither a stage nor a feature of that concept, is the warning `planned-by-unknown` (a warning, because the origin is history and a concept may be reorganized later). A project without concepts (for example a separate production map) only gets the type check.

### `temporary`

An optional common key next to `plannedBy`: `temporary: true` (the element is temporary, its end is not decided) or `temporary: <concept>/<stage>` (it leaves when that stage is done), for example a stop gap screen of the first stage that a later stage removes or replaces. It applies to the element and its subtree; the nearest ancestor with the key wins, like plans.

- Neither `true` nor a non-empty text: the error `temporary-type`.
- When the project has concepts, a value that is not a stage of a concept of the project is the warning `temporary-unknown`.
- `plannedBy` and `temporary` are planning keys: the JSON export leaves them out of every entity unless the kind declares a field with that name.
- The `tree` view marks temporary areas and removes them from the map after their end stage ([views/tree.md](views/tree.md)); the stage brief lists the temporary areas that start or end in the stage ([concepts.md](concepts.md)).

`FORMAT.md` of a project mentions `repo` in the evidence line when the project tracks repositories and `plannedBy` when it has concepts.

## `requil map-brief <project dir> [--repo <id>] [--since <rev>]`

A read-only Markdown brief for an agent about to update the map. Sections:

1. `# Map brief: <name> (<id>)` and the project directory.
2. `## Tracked repositories`: one line per repository: id, role, branch, the mapped commit (or "never mapped"), whether a local checkout is available and where its path comes from (`project.yaml` or `repos.local.yaml`), the URL. Without any tracked repository: how to add one (`repos` with an example, `repos.local.yaml`, `mapped`).
3. `## Changes in <id> on <branch>` for each selected repository (all, or the one from `--repo`). With a local checkout: the range, the tip hash to record as `mapped`, `### Commits (N)` (`git log --oneline`, up to 50 lines, with the total) and `### Changed files (N)` (`git diff --name-status` between the start and the tip, status letter and path, renames as `old -> new`, up to 100 lines, with the total). The range starts at `--since`, else at `mapped`, else it is the last 20 commits. The tip is the local branch, or `origin/<branch>` when there is no local one; the brief does not fetch. A `mapped` commit that does not exist in the checkout is reported and the brief falls back to the last 20 commits. Without a local checkout the section says it was skipped.
4. `## Planned scope that may now be built`: every concept with status `accepted` or `in-progress`, its stages when it has them (features outside every stage under "Not in a stage"), and for every feature its name, address and own `state`, then the impact lines of the switch engine (`createSwitchEngine(bundle).impact(id)`, the same lines as the concept brief) with a mark for the target entity: `[built]`, `[planned]`, `[concept]` or `[no state]` (its `state`), `[feature only]` (the entity exists only inside the feature). The mark describes the target entity, not the line.
5. `## Design links`, only when the project has `url` fields (found through the kind definitions, `urlFieldsOfBundle`): names the fields as `kind.field`, recommends connecting the Figma MCP server, and says to (1) connect it when it is not connected, so the agent can open a linked frame and compare the mockup with the code it maps, (2) write the frame URL of a mapped screen or route into its field with `entity set`, (3) carry on without it when it is not available and say in the report that the designs were not checked. Code: `src/core/mapping/design-links.ts`.
6. `## Rules`: the procedure below in short, the limits, and a pointer to the skill `requil-map-code`.

Exit code 1 with a message: an unknown repository id (with the known ids), `--repo` or `--since` without a value, `--since` without `--repo` when several repositories are tracked, a `--since` revision that does not exist in the checkout. Code: `src/cli/commands/map-brief.ts`, `src/core/mapping/build-map-brief.ts`, git queries in `src/server/repos/repo-changes.ts`.

## The prompt "mark as built after merge"

After the work of a stage is merged, the person copies a prompt for their coding agent from the stage menu of the concepts panel or the stage row of a tree legend ([concepts.md](concepts.md), "Current state: what is built"). It is deterministic Markdown in English, built by `buildBuiltPrompt({ bundle, concept, stage })` in `@core/mapping` from the same sources as the rest of this document:

1. `# Mark as built after merge: <stage> (<concept>/<stage>)`, the concept and the position of the stage, the project and its directory, the stage summary.
2. `## Planned areas`: every area of a tree in the stage (`stageAreas` over `projectPlanNodes`), with the number of steps and built steps, and every step under it by title and address, the built ones marked `[built]`.
3. `## Switches of the stage`: name and address of each switch, or a note that the stage is planned through areas only.
4. `## Temporary areas` when there are any: stop gaps that start in the stage and those that leave in it.
5. `## What to do`: `map-brief` first, then every step that is not built, looked up in the code; found ones get `state: built` and `evidence` through `entity set` (the exact command, with the repository id when exactly one repository is tracked), the rest stays untouched and goes into the report; switches follow the promotion rules; a divergence stops the marking; `check` at the end and a report of both lists.
6. `## Rules`: built only with evidence in code, never from a branch name, a commit message or a ticket, and the pointers to `requil-map-code` and `requil-edit`.

`entity set` reads `evidence` as a YAML flow value when the kind declares no field of that name: `--set "evidence={ repo: web, file: src/x.tsx }"` writes a list with one entry, `--set "evidence=[{ file: a.ts }, { commit: 1a2b3c }]"` a list of two.

## `requil hook <project dir> --repo <id> [--format skill|agents] [--out <file> | --out-dir <skill dir>] [--force]`

Generates the instructions to place in the application repository so every agent working there keeps the map current. Two kinds of output:

- One text, to stdout or with `--out <file>`. `--format skill` (default): a complete `SKILL.md` with frontmatter `name: requil-sync` and a description saying to use it after work is merged or pushed to the main branch and when asked to sync the map. `--format agents`: a section `## Requil map sync (<id>)` for that repository's `AGENTS.md`. Both are self-sufficient: they spell the commands as `node <tool>/bin/requil.mjs ...` with the paths from the root of the application repository to the map project and to the tool, computed from the repository's local path on the machine that generates them; without one they are the placeholders `<path to the map project>` and `<path to the Requil tool>` with a line asking to replace them. They fit a repository checked out at the same place relative to the map on every machine.
- The skill folder, with `--out-dir <skill dir>` (only with the skill format): `<skill dir>/SKILL.md` and `<skill dir>/scripts/requil-sync.sh` (executable). Place it at `.claude/skills/requil-sync/` of the application repository (or wherever its agents read skills) and commit it. It works on any machine: the script finds the paths at run time, and the `SKILL.md` uses its subcommands instead of paths.

The texts are generic, filled with this project's specifics: the project id and name, the repository id and role, the branch, the commands, the procedure, the "Design links" section of the brief when the project has `url` fields (with the exact `entity set` command), the limits and pointers to `requil-map-code`, `requil-edit` and `INDEX.md`.

### The skill folder

`SKILL.md` starts with "On a new machine run `sync doctor` first", where `sync` = `sh <skill>/scripts/requil-sync.sh`, then the steps for a new machine (doctor, init, `repos.local.yaml` of the map, doctor again), when to sync, the commands, the procedure with `sync brief`, `sync check` and `sync requil entity set .`, the limits and the pointers. It contains no path the person must edit: with no local path known at generation it says so and leaves the paths to the variables or the local file.

`scripts/requil-sync.sh` is POSIX `sh` (macOS, Linux, Git Bash) and needs `node` and `git`. Generation writes the repository id, the project id and the default paths (the relative paths above, empty when unknown) into its first lines; the rest is the same file for every project (`src/core/mapping/requil-sync.sh`). The root of the application repository is `REQUIL_APP_ROOT` when set, otherwise the git top level of the repository that holds the script; the current directory never decides it, so running the script from inside another repository still works on its own repository. It resolves two paths at run time, each in this order:

| Path | Sources |
| --- | --- |
| The map project (must hold `project.yaml`) | `REQUIL_MAP_DIR` in the environment; `REQUIL_MAP_DIR` in `.requil.local`; the default from generation |
| The tool (must hold `bin/requil.mjs`) | `REQUIL_TOOL_DIR` in the environment; `REQUIL_TOOL_DIR` in `.requil.local`; the default from generation |

`.requil.local` is a git-ignored file in the root of the application repository with `KEY=value` lines (an `export ` prefix, CRLF line endings and quotes around the value are accepted; the last line of a key wins; an empty value counts as unset). It is read only while git does not track it (`git ls-files --error-unmatch` fails): a tracked copy could come with a clone, so it is ignored with a one-line warning on stderr that says to untrack it, and `doctor` reports it as a problem. Paths are absolute, `~/...`, or relative: relative to the current directory in the environment, to the repository root in the file and in the defaults. An empty source passes to the next one; the first source that is set decides, and a path that does not hold what it must is an error (exit code 3), not a step to the next source.

The map is data, so the "Recipes" heading of its `INDEX.md` never chooses the tool: when no source gives one, the error names the path `INDEX.md` suggests only as a hint (`INDEX.md points at <path>; if you trust it, set REQUIL_TOOL_DIR=<path>`).

| Subcommand | What it does |
| --- | --- |
| `doctor` | Prints the repository root and where it came from, the local file (absent, present and git-ignored, or a problem when it is tracked or not ignored), the map and the tool with where each came from, the tool version and commit, the node version against the tool's requirement, whether the dependencies are installed, the map project (a problem when its id differs from the one the skill was generated for), the `check --no-write` result line and the line of this repository from `map-brief` (a problem when the map does not know where it is checked out, with the `repos.local.yaml` line to add). Every missing piece is one `problem:` line with its fix. Ends with `OK: ready` (exit code 0) or `FAILED: N problem(s)` (exit code 1). |
| `init` | Writes `.requil.local` with the lines `REQUIL_MAP_DIR=` and `REQUIL_TOOL_DIR=` unless it exists (an existing file is kept), and appends `/.requil.local` to the repository's `.gitignore` unless git already ignores it. Running it again changes nothing. |
| `brief [--since <rev>]` | `map-brief <map> --repo <id>` with the given arguments. |
| `check` | `check <map>` with the given arguments. |
| `requil <command> [arguments]` | Any tool command, run inside the map directory, so `.` is the map. |

Exit codes: the tool's code for `brief`, `check` and `requil`; `2` for an unknown subcommand or a bare `requil`; `3` when the repository root, the map or the tool is not found (one line saying what to set); `4` when `node` is not on the path.

### Writing and errors

Without `--out` and `--out-dir` the text goes to stdout. With `--out` it is written to the file, with `--out-dir` the two files are written into the folder (directories are created). An existing file is not overwritten without `--force` (exit code 1, the existing files are named). Exit code 1 also for a missing or unknown `--repo`, a `--format` outside the list, `--out` together with `--out-dir`, `--out-dir` with `--format agents`, and either flag without a value. Code: `src/cli/commands/hook.ts`, `src/core/mapping/build-sync-hook.ts` (the single text), `src/core/mapping/build-sync-folder.ts` (the folder), `src/core/mapping/sync-parts.ts` (shared parts).

## The procedure

The same rules appear in the brief, in the generated hook (`src/core/mapping/mapping-rules.ts`) and, with details, in the skill `requil-map-code`:

1. Run `map-brief` and read what changed since the last mapped commit.
2. Decide what each change means for the map: a planned element that now exists, a new element nobody planned, a changed element, a removed element.
3. Update entities: `state: built` only together with evidence (`repo`, `file`, and `endpoint` or `commit` where useful); unplanned new elements are added as built with evidence; removed ones are deleted (when it is not certain they are gone, they are listed for the person).
4. Promotion: an element that exists only through a feature (an overlay or a presence condition) becomes a baseline entity or item with `state: built`, evidence and `plannedBy`, and leaves the feature, so it stays on the map when the concept is hidden. The steps per overlay operation and condition are in `requil-map-code/reference/promotion.md`.
5. Divergence: the map follows the code. Small differences: fix the entity and add a short free note. Large differences that change what later stages must do: stop marking, list the affected features and stages, propose concrete edits to the concept's stages, and apply them only after the person agrees.
6. Status roll-up: a feature whose planned elements are all built can be reported as built; a stage or concept is done only when all its features are; a concept gets `status: done` only when the person confirms. Never infer done from a branch name or a commit message alone.
7. Finish: set `repos[].mapped` to the mapped commit, run `check` (0 errors), report the map changes as a short list of addresses.

## Out of scope

- No CI: mapping runs on the person's machine, driven by the agent, on request or after a merge.
- No importers yet: the importer interface exists (`requil-plugin`), nothing runs it; the agent maps by hand.
- No ticket tracking: no time tracking, assignees or ticket states. Tickets can be created from stages elsewhere and referenced by id in a note.
- The tool does not write `mapped` itself and does not fetch or pull repositories.

## Tests

`node tests/mapping/run.mjs`: a throwaway project and a throwaway application git repository in the OS temp directory; duplicate repository ids, the `repos.local.yaml` override, `evidence-repo-unknown`, `evidence-file-missing` appearing and disappearing, `plannedBy` lint, `map-brief` ranges and planned scope with marks, `hook` in both formats, placeholders and the overwrite refusal, unknown repository ids, and the design links advice in the brief and both hook formats for a project with a `url` field (absent without one). The skill folder (`checks-sync-folder.ts`): the two files of `--out-dir`, the refusals, a folder with no local path known, and the script run for real through a POSIX `sh` (on Windows the one of Git for Windows; `REQUIL_TEST_SHELL` picks another) in fake application repositories: every source in order (defaults, the local file with CRLF, quotes and a space in the path, the environment), the map's `INDEX.md` only as a hint and never run, a tracked `.requil.local` ignored with a warning, the script run from another repository's working directory and with `REQUIL_APP_ROOT`, wrong explicit paths, `doctor` exit codes, a checkout the map does not know, `init` twice, `brief`, `--since`, `check` and `requil`.
