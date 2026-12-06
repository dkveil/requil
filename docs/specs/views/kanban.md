# The `kanban` view (status board)

Columns by the value of one field of one kind, with cards that move between them. It is the Jira-like part of the visual documentation: decisions by status, tasks by stage, screens by readiness. Code: `requil/src/features/kanban-view/` (configuration schema: `requil/src/core/views/kanban-view.schema.ts`), the toolbar and the row model come from the `list` view.

## Example

```yaml
id: decisions-board
name: Decisions board
type: kanban
kind: decision
field: status
card:
  title: ["{title}", "{id}"]
  fields: [owner, features]
  meta: "{date}"
filters:
  - { field: owner, label: Owner }
```

The `decision-log` pack ships this view next to its list.

## Keys

| Key | Default | Meaning |
| --- | --- | --- |
| `kind` | required | The one kind on the board. |
| `field` | `state` | The field that gives the columns: an `enum` field of the kind, or the common field `state` (columns `built`, `planned`, `concept`) when the kind does not define one with that name. |
| `columns` | every value | A subset or an order of the values. Entities with a value left out are not shown. |
| `card.title` | `["{name}", "{title}", "{id}"]` | The template of the card title. |
| `card.fields` | `[]` | Field paths shown on the card, read like the properties of the page: `enum` values and plain values as quiet tags, a `ref` (also to `@feature`, `@concept`, `@stage`) as a link, a list as several chips. |
| `card.meta` | none | A template for a small line under the title. |
| `filters` | `[]` | Quick filters, the same as in the `list` view (`field` and `label`). |
| `stateFilter` | `false` | The filter of the common field `state`. |
| `editable` | `true` | `false` turns off dragging, "Move to" and "New". |
| `common` | `{ state: state, evidence: evidence }` | The names of the common fields. |
| `labels` | shell texts | `search`, `all`, `none`, `state`, `count`, `noStatus`, `new`, `moveTo`, `empty`. |

`check` validates the keys (`view-config`) and, with the project at hand, that `kind` exists, that `field` is an `enum` field of it or the common state field, and that every value in `columns` is one of its values.

Swimlanes (rows by a second field) are not part of the view.

## Behavior

- Columns follow the order of the values in the kind definition (or `columns`). The header shows the label of the value and the number of cards. Entities whose field is empty, or holds a value that is not in the definition, go to a first "No status" column that appears only when such entities exist.
- Inside a column the cards follow `_order.yaml` (the collection order). Manual ordering inside a column is not stored.
- The cards are the effective state of the engine, like the rows of the `list` view: entities turned off by `when` and `unless` conditions are hidden; entities added by a switch are marked with the accent and the name of the switch and cannot be moved.
- Search (every word must occur in the id or the card texts) and the quick filters are the `list` toolbar; their state is saved in `ui/state.json` under `views.<view id>` like the list's.
- A click selects the card and opens the details panel. A double click or `Enter` opens the entity page ([../page.md](../page.md)). `Space` selects, the arrow keys move the focus within a column.
- Drag a card to another column to change the field. The write goes through the entity patch route with one key (`set`, or `unset` when the card goes to "No status"; that column only accepts cards when the field is not required), so comments, key order and sections stay. The card moves at once; when the write is refused it moves back and the board shows the error above the columns.
- Keyboard: `M` on a focused card, or its arrow button, opens the "Move to" menu (the shared menu: arrows, `Enter`, `Escape`). The card keeps the focus after the move.
- "New <kind>" at the bottom of every column opens the create form with the column's value preset; after saving the board selects the new card. In "No status" nothing is preset.
- `navigate` to an entity of the kind selects its card, clears the filters, scrolls it into view and opens the details panel. The view registers the capabilities `isEntityShown`, `domId` (`bp-kanban-card-<kind>-<id>`) and `showsKind`.

## Stage highlight

While stages are lit ([../concepts.md](../concepts.md), "Highlighting stages across the app"), a card whose entity belongs to a lit stage (the same rule as the list rows) gets a ring in the concept color (`data-bp-stage-lit`), the other cards are dimmed (`data-bp-stage-dim`).

## Look

Base rules and the minimal layer are in `kanban-view.css`. The toolbar is an island like the list's. Columns are quiet filled surfaces without borders (a tint of the text color over the page background); cards are filled surfaces with a soft shadow, a slightly lighter fill on hover and a dark ring when selected. While dragging, the card dims, the columns that accept it get a faint accent tint and the one under the pointer the accent background with an inset ring. Only the board scrolls horizontally when the columns do not fit; each column scrolls its cards. Both color schemes come from the `--m-*` tokens.

## Starter

"Status board" in the add view menu asks for one kind and writes `kind`, `field` (the first `enum` field of the kind, otherwise `state`) and `card` with the title and up to three `enum` or `ref` fields.

## Test

`npm run test:docs-edit`: columns and counts, "No status", hidden and switch-added entities, a drag that changes exactly one key and keeps comments, a rollback on a refused write, the keyboard move, creating in a column, selection and the page, both color schemes.
