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

A file that does not match the schema is the error `concept-invalid` and the concept is not loaded. Loaded concepts are in `bundle.concepts` (`@core/concepts`, `loadConcepts`).

## One owner and splitting

A switch belongs to at most one concept. When a hand-written file repeats an id from another concept, the first concept in list order owns it and `check` reports the warning `concept-feature-shared`. An id that is not a switch is the error `concept-feature-unknown`. A switch without a concept is simply unassigned.

Writes through the server keep this rule on their own:

- A new concept takes its switches out of every other concept file. This is how the app splits a concept: it creates a new one from the ticked switches and they leave the old one.
- An update with the `features` key works the same way: the listed switches leave the other concepts.
- A concept left with no switches stays (empty list).
- Deleting a concept removes only the file. Its switches become unassigned.

The server edits the files through the YAML document model, so comments and key order stay. A new key lands in its place in the order `id`, `name`, `status`, `color`, `group`, `summary`, `order`, `features`.

## Hiding concepts

`ui/state.json` has the list `conceptsOff` with the ids of hidden concepts. Views then do not read the saved switch state directly but a masked state (`maskSwitchState(engine, state, concepts, conceptsOff)`):

- Every enabled switch of a hidden concept is treated as off, in every view.
- Turning off goes through `engine.set`, so the `requires` cascade works as usual: a switch of another concept that requires a hidden one is off too.
- Choice options (switches with the `choice` field) are not masked, because a choice always has one option on.
- The user's own ticks (`switches` in `ui/state.json`) do not change. Showing the concept again brings everything back.
- When nothing is hidden the function returns the same state object.

## Statuses

`draft`, `accepted`, `in-progress`, `done`. The status is a description for people and agents, the tool attaches no logic to it. A concept created in the app starts as `draft`.

## API

All routes live under `/api/projects/<project id>`. An error has the form `{ "error": "text" }`. `POST` and `PATCH` require `Content-Type: application/json`.

| Method and route | Body | Response |
| --- | --- | --- |
| `POST /concepts` | `{ name, features, color?, group?, summary? }` | `201 { id }`; the `id` is a slug of the name, a taken one gets the suffix `-2`, `-3` |
| `PATCH /concepts/<id>` | any of `name`, `status`, `color`, `group`, `summary`, `features` | `200 { id }`; changes only the given keys |
| `DELETE /concepts/<id>` | none | `200 { id }` |
| `GET /concepts/<id>/brief?features=a,b,c` | none | `200 { text }`; `features` narrows the brief to the given switches of the concept, without it the brief covers all of them |

Error codes: `400` when the name is missing, the status is not on the list, an id in `features` is not a switch or the project has no valid `switches.yaml` (applies to `POST` and to `PATCH` with the `features` key); `404` when the project or the concept does not exist. In `PATCH` an empty text in `color`, `group` or `summary` removes the key from the file. In `GET .../brief` ids outside the concept are ignored.

Code: `src/server/project-fs/concept-files.ts` (`createConcept`, `updateConcept`, `deleteConcept`), `src/server/api/concept-handlers.ts`.

## CLI

```
node bin/blueprint.mjs concept <project dir>                          # list: id, status, switch count, name (tab separated)
node bin/blueprint.mjs concept <project dir> <concept id>             # brief of all switches of the concept
node bin/blueprint.mjs concept <project dir> <id> --features a,b,c    # brief of the given ones only
node bin/blueprint.mjs concept <project dir> <id> --selected          # brief of the ones the user has switched on in the app
```

`--selected` reads `switches` and `defaultsRev` from `ui/state.json` and rebuilds the state with `engine.restore`, so a switch without a saved value counts by its default. Hiding a concept (`conceptsOff`) does not matter here: the ticks count. This is how an agent learns what the user has ticked in the app. The brief is printed whole, without the `--budget` limit. Exit code 1 with a message on stderr: unknown concept, an id in `--features` outside the concept, `--features` together with `--selected`, unknown flag.

## Brief

The brief is deterministic Markdown in English, meant to be pasted into a coding agent (`buildConceptBrief({ bundle, files, concept, featureIds })` in `@core/concepts`). The API and the CLI give the same text.

1. `# Concept: <name> (<id>)`, a line with the status, project name and id (and `group` when set), then the `summary`.
2. `## How to use this brief`: the map lives in the project directory, start with `INDEX.md`, an address `kind/id` is the file `entities/<kind>/<id>.md`, the `card` command prints one entity with its relations.
3. `## Scope: N of M features selected` and a section for each selected switch in the order of the concept file: the heading `### <name> (kind/id)`, the bullets `Cost` (when the cost is not empty), `Requires` (when it requires anything), `Open questions` (the count), the non-empty impact groups with their lines and target addresses, and at the end the whole switch file in a code block (or a note that the file is missing).
4. `## Not selected (K)`: the remaining switches of the concept, one line each with name and address, no content. The section is absent when everything is selected.
5. `## Files to read`: a list without repeats: the files of the selected switches and the files of the entities that the impact lines point at. Entities without their own file (embedded in a switch) are skipped.

The brief inlines only the files of the selected switches. The agent reads the rest from the file list.
