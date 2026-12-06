# The `stages` view: the documentation of the stages

A calm document page that keeps the documentation of the stages of every concept: what each stage is for, its notes, what it covers on the paths and how far it is built. It works with zero configuration. Code: `requil/src/features/stages-view/` (configuration schema: `requil/src/core/views/stages-view.schema.ts`).

## Example

```yaml
id: stages
name: Stages
type: stages
```

That is the whole starter ("Stages" in the add view menu, available once the project has a concept). A narrower page:

```yaml
id: lending-stages
name: Lending stages
type: stages
concepts: [lending]
```

## Keys

| Key | Default | Meaning |
| --- | --- | --- |
| `concepts` | every concept | The concept ids to show, in project order. |
| `labels` | English texts | The texts of the page, each key optional (`requil/src/core/views/stages-view.schema.ts`): `concept`, `status.draft`, `status.accepted`, `status.in-progress`, `status.done` (the kicker), `stagesOne`, `stagesMany` (`{count}`), `planStages`, `noStages`, `noConcepts`, `summary`, `addSummary`, `notes`, `addNotes`, `notesHint`, `edit`, `editLabel` (`{field}`), `cancel`, `save`, `saving`, `copyAddress`, `copied`, `built` and `builtHint` (`{built}`, `{total}`), `noSteps`, `done`, `startsOne`, `startsMany`, `endsOne`, `endsMany` (`{count}`), `scope`, `nothingPlanned`, `plannedAreas`, `switches`, `temporaryAreas`, `relatedDocuments`, `stepsOne`, `stepsMany` (`{count}`, `{built}`), `openArea`, `showInPanel`, `stopGapUntil` (`{stage}`), `stopGapOpen`, `removedHere`, `showAll` (`{count}`), `showFewer`, `copyBrief`, `preparing`, `builtPrompt`, `builtPromptHint`, `showMapAfter`. The name of the unplanned part and the highlight toggle come from the map panel texts (`switches.map.notPlanned`, `switches.map.highlight`, [../details.md](../details.md)). |

`check` validates the keys (`view-config`), `labels` included, and, with the project at hand, that every value of `concepts` is a concept of the project.

## Content

Per concept (in the order of the concepts): a kicker with the concept status and the number of stages, the concept name, its `summary` and a "Plan stages…" button that opens the stage plan dialog of the concepts feature. A concept without stages shows one line and that button.

Then every stage in order of work as a section:

- The number in the concept color, the name, and the address `<concept>/<stage>` as a button that copies it.
- A status line: `built/total` planned steps across the tree views of the project (the same `countPlans` source as the concepts panel and the tree legend, [../concepts.md](../concepts.md)), "Done" when every step is built, and how many temporary areas start and end in the stage.
- The `summary`, edited in place ("Add a summary" when empty; Enter saves, Escape cancels).
- The `notes`: Markdown rendered with the renderer of the details panel and the entity page (`MarkdownText`, wikilinks open the entity page), edited in place with the text control of the edit form (`LinkTextControl`, with `[[` link autocomplete; Ctrl+Enter saves, Escape cancels). Both go through the concept `PATCH` with the whole `stages` list, and the server edits the file through the YAML document model: comments and key order stay, `notes` is written as a literal block between `summary` and `features`.
- Scope, derived from the files and never typed: the planned areas that start in the stage (label, step count, built count; a click opens the first tree view that draws the kind, focused on that entry, with the concept shown and no stage chosen), the switches of the stage (a click reveals the stage in the concepts panel), the temporary areas ("built as a stop gap, leaves in <stage>" and "removed in this stage", a click opens the entity page) and the related documents (entities other than the steps of the tree views that link to the stage or its switches, the same index edges as the brief; a click opens the entity page). A group longer than ten items shows eight and "Show all".
- Actions: a highlight toggle (`switches.map.highlight`, `aria-pressed`) that lights the stage in the whole app ([../concepts.md](../concepts.md), "Highlighting stages across the app"; the unplanned part has it too, alone), "Copy brief for agent" (the stage brief), "Copy prompt: mark as built after merge" ([../mapping.md](../mapping.md)) and "Show the map after this stage" (shows the concept, chooses the stage in `conceptStages` and opens the first tree view).

A lit stage has an accent bar in the concept color on its left (`data-bp-lit`).

After the stages, "Not planned" (the map panel text `switches.map.notPlanned`, [../details.md](../details.md)): the planned areas of the concept in no stage and its switches in no stage.

The page has a maximum line width, scrolls on its own, follows the light and the dark scheme of the minimal theme and is keyboard reachable (every action is a button, edit buttons show on hover and on focus).

## Starters

- "Stages" in the add view menu (disabled with "Needs a concept first." in a project without concepts).
- When a project has a concept with stages and no `stages` view, the "Plan" section of a tree legend (`labels.addStagesTab`) and the stage plan dialog offer one quiet link "Add a Stages tab"; it creates `views/stages.yaml` and opens it. Nothing is created without that click.

## Test

`npm run test:flow-graph` (`tests/flow-graph/stages-checks.mjs`): the starter in the add view menu, the legend link creating and opening the tab, the stages in order, the summary and the notes edited in place and read back from the concept file (comment kept, literal block, Markdown rendered), the stage brief with the notes, an area opening the tree focused on it, and "Show the map after this stage". `npm run test:concepts`: the notes write and read back, the type check and the view configuration check.
