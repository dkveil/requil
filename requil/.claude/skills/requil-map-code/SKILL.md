---
name: requil-map-code
description: Maps existing code or a running production system onto the entities of a Requil project with state built and evidence (file, commit, endpoint), in batches with check after every batch, without guessing and with uncertainty marked explicitly; keeps a separate production map project that the concepts project references through uses. Use when the user wants to reproduce code, a database, routes or an API in a Requil project, for example "map the code", "map the codebase", "what is built", "document what is built", "move the database schema into the map", "production map", "import routes into Requil".
---

# requil-map-code: code and production as entities

`requil` = `node <tool>/bin/requil.mjs`. Editing entities is covered by the skill `requil-edit`, reading by `requil-read`. This skill says where to take facts from and how to write them down.

## Project layout

- The production map is a separate project (for example `production-map`): only what exists in the code, every entity `state: built` with `evidence`.
- Concepts and plans are a second project with `uses: [{ as: prod, path: ../production-map }]` in `project.yaml`. A reference to a production entity: `prod:id` in a `ref` field (the kind comes from the field definition). A project with `uses` reads the other directory read-only.
- The production map can live in the code repository (for example `docs/production-map/`) and go into the registry with a relative path.
- Design the kinds of the production map according to the skill `requil-new-project`; the model for a table with columns and foreign keys: `projects/reference-project/kinds/table.yaml`.

## Where to take facts from (most reliable first)

| Thing | Source |
| --- | --- |
| Tables, columns, foreign keys | migrations and changelogs (Liquibase, Rails `db/schema.rb`, Prisma `schema.prisma`), not ORM models |
| Screens and routes | route definitions (Next.js `app/**/page.tsx`, `routes.rb`, the router) |
| Endpoints and contracts | controllers, the OpenAPI specification, contract tests |
| Integrations | HTTP clients, queues, environment variables with addresses |
| Permissions, flags | policies, flag configuration |

Code comments, READMEs and file names are hints, not evidence.

## Writing one entity

```yaml
state: built
evidence:
  - { file: db/changelog/2024-03-account.xml, note: createTable account }
  - { commit: 9f2c1ab }
  - { endpoint: POST /api/v1/accounts }
```

- `evidence` is a list; every entry has `file`, `commit` or `endpoint`, optionally `note`. The `file` path is relative to the root of the code repository (say in the project `description` which repository it concerns).
- `state: built` without `evidence` is a warning: do not leave it.
- The shared fields also work on nested objects: a column added later can have its own `evidence`.

## Uncertainty

- Do not guess types, relations, business names or purpose. What is not in the source, do not write down.
- When a fact is uncertain: skip the field and add a point in a section such as "Open questions" (if the kind has one) or in a free note before the first section: `Uncertain: ... (source: file)`.
- When an entity may no longer exist in the code: do not delete it yourself; report a list to the user with the evidence that it is gone.
- `state: planned` / `concept` only in the concepts project, not in the production map.

## Working in batches

1. Agree the scope (for example "the tables of module X") and the kinds with the user.
2. A batch is one area, up to about 10 to 20 entities. First the entities that others reference (for example tables without foreign keys), then the ones that point to them.
3. After every batch `requil check .`: exit code 0, zero `ref-missing`, zero `state-without-evidence`. Only then the next batch.
4. A reference to an entity from a future batch: order the batches so that you do not need it, or add the target entity as a stub with `state: built` and `evidence` (never without evidence).
5. After everything: `requil check .`, a review of `index/entities.tsv` (do the summaries tell the entities apart) and a report for the user: how many entities, what was skipped and why, the "Open questions" list.

## Importers

The importer interface exists (skill `requil-plugin`), but nothing runs it. You do the mapping by hand according to this procedure. When you repeat the same mapping many times, propose an importer in a plugin to the user.

## Concepts project versus production

- A change in a concept that concerns an existing thing references it (`counterpart: prod:account`) instead of copying it.
- Promoting a concept to production (copying the entity, changing `state`, replacing `prod:id` with a local id, an entry in `evidence`) is done only on explicit request, with a preview of the changes.
- The production project does not know the concepts, and `requil refs`/`card` with an address `prod:...` ends with exit code 1 ("run the command on the directory of that project"). Who in the concepts points to a production entity: grep `\tprod:table/account$` in `index/edges.tsv` of the concepts project (a `ref` edge with the address `alias:kind/id`).
