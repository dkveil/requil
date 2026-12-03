# The `doc` view in short

Full description: `docs/specs/views/doc.md`. Schema: `src/core/views/doc-view.schema.ts`. A large example: `projects/reference-project/views/migration.yaml`.

## Skeleton

```yaml
id: page
name: Billing
type: doc
layer: migration-layer
page: mig
source: { kind: area, id: billing }
blocks:
  - { type: heading, text: "{name}" }
  - { type: paragraph, text: "{summary}" }
  - type: section
    title: Notes
    when: notes
    blocks:
      - { type: list, items: notes }
empty:
  - { type: paragraph, text: No source entity. }
```

- `source`: one entity; block paths are relative to it (in a card: to the card's entity, in a row: to the item).
- `items`: a `children` field gives the child entities, a list of `ref` gives the referenced entities, any other list gives its items. Items whose `when`/`unless` condition is not met are skipped.
- `{$item}` is the item itself (for lists of texts), `{$count}` is available in filter labels.

## Blocks

| `type` | Keys |
| --- | --- |
| `heading` | `text`, `level` 1 to 6 |
| `paragraph` | `text`, `className` |
| `list` | `items`, `text` (default `{$item}`), `className` |
| `steps` | `items`, `title`, `text`, `note` |
| `chips` | `items`, `parts` |
| `table` | `items`, `columns: [{ header, cell: [<parts>] }]`, `rowClass` |
| `filters` | `id`, `items`, `field`, `attribute`, `options: [{ value, label, all }]` |
| `cards` | `items`, `filter` (the id of a `filters` block), `title`, `tag`, `badge`, `text`, `links`, `table`, `list` |
| `section` | `title`, `when`, `blocks` (sections do not nest) |

Parts (`parts`, `cell`): `text`, `code`, `small`, `badge` (`field`, `label: enum | value`), `link` (`field`, `separator`; requires the view key `link`: `{ kind, view, attribute, className }`).
