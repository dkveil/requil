# Widok `list` w skrócie

Pełny opis: `docs/specs/views/list.md`. Schemat: `src/core/views/list-view.schema.ts`.

```yaml
id: katalog
name: Katalog
type: list
kinds: [module, service]
title: ["{name}", "{id}"]
subtitle: "{summary}"
columns:
  - { label: Nazwa, template: ["{name}", "{id}"] }
  - { label: Rodzaj, source: kind }
  - { label: Etap, field: stage }
filters:
  - { field: stage, label: Etap }
sort: { column: 0, dir: asc }
```

| Klucz | Znaczenie |
| --- | --- |
| `kinds` | wymagane: rodzaje w tabeli (kolejność wierszy: rodzaje, potem `_order.yaml`) |
| `columns` | `label` i jedno źródło: `source: id | kind`, `field: <ścieżka>` (etykieta `enum`, tytuł `ref`), `template`; opcje `mono`, `wide` |
| `title`, `subtitle` | szablony nagłówka i akapitu w szczegółach (także etykiety opcji `ref` w formularzu) |
| `filters` | `{ field, label }`; opcje to wartości występujące w bytach |
| `sort` | `{ column, dir: asc | desc }` |
| `stateFilter`, `editable`, `common`, `labels`, `detailsWidth` | filtr `state`, przycisk edycji, nazwy pól wspólnych, teksty, szerokość panelu |

Widok pokazuje stan efektywny (bez bytów wyłączonych warunkami) i formularz edycji pól prostych i sekcji. Działający przykład: `blueprint-new-project/examples/starter/views/katalog.yaml`, `projects/product-model/views/katalog.yaml`.
