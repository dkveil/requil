---
name: blueprint-new-project
description: Zakłada nowy projekt Product Blueprint (z szablonu, jako kopię rodzajów innego projektu albo od zera), projektuje rodzaje bytów i odwołania z opisu produktu, pisze szablony summary dobre dla indeksu, dopisuje projekt do rejestru i dodaje pierwszy widok listy. Używaj, gdy user chce nową mapę, nowy rodzaj bytu albo przebudowę rodzajów, np. "załóż projekt", "nowa mapa produktu", "zaprojektuj rodzaje", "dodaj rodzaj bytu", "create a blueprint project", "new product map", "design entity kinds".
---

# blueprint-new-project: nowy projekt i rodzaje

`bp` = `node <narzędzie>/bin/blueprint.mjs`; narzędzie to katalog z `bin/blueprint.mjs` i `templates/`, trzy poziomy nad tym skillem.

## 1. Gdzie i jak

- Id projektu: `^[a-z0-9][a-z0-9_-]{0,63}$` (małe litery, cyfry, `-`, `_`).
- Katalog projektu leży obok pliku rejestru: `<katalog rejestru>/<id>/`. Rejestr: zmienna `BLUEPRINT_REGISTRY` albo domyślnie `<narzędzie>/../projects/registry.yaml`. Projekt może leżeć w dowolnym repo; rejestr przyjmuje ścieżki względne (`- path: ../../inne-repo/docs/mapa`).
- Najprościej komendą (ta sama logika co "Nowy projekt…" w aplikacji): `bp new <katalog docelowy> --id <id> --name "<nazwa>" [--template <szablon> | --copy <katalog projektu>] [--registry <plik>]`. Bez `--template` i `--copy` bierze szablon `empty`. `--copy` kopiuje rodzaje, widoki i konfigurację (bez bytów i `ui/`) oraz `AGENTS.md` i `CLAUDE.md` z szablonu `empty`. Projekt trafia do rejestru podanego w `--registry` albo do domyślnego, gdy istnieje; komenda od razu zapisuje indeks.
- Ręcznie (wynik jest ten sam, wybierz pierwszy pasujący):
  1. Szablon: skopiuj `<narzędzie>/templates/<szablon>/` (dziś `empty`: jeden rodzaj i lista; `product-model`: moduły, serwisy, decyzje, tabele, etapy, koncepty i 6 widoków). Szablon nie ma bytów.
  2. Kopia rodzajów innego projektu: skopiuj `project.yaml`, `kinds/`, `views/` oraz, jeśli są, `switches.yaml`, `details.yaml`, `exports/`, `plugins/`. Nigdy `entities/`, `ui/`, `INDEX.md`, `FORMAT.md`, `index/`.
  3. Od zera: `project.yaml`, `kinds/`, `views/` według przykładu `examples/starter/` (dwa rodzaje, odwołanie, widok listy, trzy byty; przechodzi `check` z kodem 0).
- W skopiowanym `project.yaml` ustaw `id` (równe nazwie katalogu) i `name`, popraw `description` i listę `views`.
- Przy kopii ręcznej dopisz do rejestru `projects:` linię `- path: <id>` (rejestr potrzebny tylko aplikacji; CLI działa na dowolnym katalogu). Albo załóż projekt w aplikacji: przycisk z nazwą projektu, "Nowy projekt…" (robi to samo co `bp new`).

## 2. Rodzaje z opisu produktu

Najpierw wypisz userowi propozycję (rodzaje, pola, odwołania) i zapytaj tylko o niejasności. Zasady:

- Rodzaj = rzecz, o którą ktoś zapyta osobno i do której inne rzeczy się odwołują (moduł, ekran, tabela, decyzja, etap). Szczegół jednej rzeczy to pole albo lista obiektów, nie osobny rodzaj (kolumny tabeli to lista `fields` w tabeli).
- Fakty do filtrowania i linkowania to pola we frontmatterze. Proza (uzasadnienia, sprawy otwarte, opis "jak jest dziś") to sekcje (`sections`), lista albo akapit.
- Odwołanie stawiaj po stronie "wielu": ekran ma `area: { type: ref, kind: area }`, obszar nie wymienia ekranów. `children` tylko wtedy, gdy liczy się kolejność dzieci albo drzewo ma jednego rodzica i własny porządek (np. kroki ścieżki).
- Zamknięty zbiór wartości to `enum` z etykietami. Odwołanie do kilku rodzajów: `kinds: [a, b]`.
- W `summary` etykieta `enum` to `{pole|label}` (samo `{pole}` daje surową wartość, np. `novel`); `{odwołanie|label}` daje streszczenie bytu docelowego albo jego `id`.
- Nie dodawaj do `fields` pól wspólnych `state`, `evidence`, `aliases`, `when`, `unless`: działają zawsze.
- Id bytów: krótkie, stałe, czytelne (`invoice-list`, nie `screen-17`). Id jest adresem w indeksie i w odwołaniach.
- `description` rodzaju: jedno zdanie, trafia do `INDEX.md`. `plural` też.
- `summary`: jedno zdanie 40-140 znaków z kontekstem (`"{name} ({area.name}): {purpose}"`), lista wariantów zakończona wariantem bez pól opcjonalnych; długie pola przycinaj `{pole|cut:100}`. Sprawdź wynik `bp list . <rodzaj>` po `check` (ostrzeżenia `summary-short`, `summary-long`, `summary-duplicate` znaczą, że opis nie odróżnia bytu).
- Hierarchia: pole `children` w rodzicu albo pole `ref` z `parent: true` w dziecku. Tylko wtedy indeks ma `index/tree.tsv`, a `bp path` i `bp subtree` działają.

Schemat rodzaju, typy pól i szablony: `reference/kinds.md`.

## 3. Pierwszy widok

Zacznij od widoku `list` ze wszystkimi rodzajami: działa bez dodatkowej konfiguracji i ma formularz edycji.

```yaml
id: katalog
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

Plik `views/katalog.yaml` (id = nazwa pliku) i wpis `views: [katalog]` w `project.yaml`. Plansze, drzewa, strony i szczegóły: skill `blueprint-views`.

## 4. Przełączniki: kiedy tak, kiedy nie

- Tak: produkt ma warianty do porównania albo funkcje opcjonalne, które dokładają i zabierają byty lub pola, i ktoś ma je włączać w UI (koszt, wpływ, sprawy otwarte).
- Nie: zwykły postęp prac (użyj `state` i pola etapu), jedna wersja prawdy, lista pomysłów bez wpływu na inne byty.
- Warunków `when`/`unless` używaj tylko z `switches.yaml` (inaczej ostrzeżenie `switches-missing`). Konfiguracja: skill `blueprint-views`, `../blueprint-views/reference/switches.md`.

## 5. Odwołania do innego projektu

`project.yaml`: `uses: [{ as: prod, path: ../mapa-produkcji }]`, w polu `ref` wartość `prod:id`. Cudzy projekt jest tylko do odczytu.

## 6. Sprawdzenie

```
bp check <katalog projektu>   # kod 0; zapisuje INDEX.md, FORMAT.md, index/
bp card <katalog> <rodzaj>/<id>
```

Przeczytaj wygenerowane `INDEX.md` i `index/entities.tsv`: czy rodzaje mają opisy, a każdy byt sensowne jednozdaniowe streszczenie. Na koniec pokaż userowi listę rodzajów z polami i odwołaniami.

Szablony narzędzia (`templates/`) zmieniaj tylko na prośbę: nie uruchamiaj na nich `check` (zapisałby indeks do szablonu); sprawdzaj kopię w katalogu tymczasowym.
