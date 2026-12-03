# Demo product (`demo`)

Źródło: sha256:3b76415a7f07. Bytów: 17, krawędzi: 31. Plik generowany, nie edytuj.

## Rodzaje

- `endpoint` Endpoints (5): A backend endpoint.
- `feature` Features (3): A named piece of product scope.
- `screen` Screens (4): A frontend screen or page.
- `stage` Stages (2): A delivery stage.
- `table` Tables (3): A database table.

Hierarchie: `endpoint.feature` -> feature (rodzic), `feature.stage` -> stage (rodzic), `screen.feature` -> feature (rodzic), `table.feature` -> feature (rodzic).
Widoki UI: Board (`board`, graph), Plan (`plan`, tree), Catalog (`catalog`, list).

## Indeks (TSV; grep, nie czytaj w całości)

- `index/entities.tsv` (405 tok.): adres, opis, stan, warunek
- `index/edges.tsv` (497 tok.): z, ścieżka, relacja, do, warunek
- `index/tree.tsv` (279 tok.): adres, głębokość, przodkowie
- `FORMAT.md` (899 tok.): format, przed pierwszą edycją
- `index/format/<rodzaj>.md` (283 tok.): pola i przykład rodzaju

Relacje: ref. Adres `rodzaj/id`, element `rodzaj/id#lista.klucz`.

## Przepisy (`bp` = `node ../../product-blueprint/bin/blueprint.mjs`, `.` = ten katalog, grep w bash)

- Co to za byt: `bp card . table/users` albo `grep $'^table/users\t' index/entities.tsv`
- Szukanie: `bp find . słowo [--kind rodzaj]`; byty rodzaju: `bp list . <rodzaj>`
- Kto wskazuje: `bp refs . table/users --in` albo `grep -E $'\ttable/users(#[^\t]*)?\t' index/edges.tsv`
- Na co wskazuje: `bp refs . endpoint/post-sessions --out` albo `grep $'^endpoint/post-sessions\t' index/edges.tsv`
- Drzewo: `bp path . endpoint/post-sessions`, `bp subtree . endpoint/post-sessions --depth 2` albo `grep $'^endpoint/post-sessions\t' index/tree.tsv`
- Treść: `bp show . table/users --brief` albo plik `entities/<rodzaj>/<id>.md`

Po edycji `bp check .` (odświeża indeks); `bp index . --verify` = kod 1, gdy indeks nieaktualny. Bez CLI potwierdzaj w pliku bytu.
