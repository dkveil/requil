# First-time mapping of a codebase

Use this when a project starts from existing code or a running production system. Later changes go through the sync procedure in `SKILL.md`.

## Project layout

- **One project** holds the built baseline and the plans: entities with `state: built` and `evidence`, switches with overlays, and `concepts/` with stages. This is the layout the sync procedure, `map-brief` and `plannedBy` assume.
- **A separate production map** (for example `production-map`) holds only what exists in the code, every entity `state: built` with `evidence`. The concepts live in a second project with `uses: [{ as: prod, path: ../production-map }]` in `project.yaml`; a reference to a production entity is `prod:id` in a `ref` field. A project with `uses` reads the other directory read-only. Run the sync in the production map; `plannedBy` there is not checked because that project has no concepts.
- The map can live in a code repository (for example `docs/production-map/`) and go into the registry with a relative path.
- Design the kinds according to the skill `requil-new-project`; the model for a table with columns and foreign keys: `templates/packs/data-model/kinds/table.yaml`.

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
  - { repo: api, file: db/changelog/2024-03-account.xml, note: createTable account }
  - { repo: api, commit: 9f2c1ab }
  - { repo: api, endpoint: POST /api/v1/accounts }
```

- `evidence` is a list; every entry has `file`, `commit` or `endpoint`, optionally `repo` and `note`. The `file` path is relative to the root of the repository named by `repo` (a tracked repository from `repos` in `project.yaml`; with one tracked repository `repo` may be omitted).
- `state: built` without `evidence` is a warning: do not leave it.
- The shared fields also work on nested objects: a column added later can have its own `evidence`.

## Uncertainty

- Do not guess types, relations, business names or purpose. What is not in the source, do not write down.
- When a fact is uncertain: skip the field and add a point in a section such as "Open questions" (if the kind has one) or in a free note before the first section: `Uncertain: ... (source: file)`.
- When an entity may no longer exist in the code and you cannot point to the change that removed it: do not delete it yourself; report a list to the person with the evidence that it is gone.
- `state: planned` and `concept` belong with the plans, not in a separate production map.

## Working in batches

1. Agree the scope (for example "the tables of module X") and the kinds with the person.
2. A batch is one area, up to about 10 to 20 entities. First the entities that others reference (for example tables without foreign keys), then the ones that point to them.
3. After every batch `requil check .`: exit code 0, zero `ref-missing`, zero `state-without-evidence`, zero `evidence-file-missing`. Only then the next batch.
4. A reference to an entity from a future batch: order the batches so that you do not need it, or add the target entity as a stub with `state: built` and `evidence` (never without evidence).
5. After everything: `requil check .`, a review of `index/entities.tsv` (do the summaries tell the entities apart) and a report for the person: how many entities, what was skipped and why, the "Open questions" list.
6. Record the result: add the repository to `repos` with `mapped` set to the commit you mapped (`git rev-parse <branch>`), and generate the skill folder for the application repository (`requil hook <project> --repo <id> --out-dir <app repo>/.claude/skills/requil-sync`).

## Importers

The importer interface exists (skill `requil-plugin`), but nothing runs it. You do the mapping by hand according to this procedure. When you repeat the same mapping many times, propose an importer in a plugin to the person.

## Concepts project versus production map

- A change in a concept that concerns an existing thing references it (`counterpart: prod:account`) instead of copying it.
- Promoting a concept to production (copying the entity, changing `state`, replacing `prod:id` with a local id, an entry in `evidence`, `plannedBy` where the format allows it) is done only on explicit request, with a preview of the changes.
- The production project does not know the concepts, and `requil refs`/`card` with an address `prod:...` ends with exit code 1 ("run the command on the directory of that project"). Who in the concepts points to a production entity: grep `\tprod:table/account$` in `index/edges.tsv` of the concepts project (a `ref` edge with the address `alias:kind/id`).
