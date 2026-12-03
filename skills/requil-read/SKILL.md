---
name: requil-read
description: Reads a Requil project cheaply (a directory with project.yaml, INDEX.md, entities/, index/*.tsv) through progressive disclosure. The order is INDEX.md, then a grep in index/*.tsv, then the commands find/card/refs/path/subtree/impact/show --brief, and the entity file only at the end. Use for every question about entities, references, hierarchy or the impact of a switch, for example "who references this table", "who references this entity", "what does this switch change", "where in the tree is this step", "find it in the Requil project", "read the Requil project".
---

# requil-read: reading a project cheaply

## Basics

- A project is a directory with `project.yaml` and `INDEX.md`. The tool is the `requil` directory with `bin/requil.mjs`. `INDEX.md` gives the tool path relative to the project in its "Recipes" heading (`requil` = `node <path>/bin/requil.mjs`); when it does not know the path it writes `<tool>`: then ask the user (in the Requil repository the tool is the `requil/` directory next to `skills/`).
- `requil` in this text = `node <tool>/bin/requil.mjs`. Run it from the project directory and pass `.` (it works from any directory, without a build or a server).
- Entity address: `kind/id` (the file `entities/<kind>/<id>.md`). List item: `kind/id#list.key` (for example `table/account#fields.email`). Entity of a project from `uses`: `alias:kind/id`. A bare `id` works when it is unambiguous.

## Order (stop when you have the answer)

1. `INDEX.md` in full (about 3.7k characters): kinds with entity counts, hierarchies, switches, views, projects from `uses`, recipes, sizes of the index files.
2. One `requil` command or one grep in `index/*.tsv` (table below). Never read a TSV file whole.
3. `requil show . <address> --brief` (simple fields and the list of sections with sizes), then `--sections "Heading"` for the chosen section.
4. The whole entity file only when you need the full content or are about to edit it.

## Question -> tool

| Question | Command | Grep (bash, no Node) |
| --- | --- | --- |
| What is this entity | `requil card . table/account` | `grep $'^table/account\t' index/entities.tsv` |
| Search by word | `requil find . word [--kind table]` | `grep -i 'word' index/entities.tsv` |
| All entities of a kind | `requil list . table` (address and summary, in pages) | `grep '^table/' index/entities.tsv` |
| Who points to an entity | `requil card . table/account` (entities grouped), `requil refs . table/account --in` (every edge with its field and condition) | `grep -E $'\ttable/account(#[^\t]*)?\t' index/edges.tsv` |
| Who points to a list item | `requil refs . table/account#fields.email --in`, `requil card . table/account#fields.email` | `grep $'\ttable/account#fields\\.email\t' index/edges.tsv` |
| What an entity points to | `requil refs . decision/retention --out` | `grep $'^decision/retention\t' index/edges.tsv` |
| Only one relation or kind | `requil refs . table/account --in --rel ref --kind step` | `awk -F'\t' '$3=="ref" && $4=="table/account"' index/edges.tsv` |
| Path from the root | `requil path . step/bulk-summary` | `grep $'^step/bulk-summary\t' index/tree.tsv` |
| Subtree | `requil subtree . step/clients-list --depth 1` | none |
| What a switch changes | `requil impact . self-signup` | `grep $'^feature/self-signup\t' index/impact.tsv` |
| List item | `requil show . table/account#fields.email` | none |
| Concepts and what the user ticked | `requil concept .` (list), `requil concept . <id> --selected` (brief of the concept's switches that are on) | `ls concepts/` |

Entities that depend on a switch: `requil card . feature/self-signup` (the `when`/`unless` groups among the entities pointing to it) or the grep below (it also catches inherited conditions `^` and alternatives):

```
grep -E $'[+-]feature/self-signup\\^?([ |]|$)' index/entities.tsv
```

Grep: `$'...'` is the bash quoting that turns `\t` into a tab, so plain `grep` and `grep -E` work (without `-P`). Escape dots in ids (`\\.` inside `$'...'`). In PowerShell: `Select-String -Path index/edges.tsv -Pattern "\ttable/account(#[^\t]*)?\t"` (there the pattern itself understands `\t`). `index/tree.tsv` exists only in projects with a hierarchy (a `children` field or a `ref` with `parent: true`), `index/impact.tsv` only with `switches.yaml`.

`card` is usually enough for "what is it and what does it connect to": summary, state, condition, embeddings, hierarchy and references in both directions grouped by relation and kind. A cut group ends with the hint `rest: requil refs . <address> --in --rel <relation> --kind <kind>`. `refs` gives the full list with the source field and the condition.

## Budgets (measured on `reference-project`)

| Question | Cost | Instead of |
| --- | --- | --- |
| Project map (`INDEX.md`) | 3.7k characters | about 62k (the old INDEX.md and FORMAT.md) |
| `card table/account` (who points to it, by entity) | 1.3k characters | 46 files, about 73k characters |
| `refs table/account --in` (every edge) | 2.2k characters per page of 40 edges | as above |
| `impact self-signup` | 0.6k characters | about 18 files |
| `path step/bulk-summary` | 0.7k characters | 90 files |

If the answer takes more than about 6k characters, narrow it (`--kind`, `--rel`, `--depth`, `--limit`, an item address `#list.key`) instead of reading on.

## Command output

- The defaults are `--limit 40` items and `--budget 6000` characters. A cut result ends with the line `shown N of M; next: --offset N` or `cut to B chars ...`. `--limit 0` gives only the count (`total: N`).
- `--json` gives compact JSON on one line (`{ total, offset, items, next }`, `{ text }`, a card), also with `--limit` and `--budget`.
- An unknown address or item: exit code 1 and up to 3 suggestions (`Did you mean: table/account, ...?`). An unknown flag: exit code 1 with a hint naming the closest one.

## What not to read

- `index/edges.tsv` (about 67k characters), `entities.tsv`, `impact.tsv`, `tree.tsv` in full.
- The directory `entities/<kind>/` file by file. To review a kind: `requil list . <kind>`.
- `FORMAT.md` and `index/format/*.md` when you only read (they are for editing). `kinds/*.yaml` when `index/format/<kind>.md` is enough.
- `ui/` (interface state), `plugins/` (code), `exports/` (assembling JSON).

## Index freshness

- The `requil` commands compute the index live from the content, so they are always current. `INDEX.md` and `index/*.tsv` can be stale.
- `requil index . --verify`: exit code 0 = current, exit code 1 = stale. When you are allowed to write, `requil check .` refreshes the index. Without Node treat a grep as a hint and confirm in the entity file.

## Switches and conditions in answers

- The `condition` column (`entities.tsv`, `edges.tsv`, a line in `card`, `[...]` in `refs`): `+feature/x` exists only with the switch on, `-feature/x` disappears with it, a trailing `^` marks a condition of an ancestor in the hierarchy. A space = and, `|` = or. Example: `+feature/dash-deadlines +feature/start-screen^` (own condition and an ancestor's condition), `+feature/auth-local|+feature/auth-server` (an entity brought in by either of two switches).
- An edge with an empty condition always exists; an edge with a condition comes from a switch overlay, from an entity with a condition, or from an item with `when`/`unless`.
- Entities embedded by a switch (relation `embed`) have an address of their own kind but live in the switch file: `card` shows `file:` or a list of `embeddings`/`overlays` with the condition and file of each, `show` prints the content of every embedding.
- An address `alias:kind/id` (a project from `uses`) in `card`/`refs` ends with exit code 1: run the command on the directory of that project (the path is in `INDEX.md`). Who points to that entity from here: `grep $'\tpanel:table/workspace\t' index/edges.tsv`.
- When you answer, give addresses (`kind/id`) so that they can be checked with one command.

## The app (for people)

In the tool directory run `npm run dev`, then open `http://127.0.0.1:4310/?project=<project id>` (the project must be in a registry: `examples/registry.yaml` or `projects/registry.local.yaml` of the Requil repository, or the file in `REQUIL_REGISTRY`). The view is picked in the bar at the top; `INDEX.md` lists the project's views (the `UI views` line).

More: `reference/commands.md` (full description of the commands, TSV formats and relations). Specification: `docs/specs/agent-index.md` in the repository.
