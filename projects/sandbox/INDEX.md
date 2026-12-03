# Sandbox (`sandbox`)

Źródło: sha256:30e08a6c45f1. Bytów: 0, krawędzi: 0. Plik generowany, nie edytuj.

## Rodzaje

- `element` Elements (0): A sample entity kind.

Widoki UI: Elements (`elements`, list).

## Indeks (TSV; grep, nie czytaj w całości)

- `index/entities.tsv` (7 tok.): adres, opis, stan, warunek
- `index/edges.tsv` (8 tok.): z, ścieżka, relacja, do, warunek
- `FORMAT.md` (848 tok.): format, przed pierwszą edycją
- `index/format/<rodzaj>.md` (106 tok.): pola i przykład rodzaju

Relacje: brak. Adres `rodzaj/id`, element `rodzaj/id#lista.klucz`.

## Przepisy (`bp` = `node ../../product-blueprint/bin/blueprint.mjs`, `.` = ten katalog, grep w bash)

- Co to za byt: `bp card . <adres>` albo `grep $'^<adres>\t' index/entities.tsv`
- Szukanie: `bp find . słowo [--kind rodzaj]`; byty rodzaju: `bp list . <rodzaj>`
- Kto wskazuje: `bp refs . <adres> --in` albo `grep -E $'\t<adres>(#[^\t]*)?\t' index/edges.tsv`
- Na co wskazuje: `bp refs . <adres> --out` albo `grep $'^<adres>\t' index/edges.tsv`
- Treść: `bp show . <adres> --brief` albo plik `entities/<rodzaj>/<id>.md`

Po edycji `bp check .` (odświeża indeks); `bp index . --verify` = kod 1, gdy indeks nieaktualny. Bez CLI potwierdzaj w pliku bytu.
