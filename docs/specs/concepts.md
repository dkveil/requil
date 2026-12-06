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
| `notes` | no | Longer Markdown text, the documentation of the stage (goals, decisions, open questions). Shown and edited in the `stages` view ([views/stages.md](views/stages.md)) and included in the stage brief. A value that is not text is `concept-invalid`. |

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
| `concept-stage-tree-order` | warning | An area of a tree sits in an earlier stage than a switch area it hangs under, and both belong to the same concept (`checkAreaOrder` in `@core/concepts`). An area here is an entity with a plan of its own: a presence condition (`conditions.when`) that is a switch of a concept, or a `plannedBy` that points at the concept; the switch areas it hangs under are its ancestors, through the `children` field of its kind, whose own plan is a switch. A parent area in no stage counts as later than every stage. Because a tree reaches children only through visible parents and the masked switch turns the parent off, showing the map after the earlier stage would hide the child area together with its parent. An area under a later `plannedBy` area gives no finding: the tree lifts it to a root of its own ([views/tree.md](views/tree.md)). The finding names the entity (`kind`, `id`) and the concept file. |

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

## Current state: what is built

"Current state" means what exists in the code, the main branch. A project **tracks built state** when any entity or nested item carries the common field `state` ([format.md](format.md)), or any concept has stages. The rule is one pure function, `builtStateOf(bundle)` in `@core/concepts`: it returns `{ tracks, built }`, where `built` counts the entities and nested items with `state: built`.

The concepts panel starts with the row "Current state" and its button "Only":

- In a project that does not track built state, "Only" hides every concept (all ids go into `conceptsOff`) and shows them all again, as a shortcut for the switches of the concepts.
- In a project that tracks built state, the row shows a quiet count (`12 built`, or `nothing built yet`). "Only" hides every concept and sets `currentOnly: true` in `ui/state.json`; every `tree` view then shows only what is built, through the same `onlyBuilt` input of its model as the view toggle "Only what is built" (that toggle shows as on and locked while "Only" is on). In that mode the tree ignores the chosen stages and the hidden concepts for `plannedBy` areas, and keeps a built node and the path to it even when a hidden concept's switch would turn it off: "Only" wins over "Map after" while it is on. Pressing "Only" again shows the concepts and clears the flag; showing any concept clears it too.
- When nothing is built yet, "Only" is disabled (`aria-disabled`) and its tooltip says why and what to do: after a merge, ask the agent to map the code, so the parts it finds get `state: built` with evidence ([mapping.md](mapping.md)).

Counting is one source: `countPlans` over the nodes of every `tree` view of the project (`projectPlanCounts(bundle)` in `@core/views`, the entities of the kinds the tree views draw, with the plan of their nearest planned ancestor through `children` fields or parent references; `projectPlanNodes` and `stageAreas` give the same nodes grouped by area). The legend of a tree counts the nodes of that tree with the same `countPlans`. In the concepts panel a stage with planned nodes shows a quiet check with `built/total` next to its feature count; it turns green and reads "Done" in its tooltip when every node is built.

### Getting things built without hand editing

- "Copy prompt: mark as built after merge" in the stage menu of the concepts panel and in the menu of a stage row of the tree legend: a deterministic English prompt for a coding agent (`buildBuiltPrompt({ bundle, concept, stage })` in `@core/mapping`). It names the stage address, lists the planned areas of the stage with every step under them (built ones marked `[built]`), the switches of the stage and its temporary areas, and tells the agent to read `map-brief`, to look for every step that is not built in the code, to set `state: built` with `evidence` through `entity set` (`--set state=built --set "evidence={ repo: web, file: src/x.tsx }"`) only for what it finds, to leave the rest untouched and list it, to follow the promotion and divergence rules of the skill `requil-map-code`, and to finish with `check`.
- "Built" in the row menu of a tree index: a checkable item that sets `state: built` on that one entity or removes the `state` key. It writes no evidence, so `check` keeps its warning `state-without-evidence` until an agent adds it; the tooltip says so.

## The map after a stage

A concept with stages can show the product as it would be after one of its stages. `ui/state.json` has the map `conceptStages` (concept id to stage id), passed as the last argument: `maskSwitchState(engine, state, concepts, conceptsOff, conceptStages)`.

- Features of that concept in later stages and its features in no stage are treated as off, with the same `requires` cascade and the same exception for choice options as hidden concepts.
- Features of the chosen stage and of earlier stages keep the user's ticks.
- A stage id that no longer exists is ignored. A hidden concept stays fully hidden.
- Without a choice the result is the same as before; with nothing hidden and nothing chosen the function returns the same state object.

The mask works through switches. A `tree` view applies the same two choices to areas planned with `plannedBy` (own or inherited): such a node leaves the diagram and the index when its concept is hidden, or when a stage of its concept is chosen and the node is in a later stage or in no stage. A planned area below a node removed this way that is still on the map (an earlier stage, for example reached through a link) is lifted to a root of its own. Areas planned through a switch keep the switch behavior, and the legend counts keep covering the whole tree ([views/tree.md](views/tree.md)).

## Highlighting stages across the app

Any number of stages can be lit at once, so that every view shows what belongs to them and dims the rest. `ui/state.json` has the list `litStages` with stage part addresses: `<concept>/<stage>` (as `stageAddress` gives it) or `<concept>/:not-planned` for the part of a concept in no stage. Addresses of stages that no longer exist are dropped when the state is loaded and when the project reloads. Lighting is independent of the map after a stage (which hides), of hidden concepts and of the built toggles.

Membership is one pure rule in `@core/concepts` (`createStageHighlight(concepts, addresses)` and `createMemberReader(bundle, highlight)`). An item belongs to a lit stage when:

1. its resolved plan is that stage: the nearest own plan of the item or its ancestors, a switch condition of a concept or a `plannedBy`, as the plan resolver computes it for the nodes of a tree ("Plans and built state on the paths"); or
2. it depends on a feature assigned to that stage: its presence condition or the condition of any item nested in it (`featuresIn`), or the switch that adds it or its items (the same origin the hover highlight of a feature row uses).

The unplanned part of a concept means: planned for the concept with no stage (`plannedBy: <concept>`, or a switch of the concept in no stage), or depending on a feature of the concept that is in no stage.

While a feature row of the map panel is hovered, the hover highlight wins: the views light the elements of that switch as before and the lit stages pause. Otherwise every view applies the lit stages: members keep full strength and get a thin accent in their concept color, the rest is dimmed with the same opacity as the focus dimming of a tree (`--m-dim-opacity`, brighter on hover), and the elements that depend on a lit feature get the hover highlight background.

- Tree views: nodes, full cards, edges and attachments (`data-bp-stage-lit`, `data-bp-stage-dim`), index rows (an accent bar on the left of a member row, muted text otherwise) and the plan chips with their rows ([views/tree.md](views/tree.md)).
- Graph views: cards (an outline in the concept color, or dimmed), fields and notes added by a lit feature, and edges: an edge added by a lit feature is lit, an edge with an end outside the members is dimmed ([views/graph.md](views/graph.md)).
- List and kanban views: rows and cards by the plan and conditions of the entity and the switch that adds it or its items.
- Doc views: cards and steps by the plan and conditions of the item and its parents in the template scope.
- The `stages` view: the section of a lit stage gets an accent bar in the concept color ([views/stages.md](views/stages.md)).

Controls, all driving the same list:

- The map panel: a toggle on every stage head, the unplanned part included (`aria-pressed`, tooltip `switches.map.highlight`); pressing it again unlights. A lit stage gets a halo around its badge.
- The tree legend: each stage row of the Plan section has the same toggle (shown on hover and while pressed) and its name in bold while lit.
- The `stages` view: a `switches.map.highlight` toggle among the actions of each stage and of the unplanned part.
- The top bar: while anything is lit, a group of chips after the view tabs (`#bp-lit-stages`, the label `switches.map.lit`), one chip per lit stage in its concept color with a remove button (`switches.map.unlight`), and `switches.map.clear` when more than one is lit. The tabs do not move.
- The command palette: `<highlight>: <stage>` for every stage part of every concept with stages (shown as `lit` while lit; Enter toggles), and `switches.map.clear` while anything is lit.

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

`stages` in `PATCH` is the whole list `[{ id, name, features, summary?, notes? }]` in order of work; a stage entry without `summary` or `notes` removes that key, so clients send the stages they read back whole. It is rejected with `400` when an id is empty, not path safe or repeated, a name is empty, a feature is not in the concept (after the same patch's `features`, when given) or a feature is in two stages. The check of the dependency order is not a write rule: it is a finding of `check`, and the app blocks saving on it.

Error codes: `400` when the name is missing, the status is not on the list, an id in `features` is not a switch or the project has no valid `switches.yaml` (applies to `POST` and to `PATCH` with the `features` key), or `stages` breaks a rule above; `404` when the project, the concept or the stage of `GET .../brief?stage=` does not exist. In `PATCH` an empty text in `color`, `group` or `summary` removes the key from the file. In `GET .../brief` ids outside the concept are ignored.

Code: `src/server/project-fs/concept-files.ts` (`createConcept`, `updateConcept`, `deleteConcept`), `src/server/api/concept-handlers.ts`.

## Planning an area of a tree

There are two ways to plan an area of a tree (a node and its subtree) into a concept and a stage. Both are offered by the same dialog of the `tree` view ("Plan this area…" in the row menu of the index, [views/tree.md](views/tree.md)) and by `requil concept area`.

- `plannedBy` (the default): the first step of the area gets the common field `plannedBy: <concept>/<stage>`, or `<concept>` for "in the concept, no stage yet". Nothing else changes: no switch, no condition, and a stage may keep an empty `features` list. The plan resolver below reads it on the node or its nearest ancestor, so the whole branch follows, and a nested area with a plan of its own keeps it.
- A switch: the area gets a switch entity, set as the condition of its first step, and the switch joins the concept. Only then can the concept show or hide the area in every view, not just in trees, so this is for areas that must be switchable.

### Planning with `plannedBy`

`POST /api/projects/<id>/area-plan` with the body:

| Key | Meaning |
| --- | --- |
| `entry` | `{ kind, id }` of the first step of the area. It must be an entity with a file. |
| `name` | Optional label of the area, the name of a new concept when `conceptName` is blank. |
| `concept` | Optional id of an existing concept. |
| `conceptName` | Optional name of a new concept. Not together with `concept`. A new concept needs a valid `switches.yaml`. |
| `stage` | Optional id of an existing stage of the target concept. |
| `newStage` | Optional name of a new stage appended at the end of the target concept, with no features. Not together with `stage`. |
| `remove` | `true` clears the own `plannedBy` of the step; the other keys are ignored. |
| `temporary` | Optional: `true` or a stage address `<concept>/<stage>` writes the common field `temporary` ([mapping.md](mapping.md)), `null` removes it; without the key it stays as it is. A stage address that does not exist is a refusal. |

The planning is a pure function, `planAreaStage(bundle, request)` in `@core/concepts` (the target part is the same `planAreaTarget` as below, with no switches), shared by the app, the route and the CLI. It returns the value to write (`plannedBy`, or `null` to clear it), the previous value, the target concept and stage (new or existing), the stages of the concept with a new stage appended, and `isChange` (false when the value stays the same and nothing is created). The server validates everything before it writes (`stageAreaStage` in `src/server/project-fs/area-stage.ts`): the plan, the concept file and the new stages, and the patch of the step as `check` would. Then it writes the concept (`createConcept`, then `updateConcept` with the stages, or `updateConcept` with the stages for a new stage of an existing concept) and the step through the entity patch path (`writeAreaStage`). The answer is `200 { conceptId, stageId, plannedBy, written }`; an unchanged value writes nothing. Refusals (`400`, nothing written): the step has no entity file, the concept or the stage does not exist, both `concept` and `conceptName` or both `stage` and `newStage` are given, the new stage name is blank, a new concept in a project without `switches.yaml`, `remove` on a step without an own `plannedBy`. A later write that fails after an earlier one is a `500` that names the files already written, as below.

### Planning with a switch

A concept holds switches, and a node of a tree belongs to a switch only through its presence condition (the field named by `conditions.when` in `project.yaml`). A branch whose steps carry no condition has no switch, so it cannot be switched with a concept until it gets one. The route below gives an area of a tree its switch and puts it into a concept, in one server operation. The app calls it when "Also make this area switchable" is open in the dialog.

`POST /api/projects/<id>/concepts-from-area` with the body:

| Key | Meaning |
| --- | --- |
| `name` | Name of the area: the name of a new switch and, without a target concept, of the new concept. |
| `entry` | `{ kind, id }` of the first step of the area. It must be an entity with a file. |
| `members` | `[{ kind, id, when? }]`: the steps of the area, the first step included. For an entity the condition is read from its file; `when` is used only for nodes without a file (added by a switch). |
| `fields` | Optional values for a new switch, for example the required fields of the switch kind that the name cannot fill. Blank values are dropped. |
| `concept` | Optional id of an existing concept to put the area into. |
| `conceptName` | Optional name of a new concept (default: `name`). Not together with `concept`. |
| `stage` | Optional id of an existing stage of the target concept. |
| `newStage` | Optional name of a new stage appended at the end of the target concept. Not together with `stage`. |

The planning is a pure function, `planAreaConcept(bundle, request)` in `@core/concepts` (the target part is `planAreaTarget`), and the app runs the same function to show its summary before anything is written. It decides:

- The area switch: the switch named by the first step's condition when it has one (nothing is created), otherwise a new switch entity of the kind from `switches.yaml`. Its id is a slug of the name (a taken id gets `-2`, `-3`), its name field and its default field come from the `fields` mapping of `switches.yaml`, the default is `true` so the map does not change, and it is appended to `_order.yaml`.
- The joining switches: the conditions already used on steps inside the area, in tree order, each once. Ids that are not switches are ignored.
- The concept: the target concept gets the area switch and the joining switches (appended after its own). Switches that belong to another concept move out of it (the one owner rule above). With a stage, those switches go into that stage and leave any other stage of the concept (a switch is in one stage only); without a stage the stages stay as they are.
- `stepCount`, the moves out of other concepts and out of other stages, for the summary.

The server then validates everything before it writes anything: the plan (a `400` with the reason), the new switch entity as `check` would (a `400` that names the missing or wrong field, for example `group: required field is missing.`), the condition on the first step (validated together with the new switch), the target concept file and the planned stages. Only then it writes, in this order, through the existing code: the switch entity and `_order.yaml` (the entity creation path), the condition on the first step (the entity patch path), and the concept (`createConcept`, or `updateConcept` with `features` and, with a stage, `stages`). The answer is `201 { id, switchId, stageId }`. If a later write fails after an earlier one succeeded, the answer is a `500` whose error names every file already written (`Already written: entities/feature/x.md, ...`) and lists them in `written`.

Refusals (`400`, nothing written): the project has no valid `switches.yaml` or no condition field; the name is empty; the first step has no entity file; its condition points at something that is not a switch; the concept or the stage does not exist; both `concept` and `conceptName`, or both `stage` and `newStage`, are given; the new stage name is blank; the new switch or the condition does not validate.

The CLI makes the same writes for agents, through the same planning and write functions (`stageAreaStage` and `writeAreaStage` for `plannedBy`, `stageAreaConcept` and `createAreaConcept` with `--switch`):

```
node bin/requil.mjs concept area <project dir> <kind/id> [--concept <id> | --name <name>] [--stage <id> | --new-stage <name>] [--remove] [--dry-run]
node bin/requil.mjs concept area <project dir> <kind/id> --switch (--concept <id> | --name <name>) [--stage <id> | --new-stage <name>] [--set key=value ...] [--dry-run]
```

- Without `--switch` the command writes `plannedBy` on the entity. `--concept` picks an existing concept and `--name` creates one; without both the only concept of the project is used (more than one is a refusal). `--stage` and `--new-stage` choose an existing stage or a new one at the end; without them the area is in the concept with no stage yet. `--remove` clears the own `plannedBy`. The area is computed from the project files (`collectEntityPlanArea` in `@core/views`): the entity and its descendants through the `children` field of its kind, stopping at descendants with a plan of their own, which keep it. `--set` without `--switch` is a refusal.
- With `--switch` the area is computed by `collectEntityArea`: the entity and its descendants, stopping at descendants that start their own scope in a `tree` view of that kind (`scope.field` set to `true`); those are the nested areas. `--name` puts the area into a new concept with that name, and names a new switch the same; `--concept` puts it into an existing concept, and a new switch is then named after the entity's title. `--set key=value` fills fields of a new switch, as in `entity new`; a dotted key (`details.today=...`) fills a field inside an object.
- `--dry-run` validates everything and prints the plan without writing: for `plannedBy` the steps in the area, the value written and the previous one, the target and the nested areas that keep their own plan; with `--switch` the steps in the area, the switch created or reused, the switches joining, those moving from other concepts and other stages, the target, and the nested areas hidden with it. Without it the command writes and prints the same lines and the written files.
- A refusal (the same as the route's) exits with 1 and the reason on stderr.

There is no undo. Deleting the concept afterwards removes only the concept file: the switch entity and the condition on the first step stay, so the area keeps its switch and can go into another concept later.

Because a tree reaches its children only through visible parents, a condition on the first step hides the whole branch, areas below it that start their own scope included. The app says so in its summary when the area has such nested areas.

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

1. `# Concept: <name> (<id>)`, with a stage followed by `, stage <n> of <count>: <stage name> (<concept id>/<stage id>)`. Then a line with the status, project name and id (and `group` when set), the concept `summary`, and with a stage its summary as `Stage: <summary>` and its notes under `## Stage notes`.
2. `## How to use this brief`: the map lives in the project directory, start with `INDEX.md`, an address `kind/id` is the file `entities/<kind>/<id>.md`, the `card` command prints one entity with its relations.
3. Only for a concept with stages, with or without a chosen stage: `## Plan: <count> stages in order of work`, one numbered line per stage `<n>. <name> (<address>): <switch names>`, the chosen stage marked `(this brief)`, and a last line `- Not planned: <names>` when some switches are in no stage.
4. `## Scope: N of M features selected` and a section for each selected switch in the order of the concept file: the heading `### <name> (kind/id)`, the bullets `Cost` (when the cost is not empty), `Requires` (when it requires anything), `Open questions` (the count), the non-empty impact groups with their lines and target addresses, and at the end the whole switch file in a code block (or a note that the file is missing).
5. `## Not selected (K)`: the remaining switches of the concept (or of the stage), one line each with name and address, no content. The section is absent when everything is selected.
6. With a stage, or for the whole concept: `## Planned areas (N)`, the entities whose own `plannedBy` puts them in the stage (or the concept), one line each with the title and address, "and the steps under it"; and `## Temporary areas (N)`, the entities with an own `temporary` whose plan (their own or their nearest ancestor's) is in the stage ("build as a stop gap, removed in <stage>", or "its end is not decided yet") and, with a stage, those whose `temporary` is that stage ("remove in this stage"). Each section is absent when empty (`areaBriefBlocks` in `@core/concepts`).
7. `## Related documents (N)`: only when there are any: the entities (not switches) that link to or reference the concept, its stages or its features (with a stage: that stage, its features and the concept), one line each with the address and the one line summary from the index, up to 30, then a line with the `refs` command for the rest.
8. `## Files to read`: a list without repeats: the files of the selected switches and the files of the entities that the impact lines point at. Entities without their own file (embedded in a switch) are skipped.

The brief inlines only the files of the selected switches. The agent reads the rest from the file list.

## Plans and built state on the paths

The `tree` view shows the plan and the built state on the nodes ([views/tree.md](views/tree.md), "Plan and built state"). The effective plan of a node is a pure function, `createPlanResolver(bundle)` in `@core/concepts`, applied to the node's data and the data of its ancestors in the tree, nearest first:

1. The node, then its ancestors nearest first: the first one with a plan of its own gives the plan. A plan of its own is the switch of its presence condition (`conditions.when`) when that switch belongs to a concept (the concept and the stage that holds the switch, `stage` empty when the switch is in no stage), or else its `plannedBy` common field ([mapping.md](mapping.md)): `<concept>/<stage>` gives that stage, `<concept>/<feature>` the stage of that feature, `<concept>` the concept alone. A value that points nowhere is ignored. So the nearest plan wins, whether it comes from a switch or from `plannedBy`.
2. Otherwise the node is baseline and has no plan.

A node whose plan comes from its own condition or its own `plannedBy` starts an area; the others inherit. `countPlans(concepts, nodes)` counts the nodes and the built nodes (common field `state: built`) per concept and stage, stages in order, then the nodes in no stage. The `concepts` panel's "Map after" choice is not repeated here: the tree only reads it to mark the stages after the chosen one in its legend.

## In the app

- The concept menu has `Plan stages…`: a dialog with the stages (add, rename, move up and down, remove) and every feature of the concept with a stage select (`Not planned` included). Problems are shown live through `checkConceptStages`; errors block saving, warnings do not. Saving sends one `PATCH` with `stages`. A new stage gets its id from its name; renaming keeps the id.
- The map panel has three levels: the concept, its stages, the groups of features. The concept head (sticky at the top of the list) shows the concept dot, the name (a long name wraps to a second line, no tooltip), and under it the status word and `On <ticked>/<total>`, plus the chip `after stage <n>` while a stage is chosen.
- A concept with stages lists its features grouped by stage in order of work, then the part `Not planned` with the features in no stage. A stage head is a container: a numbered badge in the concept color (the unplanned part a dashed neutral badge without a number), the stage name in body size and weight, and under it `On <ticked>/<total> · Built <built>/<nodes>` (the second count only when the stage has planned steps in the tree views, `Done` with a check when every one is built) and a slim progress bar of the built share. A thin rail in the concept color (dashed and neutral for the unplanned part) runs along the stage body; the group heads and the feature rows sit inside it. Every count has a tooltip, a group count also an accessible name. A concept without stages looks as before.
- A stage folds: the stage head is a button with a chevron (`aria-expanded`, `aria-controls`) that hides and shows its body. Folded stages are saved in `ui/state.json` as `foldedStages`, a list of stage part addresses (`<concept>/<stage>`, the unplanned part `<concept>/:not-planned`); a stage is expanded by default, and addresses of stages that no longer exist are dropped on load. While the list scrolls, the stage head sticks under the concept head and the open group head under the stage head.
- `Map after stage` (`All stages`, then `1. <stage name>` for each stage) stores the choice in `conceptStages`; the concept head then shows `after stage <n>`, and the stages that the choice takes off the map (the later ones and the unplanned part) are dimmed, with a tooltip. Ticks are never changed.
- Each stage head has a menu: `Copy brief for agent` (the brief of the whole stage), `Copy prompt: mark as built after merge` and `Copy address`.
- Every text the panel owns (rows, counts, the select, the status words, the menus, tooltips and accessible names) comes from `switches.map` in `details.yaml`, with English defaults ([details.md](details.md), "Map panel texts").
- The `stages` view keeps the documentation of the stages ([views/stages.md](views/stages.md)); the stage plan dialog offers "Add a Stages tab" when the project has none.
- The row "Current state" shows what is built and its "Only" button (section "Current state: what is built").
- Every stage head can light its stage in the whole app (section "Highlighting stages across the app").
