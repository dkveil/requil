# Widok `doc` w skrócie

Pełny opis: `docs/specs/views/doc.md`. Schemat: `src/core/views/doc-view.schema.ts`. Duży przykład: `projects/reference-project/views/migration.yaml`.

## Szkielet

```yaml
id: strona
name: Rozliczenia
type: doc
layer: migration-layer
page: mig
source: { kind: area, id: billing }
blocks:
  - { type: heading, text: "{name}" }
  - { type: paragraph, text: "{summary}" }
  - type: section
    title: Notatki
    when: notes
    blocks:
      - { type: list, items: notes }
empty:
  - { type: paragraph, text: Brak bytu źródłowego. }
```

- `source`: jeden byt; ścieżki bloków są względne do niego (w karcie: do bytu karty, w wierszu: do elementu).
- `items`: pole `children` daje byty dzieci, lista `ref` daje wskazane byty, inna lista swoje elementy. Elementy z niespełnionym warunkiem `when`/`unless` są pomijane.
- `{$item}` to sam element (dla list tekstów), `{$count}` w etykietach filtrów.

## Bloki

| `type` | Klucze |
| --- | --- |
| `heading` | `text`, `level` 1-6 |
| `paragraph` | `text`, `className` |
| `list` | `items`, `text` (domyślnie `{$item}`), `className` |
| `steps` | `items`, `title`, `text`, `note` |
| `chips` | `items`, `parts` |
| `table` | `items`, `columns: [{ header, cell: [<części>] }]`, `rowClass` |
| `filters` | `id`, `items`, `field`, `attribute`, `options: [{ value, label, all }]` |
| `cards` | `items`, `filter` (id bloku `filters`), `title`, `tag`, `badge`, `text`, `links`, `table`, `list` |
| `section` | `title`, `when`, `blocks` (bez zagnieżdżania sekcji) |

Części (`parts`, `cell`): `text`, `code`, `small`, `badge` (`field`, `label: enum | value`), `link` (`field`, `separator`; wymaga klucza `link` widoku: `{ kind, view, attribute, className }`).
