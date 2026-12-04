# Sandbox (`sandbox`)

Source: sha256:30e08a6c45f1. Entities: 0, edges: 0. Generated file, do not edit.

## Kinds

- `element` Elements (0): A sample entity kind.

UI views: Elements (`elements`, list).

## Index (TSV; grep, do not read in full)

- `index/entities.tsv` (9 tok.): address, summary, state, condition
- `index/edges.tsv` (9 tok.): from, path, relation, to, condition
- `FORMAT.md` (883 tok.): format, before the first edit
- `index/format/<kind>.md` (111 tok.): fields and an example of the kind

Relations: none. Address `kind/id`, item `kind/id#list.key`.

## Recipes (`requil` = `node ../../requil/bin/requil.mjs`, `.` = this directory, grep in bash)

- Start with `requil find . <word>`, `requil card . <address>` and `requil list . <kind> --where <field>=<value>`; recent edits: `requil changes .`
- What an entity is: `requil card . <address>` or `grep $'^<address>\t' index/entities.tsv`
- Search: `requil find . word [--kind kind]`; entities of a kind: `requil list . <kind>`
- What points to it: `requil refs . <address> --in` or `grep -E $'\t<address>(#[^\t]*)?\t' index/edges.tsv`
- What it points to: `requil refs . <address> --out` or `grep $'^<address>\t' index/edges.tsv`
- Content: `requil show . <address> --brief` or the file `entities/<kind>/<id>.md`

After editing `requil check .` (refreshes the index); `requil index . --verify` = exit code 1 when the index is stale. Without the CLI confirm in the entity file.
