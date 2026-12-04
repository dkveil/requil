# Demo product (`demo`)

Source: sha256:84c9e56a0de9. Entities: 17, edges: 31. Generated file, do not edit.

## Kinds

- `endpoint` Endpoints (5): A backend endpoint.
- `feature` Features (3): A named piece of product scope.
- `screen` Screens (4): A frontend screen or page.
- `stage` Stages (2): A delivery stage.
- `table` Tables (3): A database table.

Hierarchies: `endpoint.feature` -> feature (parent), `feature.stage` -> stage (parent), `screen.feature` -> feature (parent), `table.feature` -> feature (parent).
UI views: Board (`board`, graph), Plan (`plan`, tree), Catalog (`catalog`, list), Glossary (`glossary`, html), Links (`links`, links).

## Index (TSV; grep, do not read in full)

- `index/entities.tsv` (408 tok.): address, summary, state, condition
- `index/edges.tsv` (498 tok.): from, path, relation, to, condition
- `index/tree.tsv` (278 tok.): address, depth, ancestors
- `FORMAT.md` (935 tok.): format, before the first edit
- `index/format/<kind>.md` (286 tok.): fields and an example of the kind

Relations: ref. Address `kind/id`, item `kind/id#list.key`.

## Recipes (`requil` = `node ../../requil/bin/requil.mjs`, `.` = this directory, grep in bash)

- What an entity is: `requil card . table/users` or `grep $'^table/users\t' index/entities.tsv`
- Search: `requil find . word [--kind kind]`; entities of a kind: `requil list . <kind>`
- What points to it: `requil refs . table/users --in` or `grep -E $'\ttable/users(#[^\t]*)?\t' index/edges.tsv`
- What it points to: `requil refs . endpoint/post-sessions --out` or `grep $'^endpoint/post-sessions\t' index/edges.tsv`
- Tree: `requil path . endpoint/post-sessions`, `requil subtree . endpoint/post-sessions --depth 2` or `grep $'^endpoint/post-sessions\t' index/tree.tsv`
- Content: `requil show . table/users --brief` or the file `entities/<kind>/<id>.md`

After editing `requil check .` (refreshes the index); `requil index . --verify` = exit code 1 when the index is stale. Without the CLI confirm in the entity file.
