# The `tree` view in short

Full description: `docs/specs/views/tree.md`. Schema: `src/core/views/tree-view.schema.ts`.

## Minimum

```yaml
id: tree
name: Tree
type: tree
kind: node
children: children
title: "{name}"
```

Required: the kind (`kind` or `kinds`), the hierarchy source (`children` or `parent`, exactly one) and `title`.

## Most common keys

| Key | Meaning |
| --- | --- |
| `kinds` | a list of kinds; an entry is a name or `{ kind, title, text, caption, index }` |
| `text`, `caption`, `heading`, `edgeLabel` | templates of the card, the caption, the root heading, the edge label |
| `variant` | `{ field, diamond }`: the node shape according to an `enum` field |
| `anchors` | `{ field, goto, aliases, draw }`: anchors, jumps and their variants from a switch; `draw: link` turns joined paths on by default |
| `scope` | `{ field }`: a boolean field that marks where a focus area ends |
| `group` | a group (for example a lane) with a color and a name |
| `screen` | a mockup: `field`, `renderer` from a plugin, `title` |
| `notes`, `chips`, `effects`, `touches` | lists under the node |
| `labels`, `home`, `compact`, `full`, `index`, `viewport`, `defaults` | texts, canvas, layout constants, index, initial state |

## Joined paths and scopes

- Joined paths: with `anchors.goto` set, the index has a "Join paths" toggle. On, a transition node becomes an edge from its parent to the real target (aliases follow their switch), columns follow the rank (longest path over tree and link edges, back links dashed), and the node panel lists "Leads to" and "Reached from". `anchors.draw: link` makes it the default; `defaults.joinPaths` overrides that; the saved toggle wins over both.
- Scopes: `scope: { field: <boolean field> }`. A click on an index entry lights its subtree down to the first descendant whose field is `true`; that node stays lit as the exit. The focused row has a "Whole branch" button. The index shows scope starts as sections, and an entity row has a flag button that sets or clears the field. Add the field to the kind as `{ type: boolean, export: false }` when the project has a JSON export that must keep its shape.
- Building the paths in the app: the row menu and the node panel add a step below or after a node, or a transition to an existing screen (the target gets an anchor when it has none); "Add a new path" at the bottom of the index adds a root. Each is one validated write (`POST tree-steps`), the same as `requil entity new --under <kind/id> [--after <kind/id>]`.
- Temporary areas: `temporary: true` or `temporary: <concept>/<stage>` on a step draws a dashed outline around it and the steps under it, with a chip on the first one ("Temporary, until <stage>"); the map after that stage leaves them out. Set it in the plan dialog ("Temporary" with an "until" stage) or with the "Temporary" item of the row menu.
- Plans on the paths: "Plan this area…" in the row menu writes `plannedBy: <concept>/<stage>` on the entry (the dialog picks a concept and a stage, or a new one); the branch follows it and nested areas with their own plan keep theirs. "Also make this area switchable" in the same dialog gives the area its own switch instead, only for areas the concept must hide in every view. The map after a stage and hidden concepts remove `plannedBy` areas from the tree too.
- New labels: `joinPaths`, `leadsTo`, `reachedFrom`, `wholeBranch`, `scopeStart`, `planArea`, `rowMenu`, `built`, `dimUnbuilt`, `onlyBuilt`, `planMarks`, `plansLegend`, `noStage`, `planStages`, `planHint`, `stage`, `notPlanned`, `changePlan`, `planFocused`, `addBelow`, `addAfter`, `addTransition`, `addPath`, `deleteStep`, `temporary`, `temporaryUntil` (with `{stage}` for the stage name), `temporaryLegend`, `onlyBuiltLocked`, `builtHint`, `builtPrompt`, `builtPromptHint`, `copied`, `stageActions`, `lifted`, `addStagesTab`, and the dialog groups `planDialog.*`, `stepDialog.*`, `transitionDialog.*` (keys and placeholders: `docs/specs/views/tree.md`, `labels`). Translate them in projects with non-English texts; the quotes are part of the text.

## The hierarchy and the index for agents

The view and the index (`index/tree.tsv`, `requil path`, `requil subtree`) compute the hierarchy independently. The index sees `children` fields and `ref` fields with `parent: true` in the kind definition. When the view uses `parent: <field>`, also set `parent: true` on that field in `kinds/<kind>.yaml`, so that an agent sees the same tree.

Working examples: `templates/packs/user-flows/views/flows.yaml` (a tree with anchors from a parent reference, joined paths and a scope), `templates/projects/product/views/plan.yaml` (several kinds, the parent through a `ref`), `examples/views/tree.yaml`.
