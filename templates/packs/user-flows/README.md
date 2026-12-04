# User flows

User journeys broken into steps. The same steps show as a tree (each step under its parent) and as a board where compact step cards are linked by their transitions.

## What it adds

- Kind `step`: `name`, `summary`, `actor`, `parent` (the flow or step it belongs to), `label` (the edge from the parent), `goto` (makes the step a transition to another step), `scope` (starts its own area for the focus), `figma` (a link to the design frame, shown as a Figma icon on the cards), `next` (transitions with a `label`) and a Notes section.
- View `flows`: a tree that follows `parent`, with joined paths on (a `goto` step is drawn as an edge to its target, so every path into a step converges on it) and scope boundaries from `scope`.
- View `flow-board`: a board that draws every step with the HTML card template `cards/step.html` and an edge for every transition.
- Card template `cards/step.html`: the name, a short summary and the outgoing transitions.
- Seven sample steps of a checkout flow (only with samples on): `pay` starts its own scope and `retry-payment` leads back to it.

## How to use it

Create a root step for each flow (no `parent`), then its steps with `parent` set to the root. List the transitions in `next`. In the tree, add a step with `goto: <step>` where a path continues at a step that already exists; mark the start of a separate area (for example payment) with `scope: true`, or with the flag button in the tree index. Change the look of the board cards by editing `cards/step.html` in the project (the template language is in `docs/specs/views/graph.md`).

## Install

```
requil pack add <project dir> user-flows --samples
```
