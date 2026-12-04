# Concepts: `concepts/<id>.yaml` files

A concept is a named set of switches (entities of the `kind` from `switches.yaml`) that people discuss and decide on as a whole: "we build these together". A concept changes nothing in the entities. It splits the switches into groups that can be hidden in every view at once, and it gives a compact brief for a coding agent. A project without `switches.yaml` has nothing to group: `check` then reports the warning `concept-without-switches`.

## File

One concept is one file `concepts/<id>.yaml` in the project directory. The file name is the `id`.

```yaml
id: lending
name: Lending
status: draft
color: "#0d9488"
group: Reader
summary: Borrowing books and reminding readers about the due date.
order: 1
features:
  - loans
  - reminders
  - fines
stages:
  - id: first-loans
    name: First loans
    summary: Readers can borrow and get reminders.
    features: [loans, reminders]
  - id: fines
    name: Fines
    features: [fines]
```

| Key | Required | Meaning |
| --- | --- | --- |
| `id` | yes | Concept id, the same as the file name (otherwise the warning `concept-id-mismatch`). |
| `name` | yes | Name shown in the app and in the brief. |
| `status` | no | `draft` (default), `accepted`, `in-progress` or `done`. |
| `color` | no | Concept color. Without it the color comes from a palette by position in the list. |
| `group` | no | Free label for grouping concepts. |
| `summary` | no | Short description, goes into the brief. |
| `order` | no | Number that sets the order. Concepts without `order` go last, ties are broken by name. |
| `features` | no | List of switch ids. Empty by default. |
| `stages` | no | Plan of work: a list of stages, see below. |

A file that does not match the schema is the error `concept-invalid` and the concept is not loaded. Loaded concepts are in `bundle.concepts` (`@core/concepts`, `loadConcepts`).

## Stages

An accepted concept can be planned, together with an agent, into stages (sprints): "we build this scope in three stages, this part first". A concept does not need stages; they are the outcome of planning. The order of the list is the order of work.

| Stage key | Required | Meaning |
| --- | --- | --- |
| `id` | yes | Stage id, unique in the concept, path safe (letters, digits, `-`, `_`, `.`). |
| `name` | yes | Name shown in the app and in the brief. |
| `features` | no | Switch ids of the concept planned in this stage. Empty by default. |
| `summary` | no | Short description, goes into the brief of the stage. |

The address of a stage is `<concept id>/<stage id>`, for example `lending/first-loans`. It names the stage in the brief and in the CLI, and later in tickets.

## Concepts and stages as link targets

Documents point at concepts and stages like at entities ([format.md](format.md), "Link targets"): a wikilink `[[@concept/lending]]` or `[[@stage/lending/first-loans]]`, or a `ref` field with `kind: "@concept"` (value `lending`) or `kind: "@stage"` (value `lending/first-loans`). The project index has a node for every concept and stage (`@concept/<id>`, `@stage/<concept>/<stage>`), with the edges the file already implies: `stages` (`child`, concept to stage) and `features` (`ref`, concept or stage to switch). So `requil refs <dir> @concept/lending --in` lists the documents about a concept, and `requil refs <dir> @feature/loans --in` the concept, stages and documents of a feature. In the app a link to a concept or stage reveals it in the concepts panel.

`check` (`checkConcepts` in `@core/concepts`, the stage part is `checkConceptStages(concept, requiresOf)`) reports:

| Code | Level | When |
| --- | --- | --- |
| `concept-stage-id-invalid` | error | A stage id is not path safe. |
| `concept-stage-duplicate` | error | Two stages of one concept share an id. |
| `concept-stage-feature-foreign` | error | A stage lists an id that is not in the concept's `features`. |
| `concept-stage-feature-twice` | error | A feature is in more than one stage. |
| `concept-stage-order` | error | A feature directly requires (switch `requires`) another feature of the same concept that sits in a later stage. |
| `concept-stage-unplanned-dependency` | warning | A feature in a stage requires a feature of the same concept that is in no stage, while the concept has stages. |

Features in no stage are simply not planned yet: on their own they give no finding.

## One owner and splitting

A switch belongs to at most one concept. When a hand-written file repeats an id from another concept, the first concept in list order owns it and `check` reports the warning `concept-feature-shared`. An id that is not a switch is the error `concept-feature-unknown`. A switch without a concept is simply unassigned.

Writes through the server keep this rule on their own:

- A new concept takes its switches out of every other concept file. This is how the app splits a concept: it creates a new one from the ticked switches and they leave the old one.
- An update with the `features` key works the same way: the listed switches leave the other concepts.
- A concept left with no switches stays (empty list).
- Switches that leave a concept (a split, a new concept, an update of `features`) also leave its stages.
- Deleting a concept removes only the file. Its switches become unassigned.

The server edits the files through the YAML document model, so comments and key order stay. A new key lands in its place in the order `id`, `name`, `status`, `color`, `group`, `summary`, `order`, `features`, `stages`. An update of `stages` keeps the existing stage entries (and their comments) by id and adds the new ones in their place; an empty list removes the key.

## Hiding concepts

`ui/state.json` has the list `conceptsOff` with the ids of hidden concepts. Views then do not read the saved switch state directly but a masked state (`maskSwitchState(engine, state, concepts, conceptsOff)`):

- Every enabled switch of a hidden concept is treated as off, in every view.
- Turning off goes through `engine.set`, so the `requires` cascade works as usual: a switch of another concept that requires a hidden one is off too.
- Choice options (switches with the `choice` field) are not masked, because a choice always has one option on.
- The user's own ticks (`switches` in `ui/state.json`) do not change. Showing the concept again brings everything back.
- When nothing is hidden the function returns the same state object.

## The map after a stage

A concept with stages can show the product as it would be after one of its stages. `ui/state.json` has the map `conceptStages` (concept id to stage id), passed as the last argument: `maskSwitchState(engine, state, concepts, conceptsOff, conceptStages)`.

- Features of that concept in later stages and its features in no stage are treated as off, with the same `requires` cascade and the same exception for choice options as hidden concepts.
- Features of the chosen stage and of earlier stages keep the user's ticks.
- A stage id that no longer exists is ignored. A hidden concept stays fully hidden.
- Without a choice the result is the same as before; with nothing hidden and nothing chosen the function returns the same state object.

## Statuses

`draft`, `accepted`, `in-progress`, `done`. The status is a description for people and agents, the tool attaches no logic to it. A concept created in the app starts as `draft`.

## API

All routes live under `/api/projects/<project id>`. An error has the form `{ "error": "text" }`. `POST` and `PATCH` require `Content-Type: application/json`.

| Method and route | Body | Response |
| --- | --- | --- |
| `POST /concepts` | `{ name, features, color?, group?, summary? }` | `201 { id }`; the `id` is a slug of the name, a taken one gets the suffix `-2`, `-3` |
| `PATCH /concepts/<id>` | any of `name`, `status`, `color`, `group`, `summary`, `features`, `stages` | `200 { id }`; changes only the given keys |
| `DELETE /concepts/<id>` | none | `200 { id }` |
| `GET /concepts/<id>/brief?features=a,b,c&stage=s` | none | `200 { text }`; `features` narrows the brief to the given switches of the concept, `stage` to the switches of that stage (both: the intersection), without them the brief covers all of them |

`stages` in `PATCH` is the whole list `[{ id, name, features, summary? }]` in order of work. It is rejected with `400` when an id is empty, not path safe or repeated, a name is empty, a feature is not in the concept (after the same patch's `features`, when given) or a feature is in two stages. The check of the dependency order is not a write rule: it is a finding of `check`, and the app blocks saving on it.

Error codes: `400` when the name is missing, the status is not on the list, an id in `features` is not a switch or the project has no valid `switches.yaml` (applies to `POST` and to `PATCH` with the `features` key), or `stages` breaks a rule above; `404` when the project, the concept or the stage of `GET .../brief?stage=` does not exist. In `PATCH` an empty text in `color`, `group` or `summary` removes the key from the file. In `GET .../brief` ids outside the concept are ignored.

Code: `src/server/project-fs/concept-files.ts` (`createConcept`, `updateConcept`, `deleteConcept`), `src/server/api/concept-handlers.ts`.

## CLI

```
node bin/requil.mjs concept <project dir>                          # list: id, status, switch count, stage count, name (tab separated)
node bin/requil.mjs concept <project dir> <concept id>             # brief of all switches of the concept
node bin/requil.mjs concept <project dir> <id> --features a,b,c    # brief of the given ones only
node bin/requil.mjs concept <project dir> <id> --selected          # brief of the ones the user has switched on in the app
node bin/requil.mjs concept <project dir> <id> --stage <stage id>  # brief of one stage
node bin/requil.mjs concept <project dir> <id> --stages            # stages in order: address, switch count, name (tab separated)
```

`--selected` reads `switches` and `defaultsRev` from `ui/state.json` and rebuilds the state with `engine.restore`, so a switch without a saved value counts by its default. Hiding a concept (`conceptsOff`) and the stage chosen in the app (`conceptStages`) do not matter here: the ticks count. This is how an agent learns what the user has ticked in the app. `--stage` combines with `--features` and `--selected` (the intersection). The brief is printed whole, without the `--budget` limit. Exit code 1 with a message on stderr: unknown concept, unknown stage, an id in `--features` outside the concept, `--features` together with `--selected`, unknown flag.

## Brief

The brief is deterministic Markdown in English, meant to be pasted into a coding agent (`buildConceptBrief({ bundle, files, concept, featureIds, stage })` in `@core/concepts`, `stage` optional). The API and the CLI give the same text. With a stage the brief covers the switches of that stage: `M` below counts them and `featureIds` narrows them further.

1. `# Concept: <name> (<id>)`, with a stage followed by `, stage <n> of <count>: <stage name> (<concept id>/<stage id>)`. Then a line with the status, project name and id (and `group` when set), the concept `summary`, and with a stage its summary as `Stage: <summary>`.
2. `## How to use this brief`: the map lives in the project directory, start with `INDEX.md`, an address `kind/id` is the file `entities/<kind>/<id>.md`, the `card` command prints one entity with its relations.
3. Only for a concept with stages, with or without a chosen stage: `## Plan: <count> stages in order of work`, one numbered line per stage `<n>. <name> (<address>): <switch names>`, the chosen stage marked `(this brief)`, and a last line `- Not planned: <names>` when some switches are in no stage.
4. `## Scope: N of M features selected` and a section for each selected switch in the order of the concept file: the heading `### <name> (kind/id)`, the bullets `Cost` (when the cost is not empty), `Requires` (when it requires anything), `Open questions` (the count), the non-empty impact groups with their lines and target addresses, and at the end the whole switch file in a code block (or a note that the file is missing).
5. `## Not selected (K)`: the remaining switches of the concept (or of the stage), one line each with name and address, no content. The section is absent when everything is selected.
6. `## Related documents (N)`: only when there are any: the entities (not switches) that link to or reference the concept, its stages or its features (with a stage: that stage, its features and the concept), one line each with the address and the one line summary from the index, up to 30, then a line with the `refs` command for the rest.
7. `## Files to read`: a list without repeats: the files of the selected switches and the files of the entities that the impact lines point at. Entities without their own file (embedded in a switch) are skipped.

The brief inlines only the files of the selected switches. The agent reads the rest from the file list.

## In the app

- The concept menu has `Plan stages…`: a dialog with the stages (add, rename, move up and down, remove) and every feature of the concept with a stage select (`Not planned` included). Problems are shown live through `checkConceptStages`; errors block saving, warnings do not. Saving sends one `PATCH` with `stages`. A new stage gets its id from its name; renaming keeps the id.
- A concept with stages lists its features grouped by stage in order (`<n>. <name>`, `ticked/total`, the usual rows), then `Not planned`. A concept without stages looks as before.
- `Map after` (`All`, then each stage) stores the choice in `conceptStages`; the concept head then shows `after stage <n>`. Ticks are never changed.
- Each stage header has a menu: `Copy brief for agent` (the brief of the whole stage) and `Copy address`.
