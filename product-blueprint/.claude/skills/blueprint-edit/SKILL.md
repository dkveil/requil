---
name: blueprint-edit
description: Dodaje, zmienia, przemianowuje i usuwa byty w projekcie Product Blueprint (pliki entities/<rodzaj>/<id>.md z frontmatterem YAML i sekcjami ## Nagłówek), pilnuje _order.yaml, odwołań, pól wspólnych state/evidence/aliases, warunków when/unless i wikilinków, a po każdej edycji uruchamia check i czyta znaleziska. Używaj przy każdej zmianie treści projektu, np. "dodaj tabelę", "dopisz decyzję", "zmień byt", "usuń krok", "popraw odwołanie", "add an entity", "edit the blueprint", "rename entity", "fix check errors".
---

# blueprint-edit: zmiany bytów

`bp` = `node <narzędzie>/bin/blueprint.mjs` (narzędzie: trzy poziomy nad tym skillem; w paczce `../../product-blueprint` od projektu). Uruchamiaj z katalogu projektu z `.`.

## Zasady nadrzędne

- Zmieniaj tylko to, o co poproszono. Nie poprawiaj przy okazji treści, stylu, kolejności kluczy ani formatowania innych bytów.
- Edytuj tylko treść: `entities/`, `kinds/`, `views/`, `project.yaml`, `switches.yaml`, `details.yaml`, `exports/`. Nigdy `INDEX.md`, `FORMAT.md`, `index/` (generowane) ani `ui/` (stan interfejsu).
- Po każdej porcji zmian: `bp check .`. Kod 0 i brak nowych ostrzeżeń = gotowe. `check` sam odświeża indeks.

## Przed pierwszą edycją (raz na rodzaj)

1. `INDEX.md` (jeśli jeszcze nie czytany), `FORMAT.md` (zasady wspólne, w tym nazwy pól warunków w tym projekcie).
2. `index/format/<rodzaj>.md`: pola, typy, odwołania, sekcje i przycięty przykład. To wzór stylu pliku.
3. Gdy dodajesz byt podobny do istniejącego: `bp show . <rodzaj>/<sąsiad>` i pisz w tym samym stylu.

## Plik bytu

```markdown
---
id: invoice
summary: Faktura wystawiona klientowi.
fields:
  - { name: id, type: bigint, pk: true }
  - { name: client_id, type: bigint, fk: client }
details:
---

## Jak jest dziś

- Pierwszy punkt.
```

- Ścieżka `entities/<rodzaj>/<id>.md`. Id: litery, cyfry, `-`, `_`, `.`, bez kropki na początku, do 96 znaków.
- Gdy rodzaj ma `idField: id` (zobacz `index/format/<rodzaj>.md`, linia "Id:"), pierwszy klucz to `id:` równy nazwie pliku. Przy `idField: false` id jest tylko w nazwie pliku.
- Kolejność kluczy frontmattera jest znacząca (kolejność w danych i eksporcie). Nowy klucz dopisz tam, gdzie stoi w definicji rodzaju.
- Pola z sekcją (`sections` w rodzaju) piszesz jako `## Nagłówek` w treści: `list` to punkty `- tekst` (jeden punkt = jeden string, bez zawijania), `text` to jeden akapit. Klucz bez wartości we frontmatterze (`details:`) to zaślepka pozycji. Pole zagnieżdżone (`details.today`) trafia do sekcji tylko wtedy, gdy cały obiekt ma sekcje.
- Tekst przed pierwszą sekcją i nagłówki spoza rodzaju to wolne notatki: nie trafiają do danych. Nie wstawiaj tam danych.
- Styl zapisu narzędzia (tak zapisuje UI i `import-json`): lista małych map samych skalarów w stylu flow, jedna mapa w linii (`- { name: x, type: y }`, do ok. 120 znaków). Gdy choć jeden element listy ma zagnieżdżoną listę albo mapę (np. `values: [a, b]`) albo jest za długi, cała lista idzie w stylu blokowym (`- name: x` i wcięte klucze). `check` przyjmuje oba style, ale w projektach z testem bezstratności liczy się styl narzędzia.
- Kolejność w kolekcji: dopisz id do `entities/<rodzaj>/_order.yaml` (lista `- id`) w miejscu, w którym byt ma się pokazać. Bez wpisu ostrzeżenie `order-missing`.

## Odwołania

| Typ pola | Wartość |
| --- | --- |
| `ref` (`kind`) | samo `id` bytu tego rodzaju, np. `fk: client` |
| `ref` (`kinds: [a, b]`) | `id`; szukane po rodzajach w podanej kolejności |
| `ref` do projektu z `uses` | `alias:id`, np. `counterpart: panel:workspace` (tylko do odczytu, nie edytuj cudzego katalogu) |
| `ref` z `item: lista.klucz` | klucz elementu listy w bycie wskazanym przez sąsiednie pole `ref` |
| `children` | lista `id` dzieci (hierarchia); dziecko ma mieć jednego rodzica |
| `map` z `keys` | klucze mapy to `id` bytów wskazanego rodzaju |
| `embed` | cały byt innego rodzaju zapisany w środku (np. tabela wnoszona przez przełącznik) |

Wikilink w sekcji, wolnej notatce albo polu `text`: `[[rodzaj/id]]` albo `[[rodzaj/id|tekst]]`. Zły link to błąd `link-missing`.

## Pola wspólne (każdy byt i każdy zagnieżdżony obiekt)

- `state`: `built`, `planned` albo `concept`. `built` wymaga `evidence`.
- `evidence`: lista `{ file: ... }`, `{ commit: ... }` albo `{ endpoint: ... }`, opcjonalnie z `note`.
- `aliases`: lista dodatkowych nazw (dla `find` i wzmianek).
- Warunek obecności: `when: <id przełącznika>` / `unless: <id>`. Projekt może je przemianować (`conditions` w `project.yaml`; w `accountant-panel` to `feature` i `hiddenBy`). Przełącznik musi istnieć (`condition-unknown`).

## Przepisy

- Dodanie: plik, wpis w `_order.yaml`, odwołania do istniejących bytów, `bp check .`.
- Zmiana: edytuj tylko wskazane klucze albo sekcje. Nie przepisuj całego pliku narzędziem Write, jeśli wystarczy Edit.
- Przemianowanie id: najpierw `bp refs . <adres> --in`, potem nazwa pliku, pole `id`, `_order.yaml`, każde odwołanie z listy i wikilinki, `bp check .`.
- Usunięcie: najpierw `bp refs . <adres> --in` i pokaż userowi, co straci odwołanie. Usuń plik i wpis w `_order.yaml`, popraw albo usuń odwołania, `bp check .`.
- Zmiana rodzaju (`kinds/<rodzaj>.yaml`) waliduje na nowo wszystkie byty tego rodzaju: po niej `bp check .` i przegląd ostrzeżeń `unknown-key` i `required`.

## Po edycji

```
bp check .            # kod 0 = bez błędów; odświeża INDEX.md, FORMAT.md, index/
bp check . --no-write # tylko sprawdzenie; nieaktualny indeks daje błąd index-stale
bp index . --verify   # kod 1, gdy indeks nieaktualny
```

Wyjście: linie `BŁĄD <plik>: <ścieżka>: <opis>. [kod]` i `uwaga ... [kod]`, na końcu `Błędy: N, ostrzeżenia: M.` Napraw wszystkie błędy, które dotyczą Twoich plików. Ostrzeżeń, które były przed Twoją zmianą, nie ruszaj bez prośby. Tabela kodów i napraw: `reference/check-codes.md`. Typy pól i schemat rodzaju: `../blueprint-new-project/reference/kinds.md`.

## Uwaga o projekcie `accountant-panel`

To odwzorowanie wzorca co do bajta: każda zmiana treści psuje `npm run test:roundtrip` i `test:parity` w narzędziu. Ćwicz i testuj na kopii katalogu (np. w katalogu tymczasowym), chyba że user wprost chce zmienić ten projekt.
