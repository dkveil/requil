# `check` codes and how to fix them

Line format: `ERROR <file>: <field path>: <message>. [code]` or `warning ...`. An error gives exit code 1.

## Errors

| Code | Cause | Fix |
| --- | --- | --- |
| `project-missing` | the directory has no `project.yaml` | wrong directory, or add `project.yaml` (`id`, `name`) |
| `yaml-syntax` | bad YAML (indentation, a colon in unquoted text) | wrap text that contains `: ` or starts with `#`, `{`, `[` in `"..."` |
| `front-matter-missing`, `front-matter-shape` | the file does not start with `---` or the front matter is not a map | add `---` at the start and after the front matter |
| `id-mismatch` | the `id` field differs from the file name | make them the same (the file name wins) |
| `id-invalid` | characters not allowed in an id (on save from the UI and `import-json`) | letters, digits, `-`, `_`, `.` |
| `required` | a required field is missing | add the field (required fields: `index/format/<kind>.md`) |
| `type` | wrong value type (`expected: ...`) | fix the value, for example a list instead of text |
| `enum-value` | a value outside the list | one of the values given in the message |
| `url-invalid` | a `url` field that is not an absolute http or https URL | paste the whole link, starting with `https://` |
| `ref-missing` | no entity with that `id` (or with the `by` field equal to the value) in the given kind | a typo in the id, the wrong kind, or a missing entity to add |
| `ref-by-ambiguous` | a reference with `by` uses a value that repeats in the `by` field of several entities | change the value of the `by` field in one of the entities (for example the anchor) so that it is unique |
| `ref-type` | an empty or non-text reference | write the `id` |
| `ref-item-owner` | `ref` with `item` without a neighboring `ref` field | add the field that points to the entity owning the list |
| `ref-alias` | `alias:id` with an alias that is not in `uses` | fix the alias or add `uses` in `project.yaml` |
| `uses-missing` | a path from `uses` does not exist | fix `path` (relative to the project directory) |
| `condition-unknown`, `condition-type` | a condition points to a switch that does not exist | the id of an entity of the kind named by `kind` in `switches.yaml` |
| `state-value` | `state` outside `built`, `planned`, `concept` | fix the value |
| `evidence-type` | `evidence` is not a list of objects with texts | `evidence: [{ file: src/a.ts, note: ... }]` |
| `aliases-type` | `aliases` is not a list of texts | `aliases: [name, other]` |
| `evidence-repo-unknown` | `repo` in an evidence entry is not an `id` from `repos` in `project.yaml` | fix the id, or add the repository to `repos` |
| `repo-duplicate` | two entries of `repos` in `project.yaml` have the same `id` | give every tracked repository its own id |
| `planned-by-type` | `plannedBy` is not a non-empty text | `plannedBy: <concept>/<stage or feature>` |
| `temporary-type` | `temporary` is neither `true` nor a non-empty text | `temporary: true` or `temporary: <concept>/<stage>` |
| `link-missing` | a wikilink to an entity or list item that does not exist (`[[kind/id#list.key]]`) | fix `[[kind/id]]` or the item key |
| `link-alias` | a wikilink `[[alias:kind/id]]` with an alias that is not in `uses` | fix the alias (the message lists the aliases from `uses`) |
| `kind-unknown` | a directory `entities/<x>/` without `kinds/<x>.yaml` | add the kind or move the files |
| `kind-duplicate` | the same kind defined in two files in `kinds/` | keep one file |
| `kind-id-mismatch` | the `id` in `kinds/<x>.yaml` differs from the file name | make them the same |
| `kind-ref-unknown` | a kind field points to a kind that does not exist | fix `kind`/`kinds` |
| `kind-ref-option` | a `ref` option names a field that the target kind does not have (`by`, the list from `item` when `separator` is set) | fix the field name in the definition |
| `view-config` | the view configuration does not pass the schema | the message gives the key path; skill `requil-views` |
| `view-type-unknown` | an unknown view `type` in a project without plugins | `graph`, `tree`, `doc`, `list`, `html`, `kanban`, `links`, or add a plugin |
| `card-template-missing` | a card template path in a `graph` view is not a file of the project | add the file (`cards/<name>.html`) or fix the path |
| `concept-invalid` | `concepts/<id>.yaml` does not pass the schema | the message gives the key path; skill `requil-edit` ("Concepts and stages") |
| `concept-feature-unknown` | a concept lists a feature that is not a switch | the id of an entity of the switch kind |
| `concept-stage-id-invalid`, `concept-stage-duplicate` | a stage id with characters outside the id rules, or two stages with one id | one valid id per stage |
| `concept-stage-feature-foreign`, `concept-stage-feature-twice` | a stage lists a feature the concept does not own, or a feature is in two stages | list each concept feature in at most one stage |
| `concept-stage-order` | a switch in a stage `requires` a switch that comes in a later stage | move the required switch to the same or an earlier stage |
| `switches-config`, `requires-cycle` | a bad `switches.yaml` or a cycle in `requires` | `docs/specs/switches.md` |
| `details-config` | a bad `details.yaml` | `docs/specs/details.md` |
| `plugin-not-found`, `plugin-load`, `plugin-invalid` | a path from `plugins`, a load error or a bad export of the plugin module | skill `requil-plugin` |
| `plugin-rule-error` | a plugin rule threw an exception (the message has the rule id) | fix the rule |
| `plugin-rule-invalid` | a rule returned findings that do not match the schema (`level`, `code`, `message`) | fix the rule |
| `import-duplicate` | `import-json`: the document has two objects with the same id | fix the document |
| `index-stale` | only with `--no-write`: the index is stale | `requil check .` without the flag |

## Warnings

| Code | Cause | Fix |
| --- | --- | --- |
| `id-missing` | the kind has `idField`, but the file does not have that field | add `id: <file name>` |
| `order-missing` | an entity that is not in `_order.yaml` | add the id to `_order.yaml` |
| `order-unknown`, `order-duplicate` | `_order.yaml` lists a missing entity or the same one twice | remove the entry |
| `unknown-key` | a key outside the kind definition | a typo, or a field to add in `kinds/` (do not add it unless asked) |
| `state-without-evidence` | `state: built` without `evidence` | add evidence or change the state to `planned` |
| `evidence-key`, `evidence-empty` | a bad key or an entry without `file`/`commit`/`endpoint` | fix the entry |
| `evidence-file-missing` | `file` of an evidence entry does not exist in the local checkout of its repository (only `check` on a machine with the checkout) | fix the path (relative to the repository root), or the entity is no longer built |
| `repos-local-invalid`, `repos-local-unknown` | `repos.local.yaml` is not `{ <repo id>: { path } }`, or names a repository that is not in `repos` | fix the file (it is local to the machine and git-ignored) |
| `temporary-unknown` | `temporary` is not a stage of a concept of the project | fix the stage address, or use `temporary: true` while the end is not decided |
| `planned-by-unknown` | `plannedBy` does not point to a concept of the project, or to a stage or feature of that concept | fix the address, or drop the key when the concept is gone |
| `ref-item-missing` | `item` points to an item that does not exist | check the item name (a switch may be adding it) |
| `ref-loose-suspect` | a `ref` field with `loose: true` has a value `word<separator>word` and its beginning is not the id of any entity | probably a typo in the id (for example `acount.status`); fix it, or leave it if it is plain text |
| `ref-alias-unloaded` | the project from `uses` was not loaded | check the path |
| `children-multi-parent` | the same child under several parents | keep one parent |
| `duplicate-id` | the same entity defined in several places (for example two `embed`s) | change the id or add a `merge` overlay |
| `section-line`, `section-duplicate` | a line of a list section without `- ` or a repeated heading | fix the content |
| `link-ambiguous` | a wikilink without a kind matches several entities | write `[[kind/id]]` |
| `summary-empty` | the kind's `summary` template gives an empty summary | fill in the field or add a template variant |
| `summary-short` | a summary shorter than 20 characters | add context in the template (parent, lane, kind) |
| `summary-long` | a summary longer than 160 characters | trim the field with the `cut` filter in the template (for example `{summary\|cut:120}`) |
| `summary-duplicate` | two entities of one kind have the same summary | add to the template a field that tells them apart |
| `concept-id-mismatch` | the `id` in `concepts/<x>.yaml` differs from the file name | make them the same |
| `concept-without-switches` | the project has concepts but no `switches.yaml` | add `switches.yaml` or drop the concepts |
| `concept-feature-shared` | a feature is in two concepts (the first owns it) | keep it in one concept |
| `concept-stage-unplanned-dependency` | a switch in a stage requires a switch that is in no stage | put the required switch in a stage |
| `switches-missing` | there are conditions but no `switches.yaml` with `kind` | add `switches.yaml` or remove the conditions |
| `view-missing`, `view-id-mismatch` | `project.yaml` lists a missing view, or the id differs from the file name | fix it |
| `importer-plugin-missing`, `importer-missing` | an `importers` entry points to a missing plugin or importer | fix `project.yaml` |
| `import-key-missing`, `import-key-unknown` | `import-json`: the document lacks a key from the export or has a key outside the export | check the document and `exports/<name>.yaml` |
