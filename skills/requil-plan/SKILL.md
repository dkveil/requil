---
name: requil-plan
description: Plans the work on a concept of a Requil project in stages (sprints) together with the person. Splits the concept's features into ordered stages in concepts/<id>.yaml, moves features between stages, plans areas of a tree with plannedBy (requil concept area), marks stop gap screens as temporary, lists the plan, prints the stage brief for a coding agent, hands a stage over and later has it marked as built, and shows where the person reviews the plan in the app (the Stages tab, the map after a stage, stage highlighting). Use for "plan the stages", "split into stages", "split the concept into sprints", "what goes into stage 2", "move this feature to stage 1", "plan this branch into stage 2", "prepare the brief for stage 1", "hand stage 1 to the coding agent", "continue planning the project". Not for marking code as built after a merge (requil-map-code) or for other entity edits (requil-edit).
---

# requil-plan: stages of a concept

`requil` = `sh <skill>/scripts/requil.sh`, where `<skill>` is the folder of this `SKILL.md`: the launcher finds the tool and runs `node <tool>/bin/requil.mjs` with the same arguments. Run it from the project directory with `.`. Exit code 3 means no tool was found: run `sh <skill>/scripts/requil.sh doctor .` and follow what it prints.

A concept (`concepts/<id>.yaml`) is a named set of switches (features) with a `status`: `draft`, `accepted`, `in-progress`, `done`. Its stages are the plan of work: which features, and which areas of the trees, are built first. Changing other entities: skill `requil-edit`. Marking what got built: skill `requil-map-code`. Specification: `docs/specs/concepts.md` in the Requil repository.

## Read the plan first

```
requil concept .
requil concept . <concept> --stages
requil concept . <concept>
```

1. The first prints one line per concept: id, status, feature count, stage count, name.
2. The second prints one line per stage in order of work: address (`<concept>/<stage>`), feature count, name; or `No stages yet.` when the concept has none.
3. The third is the brief of the whole concept: every feature with its cost, `requires`, impact and file, the plan (`## Plan: N stages in order of work`, with `- Not planned:` for features in no stage), the planned and temporary areas and the related documents.

Plan a concept with status `accepted` or `in-progress`. A `draft` is still being decided: ask the person before you plan it.

## Stages in `concepts/<id>.yaml`

An optional `stages` list after `features`, in order of work:

```yaml
stages:
  - id: basics
    name: Basics
    summary: What this stage delivers.
    notes: |
      Goals, decisions and open questions of the stage, in Markdown.
    features: [search, loans]
  - id: reminders
    name: Reminders
    features: [reminders]
```

- A stage `id` is path safe (letters, digits, `-`, `_`, `.`) and unique in its concept; its address is `<concept id>/<stage id>`. `summary` and `notes` are optional; `notes` is a literal block (`notes: |`) after `summary`, and the stage brief includes it. Keep both when you rewrite the list.
- Every stage feature must be in the concept's `features`, and a feature goes into at most one stage. Features in no stage are simply not planned yet.
- Move a feature: delete its id from the `features` of one stage and add it to another. Take it out of every stage to unplan it.
- Dependency order: when a feature in a stage `requires` another feature of the same concept, that feature must be in the same or an earlier stage.
- Do not invent stages. Propose the split (stages, their order, the features of each and why), agree it with the person, write the list with Edit, then `requil check .` until it reports no stage errors.

| Code | Level | Fix |
| --- | --- | --- |
| `concept-stage-id-invalid` | error | a stage id that is not path safe: rename it |
| `concept-stage-duplicate` | error | two stages with one id: rename one |
| `concept-stage-feature-foreign` | error | a stage lists a feature that is not in the concept's `features`: add it there or remove it from the stage |
| `concept-stage-feature-twice` | error | a feature in two stages: keep it in one |
| `concept-stage-order` | error | a feature requires a feature of a later stage: move one of them |
| `concept-stage-unplanned-dependency` | warning | a planned feature requires a feature in no stage: plan that one too, in the same or an earlier stage |
| `concept-stage-tree-order` | warning | an area sits in an earlier stage than the switch area it hangs under (step 5 below) |

## Plan areas of a tree

Splitting the paths of a tree into stages, together with the person:

1. Propose areas from the tree: `requil subtree . <kind/id>` shows a branch; an area is a step with the steps under it, up to the steps that have a plan of their own. Agree the areas and their order of work with the person.
2. Plan each area with `plannedBy` first: `requil concept area . <kind/id> --stage <stage id>` (or `--new-stage <name>`; `--concept <id>` or `--name <new concept>` when the project has more than one concept or none). It writes `plannedBy: <concept>/<stage>` on the first step; the steps below follow, and a nested area with its own plan keeps it. A stage may have no features. Run it with `--dry-run` first and show the plan. `--remove` clears a step's own plan.
3. Only when an area must be switchable (the concept should show or hide it in every view, not just in trees) add `--switch`: the area then gets a switch entity as the condition of its first step, and a new switch needs the required fields of its kind (`--set key=value`). The dry run shows the switch created or reused and the switches that join or move. There is no undo.
4. A stop gap (a screen built for one stage and removed or replaced later) gets `temporary`: `requil entity set . <kind/id> --set temporary=<concept>/<stage>` (the stage in which it leaves) or `--set temporary=true` while that is not decided. It applies to the step and the steps under it; the map after that stage no longer shows it, and the stage briefs say when to build and when to remove it.
5. An area may sit in an earlier stage than a `plannedBy` area it hangs under (for example a screen that stage 1 reaches through a temporary screen and a link, while its tree parent, a later menu, comes later): the map after the earlier stage lifts it to a root of its own. Under a switch area this does not work, the switch hides the whole branch: order those stages so that the child is not earlier (`concept-stage-tree-order`).
6. Run `requil check .` until it reports no stage errors and no `concept-stage-tree-order`.

## The stage brief and the hand-over

```
requil concept . <concept> --stage <stage id>
requil concept . <concept> --stage <stage id> --features <a,b>
requil refs . @stage/<concept>/<stage id> --in
```

The first prints the brief of one stage for a coding agent: the position of the stage in the plan, its summary and notes, the scope (every feature of the stage with its impact and file), the planned areas, the temporary areas that start or end in it, the related documents and the files to read. The second narrows it to some features of the stage. The third lists everything that points at the stage (documents, milestones).

Handing a stage over:

1. Read the brief yourself and check it with the person: a missing summary, open questions in the notes, a feature that belongs elsewhere. Fix the plan first.
2. Give the brief to the coding agent as it is printed (in the app: "Copy brief for agent" in the stage menu). Set the concept to `status: in-progress` with Edit when the person says the work has started.
3. After the work is merged, the stage is marked as built: the person copies "Copy prompt: mark as built after merge" from the stage menu, or asks "mark stage 1 as built". Follow "Marking a stage as built after merge" in the skill `requil-map-code`: `map-brief`, `state: built` with evidence only for what is in the code, the rest listed in the report.
4. A stage is done when all its planned steps and features are built. Set `status: done` on the concept only when the person confirms.

## The person reviews the plan in the app

Run `npm run dev` in the tool directory (`doctor` prints it) and open `http://127.0.0.1:4310/?project=<project id>`.

- The Stages tab (a `stages` view): every concept with its stages in order, the summary and notes edited in place, `built/total` planned steps, the temporary areas, and "Plan stages…", the dialog that moves features between stages. A project without the tab gets it from that dialog ("Add a Stages tab"), or from `views/stages.yaml` with `id: stages`, `name: Stages`, `type: stages` and `stages` in the `views` list of `project.yaml`.
- The map after a stage: "Map after stage" in the map panel (`All stages`, then `1. <stage name>` and so on) shows the product as it would be after that stage. Later stages and the unplanned part leave every view; the ticks are kept.
- Stage highlighting: the toggle on a stage head (the map panel, the stage rows of a tree legend, the Stages tab) lights the stage in every view and dims the rest; the lit stages show as chips in the top bar.
- The stage menu: "Copy brief for agent", "Copy prompt: mark as built after merge", "Copy address".

Tell the person which of these to open after you change the plan, for example "open the Stages tab and choose Map after stage 1".

## Rules

- Change only the plan that was asked. Never edit `ui/` (the ticks, the chosen stage, the lit stages live there), `INDEX.md`, `FORMAT.md` or `index/`.
- The stage plan is the person's decision: propose, agree, then write.
- A concept, its stages and the areas are planning, not code: nothing here sets `state: built`.
- The tracked examples have no concept with stages. Practise on a copy of a project in a temporary directory.
