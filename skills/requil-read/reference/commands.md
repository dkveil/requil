# Query commands and index files

`requil` = `sh <skill>/scripts/requil.sh` (the launcher of this skill, see `SKILL.md`), which runs `node <tool>/bin/requil.mjs`. All commands: `requil <command> <project dir> ...`. An address is `kind/id`, `kind/id#list.key`, `@feature/<id>` (the switch entity), `@concept/<id>` or `@stage/<concept>/<stage>`; `list` and `find --kind` also take `@feature`, `@concept` and `@stage`. Queries do not read `index/`; they compute everything from the content. A flag outside the command's list ends with exit code 1 and a hint naming the closest one.

## Shared query flags

| Flag | Default | Meaning |
| --- | --- | --- |
| `--limit N` | 40 (`card`: 12 addresses per group) | how many items; `0` = count only (`total: N`) |
| `--offset N` | 0 | from which item |
| `--budget CHARS` | 6000 | hard limit on output characters (JSON too) |
| `--json` | off | compact JSON on one line: `{ total, offset, items, next }`, `{ text }` or a card |

## Commands

| Command | Result (line) |
| --- | --- |
| `find . <text> [--kind k]` | `address<TAB>summary<TAB>place of the hit` (id, alias, summary or field; a list item by its key, for example `columns.id.note`); unknown kind: exit code 1 |
| `list . <kind[,kind...]>` | `address<TAB>summary` of every entity of the kinds in collection order (kinds in the order given); unknown kind: exit code 1 and the list of kinds |
| `list . <kinds> --where field=value [--where ...]` | only entities whose field holds the value. Repeat `--where` for and; comma-separated values are or (`status=open,decided`); `field!=value` keeps entities without any of the values; `field=` keeps entities where the field is empty; a value is a bare id or an address (`stage=recovery-stage` and `stage=stage/recovery-stage`, `features=sign-in` and `features=@feature/sign-in`); a list field matches when one item does. an unknown field of the kind: exit code 1 |
| `list . <kinds> --fields a,b` | adds the values of those fields (a list joined with a comma, empty as `-`) as columns between the address and the summary; combines with `--where` |
| `changes . [--since <rev or YYYY-MM-DD>] [--kind k[,k]]` | header `since <date or revision> (git history and uncommitted files)` (`file times, no git repository` outside git), then `address<TAB>status<TAB>date<TAB>commit<TAB>summary`; status `untracked`, `modified`, `added`, `deleted` or `renamed`; uncommitted entities come first with commit `uncommitted`; 14 days by default; `--kind` limits the kinds; `--since` takes a date or a revision that exists in the repository (an unknown word is not reported: only the uncommitted entities are listed) |
| `card . <address>` | `address:`, `summary:`, `condition:`, `file:` (or `embeddings`/`overlays` with the file and condition of each), `points to:`, `referenced by:` (groups `relation kind (count): addresses`; a cut group hints `rest: requil refs ...`), hierarchy, impact for a switch |
| `card . <kind/id#list.key>` | the item's card: only the edges to this item and from its fields |
| `refs . <address> --in` | header `to: <address>`, then `from<TAB>path<TAB>relation[<TAB>#item][<TAB>[condition]]` |
| `refs . <address> --out` | `path<TAB>relation<TAB>to[<TAB>[condition]]` |
| `refs . <address>` | both directions: `from<TAB>path<TAB>relation<TAB>to[<TAB>[condition]]` |
| `refs ... --rel R --kind K` | only relation R (`ref`, `child`, `key`, `item`, `embed`, `when`, `unless`, `link`, `mention`) and the other end of kind K |
| `refs . <kind/id#list.key>` | only the edges to the item (`--in`) and from its fields (`--out`); an item that does not exist: exit code 1 with a hint |
| `path . <address>` | `depth<TAB>address<TAB>summary` from the root to the entity |
| `subtree . <address> [--depth N]` | an indented list of descendants (3 levels by default); `[+N]` = the number of children hidden deeper |
| `impact . <switch id>` | the name, `cost:`, then the non-empty groups `## Group (N)` and lines `text<TAB>target address` |
| `impact . @concept/<id>` or `@stage/<c>/<s>` | a head line `<address>: <name> (N features)`, then the impact of each feature |
| `refs . @feature/<id> --in` | everything that points at a feature: its concept and stages (`features ref`), decisions and notes (`ref`, `link`) |
| `concept .` | concepts (`concepts/<id>.yaml`, named sets of switches): `id<TAB>status<TAB>switch count<TAB>stage count<TAB>name`; the shared query flags do not apply |
| `concept . <concept id> [--features a,b,c \| --selected] [--stage <stage id>]` | brief of the concept (Markdown, printed whole, no `--budget`): scope, then per switch its cost, requirements, open questions, impact and its whole file, then the list of files to read; a concept with stages also gets the plan (all stages in order); `--features` narrows it to the given switches, `--selected` to the ones the user has switched on in the app (`ui/state.json`), `--stage` to one stage (address `<concept id>/<stage id>` in the heading, combines with the other two); unknown concept, unknown stage or an id outside it: exit code 1 |
| `concept . <concept id> --stages` | the stages of the concept in order of work: `address<TAB>switch count<TAB>name` |
| `show . <address>` | the whole entity file; an entity with several embeddings or overlays: the content of each with the header `embedded in ...` |
| `show . <address> --brief` | simple fields, lists as `list (N)`, sections with sizes |
| `show . <address> --sections "Question,Context"` | only the chosen sections (by heading) |
| `show . <kind/id#list.key>` | just the list item (also `#list.N` by number) |
| `index . --verify` | `Index is up to date (...)`, exit code 0, or `ERROR the index is stale ...`, exit code 1 |
| `check . [--no-write]` | validation and findings; without the flag it refreshes `INDEX.md`, `FORMAT.md` and `index/`; exit code 1 when there are errors |
| `check . --json [--no-write]` | the same as one line of JSON: `{ project, entities: { kind: count }, errors, warnings, findings: [{ level, code, message, kind, id, file }], index }`; for scripts and for reading the findings without parsing text |
| `new <dir> --id <id> --name <name> [--template t \| --copy <project>] [--registry file]` | creates a project (skill `requil-new-project`) |
| `entity new . <kind> [--id <id>] [--under <kind/id>] [--after <kind/id>] [--set key=value ...]` | creates `entities/<kind>/<id>.md` the way the format writer does (front matter in field order, sections or body) and appends the id to `_order.yaml`; without `--id` the id is a slug of the title field (`name`, `title` or the first string field), made unique with `-2`, `-3`; a list field takes comma-separated values, `number` and `boolean` fields are converted; validated like `check` (required fields, enums, references): errors print the findings and exit with code 1 and nothing is written, an existing id is exit code 1; success prints `Created <kind>/<id>: <files>` and refreshes the index; `--under` adds it to the children of that entity and `--after` right after that sibling or root, in the same write |
| `entity set . <kind/id> [--set key=value ...] [--unset key ...]` | changes fields of an entity in place through the format writer: only the named keys and sections (a section field or the body field by its name) change, comments, key order and the rest stay; values parse like `entity new`; validated like `check` for that entity: errors print the findings, exit with code 1 and nothing is written; success prints `Changed <kind>/<id>: set a, unset b` and refreshes the index |
| `entity rm . <kind/id> [--force]` | deletes the file and its `_order.yaml` line and refreshes the index; while other entities still point at it (any relation except `mention`) it refuses with exit code 1 and lists them, unless `--force`; an unknown entity is exit code 1 |
| `pack list` | the packs of `templates/packs/`: `id<TAB>version<TAB>name<TAB>contents` |
| `pack show <pack id>` | the manifest, the first lines of its `README.md` and its files; unknown pack: exit code 1 |
| `pack add . <pack id> [--samples] [--skip-existing] [--dry-run]` | adds a pack to the project and prints the plan (`adds`, `skips`, `conflicts`, `missing kinds`, files) and the `check` findings; `--dry-run` writes nothing; a missing required kind or a conflict (kind, card, view, plugin or the pack itself already there) refuses with exit code 1 and writes nothing, unless `--skip-existing` skips the conflicts (`docs/specs/packs.md`) |
| `map-brief . [--repo <id>] [--since <rev>]` | read-only Markdown brief for updating the map after changes landed on the main branch: tracked repositories (`repos` in `project.yaml`), commits and changed files since `mapped` (or `--since`, or the last 20), planned scope of `accepted`/`in-progress` concepts with built marks, the mapping rules (skill `requil-map-code`); unknown repository or revision: exit code 1 |
| `skills list` | `name<TAB>first sentence of the description` of every skill folder of the repository's `skills/`; no project directory |
| `skills install [--project <dir> \| --user] [--agent claude\|codex\|all] [--link] [--force] [--dry-run] [names...]` | copies (or with `--link` links) skills into `<dir>/.claude/skills` (`claude`, the default) or `<dir>/.agents/skills` (`codex`); `--user` writes under the home directory (`REQUIL_HOME` overrides it); a skill whose installed copy was edited is refused with exit code 1 unless `--force`; `--dry-run` prints the plan and writes nothing |
| `skills status [--project <dir> \| --user] [--agent claude\|codex\|all] [names...]` | per skill and target: `up to date`, `behind` (an older install that was not edited), `differs` or `missing` |
| `hook . --repo <id> [--format skill\|agents] [--out <file> \| --out-dir <skill dir>] [--force]` | instructions for the application repository that keep the map current: a `requil-sync` `SKILL.md` (default) or an `AGENTS.md` section with the paths of this machine; `--out` writes the file; `--out-dir` writes the `requil-sync` skill folder (`SKILL.md` and `scripts/requil-sync.sh`, which finds the map and the tool on any machine); both refuse to overwrite without `--force` (exit code 1) |

## Index files (generated, do not edit)

| File | Columns |
| --- | --- |
| `index/entities.tsv` | `address`, `summary`, `state`, `condition` |
| `index/edges.tsv` | `from`, `path`, `relation`, `to`, `condition` (empty = unconditional edge) |
| `index/tree.tsv` | `address`, `depth` (root 0), `ancestors` (` > `) |
| `index/docs.tsv` | `address`, `status` (the kind's `status` enum, else its first enum, else `state`, `-` when empty), `targets` (what the document points at through `ref`, `link` and `child`: up to 8 addresses, then `+N`); one line per document (an entity of a kind with a body field or a `ref` field to `@feature`, `@concept` or `@stage`); no file without documents |
| `index/impact.tsv` | `switch`, `area` (a group of impact lines, for example database or paths; it is not a switch group from `switches.yaml`), `target`, `text` |
| `index/format/<kind>.md` | the fields of the kind, one per line, and a trimmed example |

Condition: `+kind/id` (only with the switch), `-kind/id` (disappears with it), `^` (a condition of an ancestor in the hierarchy); a space = and, `|` = or (for example `+feature/a|+feature/b +feature/c^`).

## Relations in `edges.tsv`

| Relation | Where from |
| --- | --- |
| `ref` | a field of type `ref` to a whole entity (also in lists and objects, also with `by`); also `@concept/<id>` and `@stage/...` -> their features (path `features`) |
| `item` | a reference to a list item: the target is always `kind/id#list.key` (`ref` with `item` or with `separator`) |
| `child` | a `children` field (parent -> child); also `@concept/<id>` -> its stages |
| `key` | a map key with `keys` (for example a switch adds fields to a table) |
| `embed` | an entity embedded in an `embed` field (for example a table added by a switch) |
| `when`, `unless` | a presence condition pointing to a switch (field names from `conditions` in `project.yaml`) |
| `link` | a wikilink `[[kind/id]]`, `[[kind/id#list.key]]`, `[[@feature/id]]`, `[[@concept/id]]` or `[[@stage/concept/stage]]` in prose; from free notes the path is `(notes)` |
| `mention` | an unlinked id in text (prose, without lists of dictionary values), only when `project.yaml` has `index.mentions` |

The `path` column is the field path in the source entity with the natural key of the list item (for example `fields.workspace_id.fk`). A list without a key adds no segment. References to entities that do not exist do not go into `edges.tsv` (`check` reports them).

## Grep without large reads (bash)

- `grep -E $'\ttable/account(#[^\t]*)?\t' index/edges.tsv`: who points to it (also to list items).
- `awk -F'\t' '$5!=""' index/edges.tsv`: edges that exist only with a switch.
- `grep $'^feature/self-signup\t' index/impact.tsv`: the impact of a switch.
- `grep -c '^step/' index/entities.tsv`: how many entities of a kind.
- `grep -E $'\t@concept/lending\t' index/edges.tsv`: documents that point at a concept (also `@stage/...`).
- `grep -w 'feature/password-reset' index/docs.tsv`: the documents that point at a feature, with their status and targets.
- `grep $'\topen\t' index/docs.tsv`: the open documents.
- `grep -E $'[+-]feature/self-signup\\^?([ |]|$)' index/entities.tsv`: entities that depend on a switch.
- In PowerShell: `Select-String -Path index/edges.tsv -Pattern "\ttable/account(#[^\t]*)?\t"`.
