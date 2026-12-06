---
name: requil-read
description: Reads a Requil project cheaply and answers questions from the generated index (INDEX.md, index/*.tsv) and the CLI instead of opening files one by one. Covers entities, references, hierarchy, switches and the documentation of a product (decisions, milestones, notes, their status and the features, concepts and stages they point at). Use for "what decisions touch feature X", "what is planned in stage Y", "what links to this note", "what changed in the docs", "who references this table", "what does this switch change", "where in the tree is this step", "find it in the Requil project", "read the Requil project".
---

# requil-read: reading a project cheaply

## Basics

- A project is a directory with `project.yaml` and `INDEX.md`. The tool is the `requil` directory with `bin/requil.mjs`.
- `requil` in this text = `sh <skill>/scripts/requil.sh`, where `<skill>` is the folder of this `SKILL.md`. The launcher finds the tool and runs `node <tool>/bin/requil.mjs` with the same arguments. Run it from the project directory and pass `.` (it works from any directory, without a build or a server). The recipes in `INDEX.md` spell the commands as `node <path>/bin/requil.mjs`; run them through the launcher instead, because a project folder does not choose which tool runs.
- Exit code 3 means the launcher found no tool. Run `sh <skill>/scripts/requil.sh doctor .` from the project (first thing on a new machine): it prints the tool directory (`<tool>` below), how it was found, the node version, the project and what to fix.
- Entity address: `kind/id` (the file `entities/<kind>/<id>.md`). List item: `kind/id#list.key` (for example `table/users#fields.email`). Link targets that are not entities: `@feature/<id>` (a switch), `@concept/<id>`, `@stage/<concept>/<stage>`. Entity of a project from `uses`: `alias:kind/id`. A bare `id` works when it is unambiguous.
- Every result line starts with an address you can paste into the next command. One hit = one line.

## Order (stop when you have the answer)

1. `INDEX.md` in full (1k to 4k characters): kinds with entity counts, hierarchies, switches, views, the `## Documents` section with the count of decisions, milestones and notes per status, recipes with the three commands to start with.
2. One `requil` command (tables below), or one grep in `index/*.tsv`. Never read a TSV file whole.
3. `requil show . <address> --brief` (simple fields and the list of sections with sizes), then `--sections "Heading"` for the chosen section.
4. The whole entity file only when you need the full content or are about to edit it.

## Questions about the documentation

Documents are entities of the kinds a project uses for documentation (with the `docs` pack: `decision`, `milestone`, `note`). They point at the product with `ref` fields and wikilinks, so the answers come from `refs` (who points where) and `list --where` (filter by field). Take the address from the previous line; examples run on `examples/demo`.

| Question | Command | Result |
| --- | --- | --- |
| What decisions touch feature X | `requil refs . feature/password-reset --in --kind decision` | `decision/reset-by-sms`, `decision/reset-by-email` with the field that holds the link |
| Same, with the status of each | `grep -w 'feature/password-reset' index/docs.tsv` | `address<TAB>status<TAB>targets` of every document that points at the feature |
| What is open, decided, dropped | `requil list . decision --where status=open` | one line per decision |
| What is planned in stage Y | `requil list . milestone --where status=planned`, then `requil subtree . stage/recovery-stage --depth 1` | planned milestones, then the features of the stage |
| Which milestones deliver stage Y | `requil refs . stage/recovery-stage --in --kind milestone` | `milestone/recovery-release` |
| What links to this note | `requil refs . note/kickoff --in` | every entity that links or refers to it, with the field |
| What this document points at | `requil refs . decision/reset-by-email --out` | its references and links, with the field |
| What a decision replaced or was replaced by | `requil list . decision --where supersedes=reset-by-sms`, `requil refs . decision/reset-by-email --out --rel ref` | the newer decision, the `supersedes` edge |
| What changed in the docs | `requil changes . --kind decision,milestone,note` | `address<TAB>status<TAB>date<TAB>commit<TAB>summary`, uncommitted first |
| What changed since a day or a commit | `requil changes . --since 2026-12-03`, `requil changes . --since <git revision>` | the same columns |
| Notes by tag | `requil list . note --where tags=meeting` | `note/kickoff` |

Notes:

- A feature is an entity of the project's feature kind (`feature/password-reset` in the demo) or a switch (`@feature/<id>` in a project with `switches.yaml`). A `ref` field of type `@feature` and a wikilink `[[@feature/<id>]]` both land on that node, so `requil refs . @feature/<id> --in --kind decision` finds documents in a switch project. `INDEX.md` says which one the project uses ("Link targets beside entities"). In the TSV files and in output a switch has the address of its kind (`INDEX.md`: `@feature/<id>` = `option/<id>`), so grep for `option/<id>`, not `@feature/<id>`.
- Concepts and stages of a switch project: `requil concept .` lists concepts, `requil concept . <id> --stages` the stages in order of work, `requil refs . @stage/<concept>/<stage> --in` everything that targets a stage, `requil list . milestone --where stage=<concept>/<stage>` its milestones.
- `--where` is repeatable (and); comma-separated values are or (`status=open,decided`); `field!=value` excludes; `field=` means empty; a value is a bare id or an address (`decisions=reset-by-email` and `decisions=decision/reset-by-email` both match); list fields match when one item matches. `--fields a,b` adds the values of those fields as columns before the summary: `requil list . milestone --where status=active --fields due,stage`.
- Document kinds in `index/docs.tsv`: any kind with a body field or a `ref` field to `@feature`, `@concept` or `@stage`. `grep $'\topen\t' index/docs.tsv` lists the open ones. `grep -w` matches a whole address, but ids that only share a prefix (`feature/sign-in` and `feature/sign-in-sso`) still collide: confirm with `requil refs`.

## Question -> tool (entities and structure)

| Question | Command | Grep (bash, no Node) |
| --- | --- | --- |
| What is this entity | `requil card . table/users` | `grep $'^table/users\t' index/entities.tsv` |
| Search by word | `requil find . word [--kind table]` | `grep -i 'word' index/entities.tsv` |
| All entities of a kind | `requil list . table` (address and summary, in pages), several kinds: `requil list . decision,note` | `grep '^table/' index/entities.tsv` |
| Entities of a kind by a field | `requil list . feature --where stage=recovery-stage --fields stage` | none |
| Who points to an entity | `requil card . table/users` (entities grouped), `requil refs . table/users --in` (every edge with its field and condition) | `grep -E $'\ttable/users(#[^\t]*)?\t' index/edges.tsv` |
| Who points to a list item | `requil refs . table/users#fields.email --in`, `requil card . table/users#fields.email` | `grep $'\ttable/users#fields\\.email\t' index/edges.tsv` |
| What an entity points to | `requil refs . decision/reset-by-email --out` | `grep $'^decision/reset-by-email\t' index/edges.tsv` |
| Only one relation or kind | `requil refs . feature/password-reset --in --rel ref --kind endpoint` | `awk -F'\t' '$3=="ref" && $4=="feature/password-reset"' index/edges.tsv` |
| Path from the root | `requil path . endpoint/post-sessions` | `grep $'^endpoint/post-sessions\t' index/tree.tsv` |
| Subtree | `requil subtree . feature/sign-in --depth 1` | none |
| What a switch changes | `requil impact . <switch id>` | `grep $'^feature/<switch id>\t' index/impact.tsv` |
| List item | `requil show . table/users#fields.email` | none |
| Concepts and what the user ticked | `requil concept .` (list), `requil concept . <id> --selected` (brief of the concept's switches that are on) | `ls concepts/` |
| Findings of the project | `requil check . --no-write --json` (counts and findings on one line) | none |

Entities that depend on a switch: `requil card . feature/<id>` (the `when`/`unless` groups among the entities pointing to it) or the grep (it also catches inherited conditions `^` and alternatives):

```
grep -E $'[+-]feature/<id>\\^?([ |]|$)' index/entities.tsv
```

Grep: `$'...'` is the bash quoting that turns `\t` into a tab, so plain `grep` and `grep -E` work (without `-P`). Escape dots in ids (`\\.` inside `$'...'`). In PowerShell: `Select-String -Path index/edges.tsv -Pattern "\ttable/users(#[^\t]*)?\t"` (there the pattern itself understands `\t`). `index/tree.tsv` exists only in projects with a hierarchy (a `children` field or a `ref` with `parent: true`), `index/impact.tsv` only with `switches.yaml`, `index/docs.tsv` only when the project has document kinds.

`card` is usually enough for "what is it and what does it connect to": summary, state, condition, embeddings, hierarchy and references in both directions grouped by relation and kind. A cut group ends with the hint `rest: requil refs . <address> --in --rel <relation> --kind <kind>`. `refs` gives the full list with the source field and the condition.

## Budgets (measured on `examples/demo`)

| Question | Cost |
| --- | --- |
| Project map (`INDEX.md`) | 3.0k characters |
| `card feature/password-reset` | 0.7k characters |
| `refs feature/password-reset --in --kind decision` | 0.1k characters |
| `list decision` | 0.6k characters |
| `changes . --kind decision` | 0.8k characters |
| `path endpoint/post-sessions` | 0.3k characters |

Every query takes about 0.2 s. The same questions answered by opening files cost the whole files of every entity involved.

If an answer takes more than about 6k characters, narrow it (`--kind`, `--rel`, `--where`, `--depth`, `--limit`, an item address `#list.key`) instead of reading on.

## Command output

- The defaults are `--limit 40` items and `--budget 6000` characters. A cut result ends with the line `shown N of M; next: --offset N` or `cut to B chars ...`. `--limit 0` gives only the count (`total: N`).
- `--json` gives compact JSON on one line (`{ total, offset, items, next }`, `{ text }`, a card), also with `--limit` and `--budget`.
- An unknown address, kind or item: exit code 1 and up to 3 suggestions or the list of kinds. `find` without a hit: exit code 1 and `Nothing matches`. An unknown flag: exit code 1 with a hint naming the closest one.

## What not to read

- `index/edges.tsv`, `entities.tsv`, `impact.tsv`, `tree.tsv` in full.
- The directory `entities/<kind>/` file by file. To review a kind: `requil list . <kind>`.
- `FORMAT.md` and `index/format/*.md` when you only read (they are for editing). `kinds/*.yaml` when `index/format/<kind>.md` is enough.
- `ui/` (interface state), `plugins/` (code), `exports/` (assembling JSON).

## Index freshness

- The `requil` commands compute the index live from the content, so they are always current. `INDEX.md` and `index/*.tsv` can be stale.
- `requil index . --verify`: exit code 0 = current, exit code 1 = stale. When you are allowed to write, `requil check .` refreshes the index. Without Node treat a grep as a hint and confirm in the entity file.

## Switches and conditions in answers

- The `condition` column (`entities.tsv`, `edges.tsv`, a line in `card`, `[...]` in `refs`): `+feature/x` exists only with the switch on, `-feature/x` disappears with it, a trailing `^` marks a condition of an ancestor in the hierarchy. A space = and, `|` = or. Example: `+feature/dash-deadlines +feature/start-screen^` (own condition and an ancestor's condition).
- An edge with an empty condition always exists; an edge with a condition comes from a switch overlay, from an entity with a condition, or from an item with `when`/`unless`.
- Entities embedded by a switch (relation `embed`) have an address of their own kind but live in the switch file: `card` shows `file:` or a list of `embeddings`/`overlays` with the condition and file of each, `show` prints the content of every embedding.
- An address `alias:kind/id` (a project from `uses`) in `card`/`refs` ends with exit code 1: run the command on the directory of that project (the path is in `INDEX.md`).
- When you answer, give addresses (`kind/id`) so that they can be checked with one command.

## The app (for people)

In the tool directory (`doctor` prints it) run `npm run dev`, then open `http://127.0.0.1:4310/?project=<project id>` (the project must be in a registry: `examples/registry.yaml` or `projects/registry.local.yaml` of the Requil repository, or the file in `REQUIL_REGISTRY`). The view is picked in the bar at the top; `INDEX.md` lists the project's views (the `UI views` line); an entity opens as a page with `?page=<kind>/<id>`.

More: `reference/commands.md` (every command and flag, TSV formats and relations). Writing documents: skill `requil-docs`. Specification: `docs/specs/agent-index.md` in the repository.
