# Agent index

A supplement to section 9 of the spec. Basis: the research and measurements in [../research/agent-indexing.md](../research/agent-indexing.md).

## 1. Problem

A measurement on `reference-project` (tokens counted as characters / 3.5):

- The 234 entity files are about 51.7k tokens.
- The previous `INDEX.md` and `FORMAT.md` are 17.8k tokens together, a third of the content, and an agent read them in full.
- The question "which entities refer to the table `account`" required reading 46 files (20.8k tokens), because back references were not recorded anywhere.

## 2. Principles

1. Layers and progressive disclosure: a small map, then listings for grep, then the entity file. An agent never has to read a listing in full.
2. One fact per line, columns separated by a tab. TSV is the cheapest format for this data (the edge list: 12.5k tokens as TSV, 14.8k as a Markdown table, 19.0k as YAML, 20.4k as JSONL).
3. An address instead of a path. The file path follows from the address, so the index does not repeat it.
4. The index is derived from the content: generated, deterministic (no dates), with a source fingerprint. We do not write back references into entity files.
5. No query language: the CLI commands have a fixed meaning and a few flags. The same commands will become MCP tools.
6. No vector index and no database: text files, grep and the CLI.

## 3. Entity address

- `kind/id`: an entity. File: `entities/<kind>/<id>.md`. Always with the kind, because the same `id` can exist in several kinds.
- `kind/id#list.key`: a list item in an entity, by natural key (for example `table/account#fields.email`), not by number.
- `alias:kind/id`: an entity of a project named in `uses`.
- `@feature/<id>`: a feature (switch) by its id, whatever the switch kind is called; it resolves to the switch entity `<switch kind>/<id>` (or the choice entity), so the index has one node per switch and every query, link and `ref` lands there.
- `@concept/<id>` and `@stage/<concept>/<stage>`: a concept from `concepts/<id>.yaml` and one of its stages. They are nodes of the index (file `concepts/<id>.yaml`, summary from the name, the feature count and the concept summary), not entities: they have no kind file, no summary findings and no mentions. The `@` prefix cannot collide with a kind id.

## 4. Generated files

All of them are produced by `requil index <directory>` (`check` does it too, and so does the app server after a content change).

| File | Content | How to use |
| --- | --- | --- |
| `INDEX.md` | The project map, under 200 lines (up to 1.2k tokens): description, kinds with entity counts and one sentence, hierarchies (`children` fields and `ref` with `parent: true`), switch groups, one line with the link targets beside entities (`@feature/<id>`, `@concept/<id>` with the count, `@stage/<concept>/<stage>` with the count; only when the project has switches or concepts), views (a line only when there are any), projects from `uses` (alias -> path), sizes of the index files in tokens, the relations present in `edges.tsv` ("none" when the project has no edges), the address scheme, the legend of conditions (only in projects with switches), a `## Documents` section when the project has document kinds (one line per kind with the count per status, a `list --where` filter and a `refs --in --kind` recipe), recipes "question -> command or grep" (the first line names the three commands to start with: `find`, `card` and `list --where`, plus `changes` for recent edits) with the shortcut `requil` = `node <tool path relative to the project>/bin/requil.mjs` (`<tool>` when the path cannot be computed, for example another drive), the line `Source: sha256:<12 characters>` | read in full, always first |
| `FORMAT.md` | The common format rules (about 1.5k tokens): entity file, sections, common fields, addresses, wikilinks, order, what not to edit | read before the first edit |
| `index/format/<kind>.md` | The format of one kind: fields one per line, references, list values, sections, one short example | read before editing an entity of that kind |
| `index/entities.tsv` | `address`, `summary`, `state`, `condition`: one entity per line, in collection order | grep by id or word |
| `index/edges.tsv` | `from`, `path`, `relation`, `to`, `condition`: one edge per line; `condition` is empty when the edge always exists | `grep -E $'\t<address>(#[^\t]*)?\t'` = who points to it; `grep $'^<address>\t'` = what it points to |
| `index/tree.tsv` | `address`, `depth` (root = 0), `ancestors` (addresses from the root separated by ` > `) for kinds with a hierarchy (a `children` field or a `ref` field with `parent: true`); no file when the project has no hierarchy | grep by address = the whole branch from the root |
| `index/docs.tsv` | `address`, `status`, `targets`: one line per document (an entity of a document kind: a kind with a body field or a `ref` field to `@feature`, `@concept` or `@stage`, for example `decision`, `milestone` and `note` of the `docs` pack); `status` is the value of the kind's `status` enum field (or its first enum field, otherwise the common `state`, `-` when empty), `targets` the addresses the document points at through `ref`, `link` and `child` edges (up to 8, then `+N`); no file when the project has no documents | `grep $'^decision/'`, `grep $'	open	'`, `grep 'feature/sign-in'` |
| `index/impact.tsv` | `switch`, `area` (the id of the group of impact lines from `impact.group` of an overlay in `switches.yaml`, for example database, flows; this is not a switch group), `target`, `text`: the impact of every switch, only lines with a target (only projects with `switches.yaml`) | `grep $'^<switch address>\t'` |

Relations in `edges.tsv`:

| Relation | Meaning |
| --- | --- |
| `ref` | a field of type `ref` pointing to a whole entity; with `by` to the entity with the given field value; values from `also`, loose text (`loose`) and references to nonexistent entities give no edge (`check` reports the last ones); also `@concept/<id> features ref <switch>` and `@stage/<concept>/<stage> features ref <switch>` (the features a concept owns and a stage plans) |
| `child` | a field of type `children` (parent -> child); also `@concept/<id> stages child @stage/<concept>/<stage>`, so stages are in `tree.tsv` under their concept |
| `key` | a map key with `keys` (for example a switch adds fields to a table) |
| `item` | every reference to a list item, the target is always `kind/id#list.key`: `ref` with `item` without `separator` (an item of the entity from the neighboring field) and `ref` with `separator`, when the value points to an item |
| `embed` | an entity embedded in an `embed` field; in `entities.tsv` it has the address of its kind and the condition of the switch that brings it in |
| `when`, `unless` | a presence condition pointing to a switch (also on a nested object) |
| `link` | a wikilink in prose |
| `mention` | an unlinked mention of an id in text (only when the project enables them) |

The `path` column is the path of the field in the source entity (`fields.workspace_id.fk`, `kids`, `reads.table`), with the natural key of the list item when the kind has one. A list without a key adds no segment (no position number), and identical edges are merged. A link from the free notes has the path `(notes)`.

The natural key of a list item: the first required field of type `string` of the list object (for an `embed` list: the entity id), provided that in the given list all values look like ids (letters, digits, `_`, `.`, `-`, not digits only) and are unique; otherwise the list has no key. `show kind/id#list.N` also accepts a position number.

The condition in `entities.tsv` (and in `card`): the full presence condition of the entity as a conjunction of terms separated by a space, where a term is an alternative of literals separated by `|`. A literal: `+kind/id` (the `when` field), `-kind/id` (the `unless` field), with `^` at the end when it comes from an ancestor in the hierarchy. The condition of an entity = its own `when`/`unless` and the conditions of all its ancestors (for example `+feature/dash-deadlines +feature/start-screen^`). An entity embedded by a switch has `+<switch address>`; one embedded by several switches has an alternative (`+feature/auth-local|+feature/auth-server`); an entity with its own file and overlays from switches is unconditional. `card` lists all embeddings (owner, path, file, condition, summary), `show` the content of each.

The condition in `edges.tsv`: the condition of the node the edge leaves from (for an embedded entity: the condition of that embedding, not of the whole address), and the `when`/`unless` of the objects on the field path (for example a list item with its own `when`). The same edge from several embeddings or items has the alternative of their conditions; the alternative `+x|-x` disappears (an unconditional edge).

## 5. Links and mentions in prose

- A wikilink `[[kind/id]]`, `[[kind/id#list.key]]`, `[[@feature/id]]`, `[[@concept/id]]`, `[[@stage/concept/stage]]` or `[[target|text]]` in body sections, the body field, free notes and fields of type `text`. A wikilink in code (`` `...` `` and ```` ``` ```` blocks) is not a link. `check` reports a link to a nonexistent entity or list item (`link-missing`) and a link with an alias outside `uses` (`link-alias`). The UI shows a wikilink as a link to the entity (a link to an item opens the entity, the item is in the tooltip), and a link `alias:kind/id` as a non-clickable reference to another project with the alias name. Links go to `edges.tsv` as `link`.
- We do not rewrite the existing prose of the project `reference-project` into wikilinks: it would change the JSON export and the round-trip test.
- Mentions: `project.yaml` can enable searching for the ids of the given kinds as whole words in the texts of other entities:

```yaml
index:
  mentions:
    kinds: [table]
    compoundOnly: false   # true = compound ids only (with "_", "-" or a digit), because plain words give noise
```

  The result is the `mention` relation. Off by default: in the measurement 69% of the mentions concerned ids that are ordinary words. Only prose is scanned: body sections, free notes, `text` and `string` fields; items of lists of texts without spaces (dictionary values, for example `values: [a, b]`) and `enum` fields are skipped.
- The common field `aliases` (a list of strings) on an entity: additional names used by `find` and by mentions.

## 6. Summaries

The `summary` template in the kind definition gives the `summary` column. Rules: one sentence, 40-140 characters, with context that tells the entity apart from its neighbors (not just the title). The template can be a list of variants (the core template engine), so that entities without a title have a summary too; the filter `{field|cut:N}` cuts the text to N characters at a word boundary and appends `...`. `{field|plain}` drops wikilink and Markdown markup, so a summary of prose with links stays readable (`[[feature/sign-in]]` becomes `feature/sign-in`). `check` warns: `summary-empty` (empty summary), `summary-short` (under 20 characters), `summary-long` (over 160), `summary-duplicate` (the same summary in two entities of one kind). The templates of both projects in the bundle give 0 such warnings.

## 7. Query commands

All of them: `node bin/requil.mjs <command> <project directory> ...`. The output is concise by default, in TSV lines or short text. Every command has a list of allowed flags; an unknown flag ends with exit code 1 and a suggestion of the closest one. Shared query flags: `--limit N` (default 40; in `card` the limit of addresses per group, default 12; `0` = only the count `total: N`), `--offset N`, `--budget CHARACTERS` (default 6000), `--json` (compact JSON on one line, also cut to `--limit` and `--budget`). When the result is cut, the last line says `shown N of M; next: --offset N` or `truncated to B characters ...`; a cut `card` group hints `rest: requil refs <address> --in|--out --rel <relation> --kind <kind>`. Queries compute the index from the content live, they do not read the `index/` files. Every command that takes an address accepts `@feature/<id>`, `@concept/<id>` and `@stage/<concept>/<stage>`; `list` and `find --kind` accept `@feature`, `@concept` and `@stage` as kinds. An unknown address ends with exit code 1 and suggests up to 3 addresses (the same id in other kinds, then the closest ids); a bare `id` without a kind works when it is unambiguous.

| Command | Result |
| --- | --- |
| `index <directory> [--verify]` | generates the index; `--verify` does not write, it only compares the fingerprint and ends with exit code 1 when the index is out of date |
| `find <directory> <text> [--kind kind]` | entities matching by id, alias, summary or field text: `address`, `summary`, the place of the hit (a list item by natural key, for example `columns.id.note`, a number only for lists without a key); an unknown kind ends with exit code 1 and the list of kinds |
| `list <directory> <kind[,kind...]> [--where field=value ...] [--fields a,b]` | all entities of the kinds in collection order (with embedded ones): `address`, `summary`; an unknown kind ends with exit code 1 and the list of kinds. `--where` keeps entities whose field (a dotted path; for a list field any element) equals one of the comma-separated values; a value matches a bare id or an address ending in `/<value>` (`decision/x` matches `x`, `@stage/c/s` matches `c/s`); `field!=value` keeps the others, `field=` the entities where the field is empty; several `--where` must all hold. An unknown field or a `--where` without `=` ends with exit code 1. `--fields` adds the values of the fields as columns between the address and the summary (comma-joined, `-` when empty) and a `fields` object in `--json`. Embedded entities have no own data and do not match a `--where`. |
| `changes <directory> [--since <git revision \| YYYY-MM-DD>] [--kind kind[,kind...]]` | the entities whose files changed: a header `since <value> (git history and uncommitted files)`, then `address`, `status` (`modified`, `added`, `deleted`, `renamed`, `untracked`), `date`, `commit` (`uncommitted` for the working tree), `summary`; uncommitted changes first, then commits from the newest, one line per entity. `--since` is a revision (`<rev>..HEAD`) or anything `git log --since` takes; the default is 14 days back. A project outside git (or in an ignored folder) uses file times since a day (`YYYY-MM-DD`; a revision is exit code 1). |
| `show <directory> <address> [--brief] [--sections a,b]` | the entity file; `--brief` is the simple fields and the list of sections with sizes, `--sections` the chosen sections; an address with `#` shows just the list item |
| `card <directory> <address>` | a context card: summary, state, condition, the file or the list of embeddings/overlays, outgoing and incoming references grouped by relation and kind (with counters and a hint for the rest), the place in the hierarchy, the impact if the entity is a switch; an address `kind/id#list.key` gives the card of the item |
| `refs <directory> <address> [--in] [--out] [--rel relation] [--kind kind]` | the edges of the entity with the condition (`[condition]` at the end of the line); `--kind` filters the kind of the other end; an address `kind/id#list.key` shows only the edges to the item and from its fields, a nonexistent item ends with exit code 1 and a hint |
| `path <directory> <address>` | the ancestors in the hierarchy from the root |
| `subtree <directory> <address> [--depth N]` | the descendants as an indented list |
| `impact <directory> <switch id \| @feature/id \| @concept/id \| @stage/concept/stage>` | the impact of the switch with its cost; empty groups are skipped; for a concept or a stage a head line `<address>: <name> (N features)` and the impact of each of its features |
| `check <directory> [--no-write] [--json]` | validation and index refresh (section 8); `--json` prints one object: `project`, `entities` (count per kind), `errors`, `warnings`, `findings`, `index` (`fingerprint` and the number of written files, `null` with `--no-write`) |
| `concept <project dir> [concept id] [--features a,b,c \| --selected]` | without an id the list of concepts, with an id the brief of the concept for a coding agent; the shared query flags do not apply, see [concepts.md](concepts.md) |
| `concept area <project dir> <kind/id> [--concept <id> \| --name <name>] [--stage <id> \| --new-stage <name>] [--remove] [--switch [--set key=value ...]] [--dry-run]` | plans an area of a tree into a concept and stage by writing `plannedBy` on its first step (`--remove` clears it), or with `--switch` gives the area its own switch; the same writes as the app; `--dry-run` prints the plan, see [concepts.md](concepts.md) |

The command that creates a project (without the UI, the same function as `POST /api/projects`, `createProjectAt` in `src/server/registry/create-project.ts`):

```
node bin/requil.mjs new <target directory> --id <id> --name <name> [--template <template id> | --copy <project directory>] [--registry <file>]
```

- Without `--template` and `--copy`: the `empty` template. A template copies the whole directory `templates/projects/<id>/` of the repository, with its sample entities (for example the sample documents of `product` and `product-model`), except `ui/`, the index and the template-only files `template.yaml`, `README.md` and `preview.png` (so also `AGENTS.md`, `CLAUDE.md` and `.gitignore`).
- `--copy`: `project.yaml`, `kinds/`, `views/`, `switches.yaml`, `details.yaml`, `exports/`, `plugins/` of the given project, without entities and without `ui/`, plus `AGENTS.md`, `CLAUDE.md` and `.gitignore` from the `empty` template.
- `project.yaml` gets the new `id` and `name`, without `description`. The target directory must not exist, the `id` must not be in the registry (exit code 1).
- Registry: `--registry <file>` (created when it does not exist; the entry goes to its `.local` sibling when that exists) or the default one when one of its files exists (`REQUIL_REGISTRY`, or `examples/registry.yaml` plus `projects/registry.local.yaml` of the repository, where the entry goes to `projects/registry.local.yaml`). The entry is a path relative to the registry file it is written to. Without a registry the project is created but not registered.
- At the end the command writes the index (`INDEX.md`, `FORMAT.md`, `index/`).

The commands that create and delete one entity (the same planner and guard as the app's entity routes, [format.md](format.md) "App API"):

```
node bin/requil.mjs entity new <project dir> <kind> [--id <id>] [--under <kind/id>] [--after <kind/id>] [--set key=value ...]
node bin/requil.mjs entity set <project dir> <kind/id> [--set key=value ...] [--unset key ...]
node bin/requil.mjs entity rm <project dir> <kind/id> [--force]
```

- `entity new`: the id from `--id` or a slug of the title field, made unique; `--set` may repeat, a list field takes comma-separated values. Validated like `check`: errors print the findings and end with exit code 1, as do an existing id and an unknown kind; nothing is written then. Otherwise the file and the `_order.yaml` line are written and the index is refreshed. `--under <kind/id>` adds it as a child of that entity in the same validated write: appended to the parent's `children` field for its kind (or, without one, the new entity's `ref` field with `parent: true` is set to the parent); `--after <kind/id>` places it right after that sibling in the parent's list (the parent is found from the sibling when `--under` is missing), or, for a root, right after it in `_order.yaml`. An unknown parent or sibling, or a parent that cannot hold the kind, is exit code 1.
- `entity set`: values are parsed by the field type of the kind; the common `evidence` (when the kind declares no field of that name) takes a YAML flow value, one object or a list (`--set "evidence={ repo: web, file: src/x.tsx }"`). The same patch as the app's entity patch route (`patchEntityFile`: only the named keys and sections change, the flow style of the front matter is kept), validated against the errors of that entity the way `entity new` is; errors print the findings and end with exit code 1, nothing is written. A missing entity is exit code 1. The index is refreshed after a change.
- `entity rm`: removes the id from every `children` list that holds it in the same run; refused with exit code 1 and the list of referrers while other entities point at the entity (any relation except `mention`, not counting those `children` lists), unless `--force`; an unknown entity is exit code 1. The index is refreshed after a delete.

## 8. Freshness

- Fingerprint: sha256 of the sorted list `path + content` of all content files (the same files that project loading reads: without `ui/`, `plugins/`, `index/`, `INDEX.md`, `FORMAT.md`), the first 12 characters, in `INDEX.md`. Projects from `uses` do not go into the fingerprint.
- `check` refreshes the index. `check --no-write` and `index --verify` compare all index files byte for byte with freshly generated ones (this covers the fingerprint and also a change of the generator), report `index-stale` and end with exit code 1. `check` also reports `link-missing` (an error), `link-ambiguous` and `summary-empty` (warnings).
- The app server refreshes the index after every content change: after an edit from the UI (an entity write through the API) and after a file change made by an agent (the watcher of the project directory), with a delay of 400 ms counted from the last change. The index files are skipped by the watcher, so writing the index does not trigger another refresh. This is checked by `npm run test:core` (`index --verify` ends with exit code 0 after a file change and after an edit through the API).
- A refresh error in the server does not disappear: it goes to the server log (`[index-refresh] <directory>: the index was not refreshed ...`), and the refresh is retried on the next content change.
- The generator sorts by character codes (no locale-dependent comparisons), so the result does not depend on the system.
- `INDEX.md` contains the tool path relative to the project directory (the shortcut `requil`), so moving the project or the tool changes `INDEX.md`, and `index --verify` will report a stale index until the next `check`.
- The rule for an agent written in `INDEX.md`: after your own edit run `check`; without the CLI treat the index as a hint and confirm in the entity file.

## 9. Budgets (test gate)

For `reference-project`:

| Question | Before | Target after the change |
| --- | --- | --- |
| Starting work: the project map | 17.8k tokens (`INDEX.md` + `FORMAT.md`) | `INDEX.md` up to 1.2k |
| Who points to `table/account` | 46 files, 20.8k | `refs --in` or grep `$'\ttable/account\t'` (whole entity): up to 1k; grep with items `(#[^\t]*)?\t` (also migration columns, typed references): up to 1.6k |
| What `self-signup` changes | about 18 files, 4.9k | `impact`: up to 600 |
| The branch to `step/bulk-summary` | 90 files, 13.7k | `path`: up to 200 |

`refs --in` shows the edges to the whole entity first, then the ones to its items (`#list.key`).

The test `npm run test:index` checks the budgets, unknown flags, full conditions and embeddings, the condition column in `edges.tsv`, the `item` relation and item queries, the hierarchy from `parent: true` in `product-model`, wikilinks to items, in code and with an unknown alias, mentions without dictionary lists, `--json`, `--limit 0`, the hint for the rest in `card`, `find --kind`, warnings about summaries and typed references (`ref-by-ambiguous`, `ref-loose-suspect`) on a copy of the project, typed references (migration columns in `refs --in table/account`, the target step of a transition in `refs --out`), determinism (two runs give identical files), detection of a stale index, consistency of the edges with the data, and the commands `list` (all entities of a kind, paging, unknown kind) and `new` (template, copy with `AGENTS.md`, registry entries, a rejected duplicate id).

The test also checks the documents on a copy of `examples/demo`: `list --where` (equality, alternatives, `!=`, empty, a list of refs, an address value, two conditions), `--fields` and `--json`, the errors for an unknown field and a bad expression, `check --json`, `index/docs.tsv`, the `Documents` section and the start line of `INDEX.md`, and `changes` with file times and in a throwaway git repository (an uncommitted edit first).

`npm run test:docs-core` checks the link targets on a fixture with concepts and stages: the nodes and edges, the link and `ref` resolution, `link-missing` and `ref-missing` for unknown targets, and `refs`, `show`, `impact`, `list`, `find`, `path` on `@feature`, `@concept` and `@stage` addresses.

## 10. Out of scope

A vector index, summaries generated by a model, an own query language, back references written into entity files, an MCP server (the commands are prepared for it: fixed names, the result in `--json`).
