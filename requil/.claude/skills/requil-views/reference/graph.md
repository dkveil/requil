# Widok `graph` w skrócie

Pełny opis: `docs/specs/views/graph.md`. Schemat: `src/core/views/graph-view.schema.ts`.

## Szkielet

```yaml
id: architektura
name: Architektura
type: graph
home: { x: 20, y: 80, z: 1 }
autoLayout: { label: Ułóż, title: Ułóż kolumnami według powiązań }
nodes:
  - kind: service
    card: { type: list, title: "{name}", subtitle: "{summary}", items: links, itemText: ["{label}: {to.name}", "{to.name}"] }
  - kind: external
    card: { type: list, title: "{name}", subtitle: "{summary}", items: notes }
edges:
  - { kind: service, list: links, target: to, layout: true }
```

Działa w `projects/product-model/views/architektura.yaml`.

## Karty (`nodes[].card.type`)

| Typ | Klucze |
| --- | --- |
| `list` | `title`, `subtitle`, `items` (lista bytu), `itemText` (szablon dla elementów-obiektów) |
| `note` | jak `list`, bez podtytułu |
| `record` | `title`, `subtitle`, `rows: { list, key, columns: [{ tag: b|span, text }], badges: [{ field, text }], values }`, `footer: { lines, backrefs, notes }` |
| `plugin` | `renderer` (nazwa z pluginu projektu), `options` |

Węzeł: `kind`, `card`, opcjonalnie `position` (pola z pozycją, domyślnie `x`, `y`), `layout: tree | satellite`, `color`, `className`, `domPrefix`.

## Krawędzie (`edges[]`)

- Zawsze iterują listę `list` bytu rodzaju `kind`. Element listy musi być obiektem.
- `target`: pole elementu z id węzła docelowego (bez niego celem jest sam węzeł). `source`: analogicznie dla źródła.
- `targetKind`/`sourceKind`: gdy rodzaj nie wynika z definicji pola `ref`.
- `sourceRow`: pole z kluczem wiersza karty `record` (krawędź wychodzi z wiersza, np. kolumny z kluczem obcym).
- `layout: true`: krawędź buduje drzewo dla przycisku auto layoutu.
- Krawędź rysuje się tylko, gdy obie karty są na planszy.

Ograniczenie: pojedyncze pole `ref` (np. `area: billing`) i lista samych id (`leadsTo: [a, b]`) nie dają krawędzi. Zamiast tego lista obiektów `links: [{ to: a }]`.

Pozycje kart: pola bytu albo `ui/layout.json` (zapisuje aplikacja, nie edytuj ręcznie).
