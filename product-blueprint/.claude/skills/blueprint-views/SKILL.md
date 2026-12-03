---
name: blueprint-views
description: Konfiguruje widoki projektu Product Blueprint (views/<id>.yaml typu graph, tree, doc, list), panel szczegółów details.yaml i przełączniki switches.yaml (nakładki add/merge/extend/remove, koszt, wpływ, szablony tekstu) na minimalnych działających przykładach z odsyłaczami do schematów. Używaj, gdy user chce nową planszę, drzewo, stronę, tabelę, układ szczegółów albo przełączniki, np. "dodaj widok", "zrób planszę", "drzewo kroków", "skonfiguruj szczegóły", "dodaj przełącznik", "add a view", "configure switches", "details panel".
---

# blueprint-views: widoki, szczegóły, przełączniki

`bp` = `node <narzędzie>/bin/blueprint.mjs` (narzędzie trzy poziomy nad skillem). Dokumenty schematu leżą w paczce: `docs/specs/views/<typ>.md`, `docs/specs/details.md`, `docs/specs/switches.md`. Schematy zod (prawda ostateczna): `<narzędzie>/src/core/views/*.schema.ts`, `src/core/switches/switches-config.schema.ts`.

## Zasady

- Plik `views/<id>.yaml`: `id` (równe nazwie pliku), `name`, `type` i klucze typu. Widok pojawia się w aplikacji, gdy jego `id` jest w `views:` w `project.yaml` (kolejność zakładek).
- Wszystkie teksty, nazwy pól i rodzajów pochodzą z YAML. Szablony: `{pole}`, `{ref.pole}`, `{lista|join}`, `{lista|count}`, `{pole|label}` (etykieta `enum`; dla odwołania streszczenie bytu docelowego z jego szablonu `summary` albo `id`), `^` = zakres nadrzędny, lista = warianty (pierwszy z wypełnionymi polami).
- Zaczynaj od minimum, dokładaj klucze po jednym. Po każdej zmianie `bp check .`: zły klucz daje `view-config` z adresem klucza (np. `edges.1.list: ... expected string`).
- `check` sprawdza schemat, nie wygląd. Wygląd sprawdź w aplikacji (`npm run dev` w narzędziu, `http://127.0.0.1:4310/?project=<id>`); błąd widoku pokazuje się w miejscu widoku.

## Który typ

| Potrzeba | Typ | Minimum |
| --- | --- | --- |
| Tabela bytów z filtrami i edycją | `list` | `kinds` |
| Karty bytów z krawędziami na planszy | `graph` | `nodes: [{ kind, card }]` |
| Hierarchia (drzewo, ścieżki) | `tree` | `kind`/`kinds`, `children`/`parent`, `title` |
| Strona z jednego bytu i jego list | `doc` | `source`, `layer`, `page`, `blocks` |

## Minimalne przykłady (sprawdzone `check`, kod 0)

Pliki w `examples/` działają na projekcie z `blueprint-new-project/examples/starter/` (rodzaje `area`, `screen`).

```yaml
id: katalog          # list
name: Katalog
type: list
kinds: [area, screen]
title: ["{name}", "{id}"]
columns:
  - { label: Nazwa, field: name }
  - { label: Rodzaj, source: kind }
filters:
  - { field: area, label: Obszar }
```

```yaml
id: drzewo           # tree: hierarchia z odwołania do rodzica
name: Drzewo
type: tree
kinds: [area, screen]
parent: area
title: "{name}"
```

- `graph`: `examples/views/mapa.yaml` (karty `list`). Krawędzie (`edges`) wymagają pola `list` z listą obiektów: `{ kind: service, list: links, target: to, layout: true }`, gdzie `links: [{ to: id }]`. Pojedyncze pole `ref` ani lista samych id nie daje krawędzi. Karta rekordu z wierszami i kluczami obcymi: `projects/product-model/views/schemat-bazy.yaml`. Opis: `reference/graph.md`.
- `doc`: `examples/views/strona.yaml`. `layer: migration-layer` i `page: mig` to gotowe style z `classic.css`. Opis: `reference/doc.md`.
- `tree` z polem dzieci: `children: kids` zamiast `parent`. Grupy, warianty, kotwice, makiety, chipy: `docs/specs/views/tree.md` (schemat się zmienia, czytaj dokument, nie kopiuj starych plików). Widok z `parent: <pole>`: ustaw też `parent: true` na tym polu w `kinds/<rodzaj>.yaml`, żeby indeks (`bp path`, `bp subtree`, `index/tree.tsv`) widział to samo drzewo. Skrót: `reference/tree.md`, `reference/list.md`.

## Szczegóły (`details.yaml`, opcjonalny)

Bez pliku panel ma układ domyślny (tytuł z `name`/`title`/`id`, opis z `summary`, pola proste, sekcje). Własny układ rodzaju:

```yaml
kinds:
  screen:
    title: "{name}"
    subtitle: "Ekran · {area.name}"
    blocks:
      - { type: text, text: "{purpose}", hideEmpty: true }
      - { type: list, field: questions, title: Do ustalenia, hideEmpty: true }
      - { type: sections }
```

Bloki: `text`, `list`, `impact`, `sections`, `scalars`, `backrefs`, `links` (i nowsze, np. `relations`): `reference/details.md` i `docs/specs/details.md`. Linki ze szczegółów do bytu w widoku: klucz `links` (`rodzaj -> { view, attribute, label }`).

## Przełączniki (`switches.yaml`, opcjonalny)

Dodawaj tylko, gdy produkt ma warianty do włączania (skill `blueprint-new-project`, punkt 4). Minimum: `kind: <rodzaj przełączników>`. Byty tego rodzaju stają się przełącznikami (pola `name`, `group`, `default`, `requires`, `choice`). Warunki `when`/`unless` na bytach wskazują ich id. Pełny działający przykład (rodzaj `option`, nakładka `add` z osadzonym ekranem, koszt, wpływ ze skanem): `examples/switches.yaml`, `examples/kinds/option.yaml`, `examples/entities/option/export-pdf.md`. Opis kluczy: `reference/switches.md`.

Sprawdzenie przełącznika: `bp impact . <id>` (koszt i lista zmian) i `bp card . <rodzaj>/<id>`.

## Gdy coś nie działa

- `view-config`: komunikat zod z adresem klucza; porównaj z `reference/<typ>.md`.
- `view-type-unknown`: literówka w `type` (albo typ z pluginu w projekcie bez `plugins`).
- `view-missing`: `project.yaml` wymienia widok bez pliku.
- Pusty widok: rodzaj bez bytów, warunek `when` wyłączony w panelu przełączników albo zła nazwa pola listy.
