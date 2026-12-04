# Demo product (`demo`)

Source: sha256:56a35881504e. Entities: 25, edges: 66. Generated file, do not edit.

## Kinds

- `decision` Decisions (4): A product or technical decision with its context, the options considered and the outcome.
- `endpoint` Endpoints (5): A backend endpoint.
- `feature` Features (3): A named piece of product scope.
- `milestone` Milestones (2): A stage of work as a document.
- `note` Notes (2): A free page of Markdown for meeting notes, research and explanations.
- `screen` Screens (4): A frontend screen or page.
- `stage` Stages (2): A delivery stage.
- `table` Tables (3): A database table.

Hierarchies: `endpoint.feature` -> feature (parent), `feature.stage` -> stage (parent), `screen.feature` -> feature (parent), `table.feature` -> feature (parent).
UI views: Board (`board`, graph), Plan (`plan`, tree), Milestones board (`milestones-board`, kanban), Milestones (`milestones`, list), Decisions board (`decisions-board`, kanban), Decisions (`decisions`, list), Notes (`notes`, list), Map of links (`docs-map`, links), Catalog (`catalog`, list), Glossary (`glossary`, html), Links (`links`, links).

## Documents

- `decision` (4): open 1, decided 2, dropped 1
- `milestone` (2): planned 1, active 1
- `note` (2)

Filter: `requil list . decision --where status=<value>`; what documents an entity, feature or stage: `requil refs . <address> --in --kind decision`; status and targets of all: `index/docs.tsv`.

## Index (TSV; grep, do not read in full)

- `index/entities.tsv` (705 tok.): address, summary, state, condition
- `index/edges.tsv` (1067 tok.): from, path, relation, to, condition
- `index/tree.tsv` (278 tok.): address, depth, ancestors
- `index/docs.tsv` (284 tok.): address, status, targets (what a document points at)
- `FORMAT.md` (1006 tok.): format, before the first edit
- `index/format/<kind>.md` (492 tok.): fields and an example of the kind

Relations: link, ref. Address `kind/id`, item `kind/id#list.key`.

## Recipes (`requil` = `node ../../requil/bin/requil.mjs`, `.` = this directory, grep in bash)

- Start with `requil find . <word>`, `requil card . table/users` and `requil list . <kind> --where <field>=<value>`; recent edits: `requil changes .`
- What an entity is: `requil card . table/users` or `grep $'^table/users\t' index/entities.tsv`
- Search: `requil find . word [--kind kind]`; entities of a kind: `requil list . <kind>`
- What points to it: `requil refs . table/users --in` or `grep -E $'\ttable/users(#[^\t]*)?\t' index/edges.tsv`
- What it points to: `requil refs . decision/reset-by-email --out` or `grep $'^decision/reset-by-email\t' index/edges.tsv`
- Tree: `requil path . endpoint/post-sessions`, `requil subtree . endpoint/post-sessions --depth 2` or `grep $'^endpoint/post-sessions\t' index/tree.tsv`
- Content: `requil show . table/users --brief` or the file `entities/<kind>/<id>.md`

After editing `requil check .` (refreshes the index); `requil index . --verify` = exit code 1 when the index is stale. Without the CLI confirm in the entity file.
