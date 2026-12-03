# `switches.yaml` w skrócie

Pełny opis: `docs/specs/switches.md`. Schemat: `src/core/switches/switches-config.schema.ts`. Pełny przykład: `projects/reference-project/switches.yaml`. Minimalny działający: `../examples/switches.yaml`.

## Klucze

| Klucz | Znaczenie |
| --- | --- |
| `kind` (wymagany) | rodzaj bytów-przełączników; kolejność kolekcji = kolejność w panelu |
| `fields` | nazwy pól przełącznika: `name`, `short`, `group`, `choice`, `default`, `requires` (domyślnie te same) |
| `choices` | `{ kind, name }`: rodzaj wyborów; przełącznik z polem `choice` jest opcją, zawsze dokładnie jedna włączona |
| `defaultChanges` | rewizje wartości domyślnych dla zapisanych stanów |
| `overlays` | nakładki (niżej), kolejność ma znaczenie |
| `cost` | `counters: [{ overlay, sign, forms: [1, 2-4, 5+] }]`, `separator`, `empty`, `nothingEnabled` |
| `open` | sprawy otwarte: `field` (lista w przełączniku), `decisions`, `labels` |
| `impact` | `groups: [{ id, title, empty }]`, `scans: [{ kind, skipIf, scopes, rules }]` |
| `panel` | `groupCounter: auto | enabled` |

## Nakładki

| `op` | `source` w przełączniku | Klucze | Działanie |
| --- | --- | --- | --- |
| `add` | lista osadzonych bytów (`embed`) | `lists`, `stamp` | nowe byty rodzaju `kind` |
| `merge` | lista osadzonych bytów | `lists` (wymagane) | scala byt o tym samym id, dokleja listy |
| `extend` | mapa `id bytu -> elementy` (`map` z `keys`) | `list` | dopisuje elementy do listy bytu |
| `remove` | mapa `id bytu -> wartości` | `list`, `match` | oznacza elementy jako usunięte |

Każda nakładka może mieć `impact: { group, text, per: item | entity }`; w tekście `{$entity}` i `{$item}`.

## Rodzaj przełączników

Pola, które silnik czyta: `name` (wymagane), `group`, `default` (boolean), `requires` (lista `ref` do tego samego rodzaju), `choice` (`ref` do rodzaju wyborów), `short`. Pola `source` nakładek (np. `screens: { type: list, of: { type: embed, kind: screen } }` albo `fields: { type: map, keys: { kind: table }, of: ... }`) dodajesz do rodzaju sam. Wzór: `../examples/kinds/option.yaml`, `projects/reference-project/kinds/feature.yaml`.

## Warunki na bytach

`when: <id>` (istnieje tylko z włączonym przełącznikiem), `unless: <id>` (znika z nim), także na zagnieżdżonych obiektach. Nazwy kluczy zmienia `conditions` w `project.yaml`. Skan `impact.scans` zamienia warunki na linie wpływu:

```yaml
impact:
  groups:
    - { id: screens, title: Co zmienia w ekranach, empty: Bez zmian w ekranach }
  scans:
    - kind: screen
      rules:
        - { group: screens, when: "Dochodzi ekran {name}", unless: "Znika ekran {name}" }
```

Sprawdzenie: `bp check .`, potem `bp impact . <id przełącznika>`.
