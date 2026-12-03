# Promotion and divergence

## Why promote

A planned element often exists only through a feature (a switch): an overlay in the switch file adds it, or a presence condition (`when: <feature>`) shows it only while the feature is on. When the concept is hidden in the app, those elements disappear. Once the code has them, they must become part of the baseline so they stay on the map whatever is switched, and keep a link back to the plan.

The link is the common key `plannedBy: <concept>/<stage>` (or `<concept>/<feature>` when the concept has no stages). It works on an entity and on any nested object, like `state`. `check` reports a value that is not text (`planned-by-type`, error) and one that names no concept of the project, or no stage or feature of that concept (`planned-by-unknown`, warning).

## Steps per case

Field names below (`when`, the overlay `source`, `list`) come from the project: `conditions` in `project.yaml` and `overlays` in `switches.yaml`.

| The element is | Promote it |
| --- | --- |
| an entity or item with `when: <feature>` | delete the `when` key; add `state: built`, `evidence`, `plannedBy` |
| an entity or item with `unless: <feature>` (it disappears with the feature) | when the code removed it, delete the entity or item |
| an embedded entity in the `source` list of an `add` overlay | create `entities/<kind>/<id>.md` with the same id and data, add the id to `_order.yaml`, add `state: built`, `evidence`, `plannedBy`, and delete the embedded entity from the switch file in the same step (otherwise `duplicate-id`) |
| an embedded entity of a `merge` overlay (it appends to an existing entity) | append its list items to the lists of the baseline entity, each with `state: built`, `evidence`, `plannedBy`; delete it from the switch file |
| items in the map of an `extend` overlay (`<entity id>: [items]`) | append the items to the list `list` of that entity; object items get `state: built`, `evidence`, `plannedBy`; delete them from the map in the switch file (and the key when its list is empty) |
| values in the map of a `remove` overlay | when the code removed them, delete the matching items from the baseline list and delete the values from the switch file |

Items that are plain texts (a list of strings) cannot carry keys: append the text, add an evidence entry with a `note` naming the item to the owning entity, and a free note `Planned by <concept>/<stage>: <item>.`

After promoting:

- `requil impact <project> <feature>` shows what the feature still brings. When nothing planned is left and every element is built, the feature can be reported as built (and, when the project keeps `state` on switches, get `state: built` with evidence).
- The switch stays in the concept: the concept still describes the scope that was decided. Do not delete switches unless the person asks.
- `requil check <project>`: 0 errors, no `duplicate-id`, no `ref-item-missing` caused by the move.
- Hide the concept in the app (or think through `conceptsOff`): the promoted elements must still be on the map.

## Divergence

The map follows the code, never the plan.

**Small difference** (a name, an extra or missing column, another route path, an endpoint with another verb): fix the entity to match the code, keep `plannedBy`, and add a short free note: `Built differently than planned in checkout/payment: the route is /pay, not /checkout/pay.` No question to the person is needed.

**Large difference** (a feature split, merged or dropped; another data model; something a later stage builds on changed): stop marking that part as built and write a proposal before touching the concept:

```text
Divergence in concept checkout:
- checkout/payment, feature pay: planned a pay action on the cart screen; the code adds a separate screen payment (web: src/payment/page.tsx).
- Affected later: checkout/after, feature receipt expects the pay action on the cart.
Proposal:
1. Stage payment: replace pay with a new feature pay-screen that adds screen payment.
2. Stage after: receipt requires pay-screen instead of pay.
```

Apply the edits to `stages` in `concepts/<id>.yaml` and to the switch files only after the person agrees. Then map what was built as usual.

## Roll-up

- A feature is built when every element it planned is built (promoted or already baseline with evidence).
- A stage is done when all its features are built; a concept when all its stages (or features) are.
- `status: done` on a concept: only after the person confirms. `in-progress` is a fair status while some stages are done.
- A branch name, a commit message or a closed ticket is never evidence. Evidence is a file, an endpoint or a commit you have read in a tracked repository.
