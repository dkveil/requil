# User flows

User journeys broken into steps. The same steps show as a tree (each step under its parent) and as a board where compact step cards are linked by their transitions.

## What it adds

- Kind `step`: `name`, `summary`, `actor`, `parent` (the flow or step it belongs to), `next` (transitions with a `label`) and a Notes section.
- View `flows`: a tree that follows `parent`.
- View `flow-board`: a board that draws every step with the HTML card template `cards/step.html` and an edge for every transition.
- Card template `cards/step.html`: the name, a short summary and the outgoing transitions.
- Six sample steps of a checkout flow (only with samples on).

## How to use it

Create a root step for each flow (no `parent`), then its steps with `parent` set to the root. List the transitions in `next`. Change the look of the board cards by editing `cards/step.html` in the project (the template language is in `docs/specs/views/graph.md`).

## Install

```
requil pack add <project dir> user-flows --samples
```
