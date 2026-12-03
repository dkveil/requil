---
name: blueprint-read
description: Tanio czyta projekt Product Blueprint (katalog z project.yaml, INDEX.md, entities/, index/*.tsv) przez ujawnianie progresywne. Kolejność INDEX.md, potem grep w index/*.tsv, potem komendy find/card/refs/path/subtree/impact/show --brief, a plik bytu dopiero na końcu. Używaj przy każdym pytaniu o byty, odwołania, hierarchię albo wpływ przełącznika, np. "kto wskazuje na tabelę", "co zmienia przełącznik", "gdzie w drzewie jest krok", "znajdź w blueprincie", "who references this entity", "what does this switch change", "read the blueprint project".
---

# blueprint-read: tanie czytanie projektu

## Ustalenia

- Projekt to katalog z `project.yaml` i `INDEX.md`. Narzędzie to katalog `product-blueprint` z `bin/blueprint.mjs`. `INDEX.md` podaje ścieżkę narzędzia względem projektu w nagłówku "Przepisy" (`bp` = `node <ścieżka>/bin/blueprint.mjs`); gdy jej nie zna, pisze `<narzędzie>`, a ten skill leży w `<narzędzie>/.claude/skills/blueprint-read/`.
- `bp` w tym tekście = `node <narzędzie>/bin/blueprint.mjs`. Uruchamiaj z katalogu projektu i podawaj `.` (działa z każdego katalogu, bez builda i serwera).
- Adres bytu: `rodzaj/id` (plik `entities/<rodzaj>/<id>.md`). Element listy: `rodzaj/id#lista.klucz` (np. `table/account#fields.email`). Byt projektu z `uses`: `alias:rodzaj/id`. Samo `id` działa, gdy jest jednoznaczne.

## Kolejność (zatrzymaj się, gdy masz odpowiedź)

1. `INDEX.md` w całości (ok. 3,7 tys. znaków): rodzaje z liczbą bytów, hierarchie, przełączniki, widoki, projekty z `uses`, przepisy, rozmiary plików indeksu.
2. Jedna komenda `bp` albo jeden grep w `index/*.tsv` (tabela niżej). Nigdy nie czytaj pliku TSV w całości.
3. `bp show . <adres> --brief` (pola proste i lista sekcji z rozmiarami), potem `--sections "Nagłówek"` dla wybranej sekcji.
4. Plik bytu w całości tylko wtedy, gdy potrzebujesz całej treści albo zaraz go edytujesz.

## Pytanie -> narzędzie

| Pytanie | Komenda | Grep (bash, bez Node) |
| --- | --- | --- |
| Co to za byt | `bp card . table/account` | `grep $'^table/account\t' index/entities.tsv` |
| Szukanie po słowie | `bp find . słowo [--kind table]` | `grep -i 'słowo' index/entities.tsv` |
| Wszystkie byty rodzaju | `bp list . table` (adres i opis, stronami) | `grep '^table/' index/entities.tsv` |
| Kto wskazuje na byt | `bp card . table/account` (byty pogrupowane), `bp refs . table/account --in` (każda krawędź z polem i warunkiem) | `grep -E $'\ttable/account(#[^\t]*)?\t' index/edges.tsv` |
| Kto wskazuje na element listy | `bp refs . table/account#fields.email --in`, `bp card . table/account#fields.email` | `grep $'\ttable/account#fields\\.email\t' index/edges.tsv` |
| Na co wskazuje byt | `bp refs . decision/retention --out` | `grep $'^decision/retention\t' index/edges.tsv` |
| Tylko jedna relacja albo rodzaj | `bp refs . table/account --in --rel ref --kind step` | `awk -F'\t' '$3=="ref" && $4=="table/account"' index/edges.tsv` |
| Ścieżka od korzenia | `bp path . step/bulk-summary` | `grep $'^step/bulk-summary\t' index/tree.tsv` |
| Poddrzewo | `bp subtree . step/clients-list --depth 1` | brak |
| Co zmienia przełącznik | `bp impact . self-signup` | `grep $'^feature/self-signup\t' index/impact.tsv` |
| Element listy | `bp show . table/account#fields.email` | brak |
| Concepts and what the user ticked | `bp concept .` (list), `bp concept . <id> --selected` (brief of the concept's switches that are on) | `ls concepts/` |

Byty zależne od przełącznika: `bp card . feature/self-signup` (grupy `when`/`unless` we wskazujących) albo poniższy grep (łapie też warunki odziedziczone `^` i alternatywy):

```
grep -E $'[+-]feature/self-signup\\^?([ |]|$)' index/entities.tsv
```

Grep: `$'...'` to cudzysłów basha zamieniający `\t` na tabulator, więc działa zwykły `grep` i `grep -E` (bez `-P`). Kropki w id escapuj (`\\.` w `$'...'`). W PowerShell: `Select-String -Path index/edges.tsv -Pattern "\ttable/account(#[^\t]*)?\t"` (tam `\t` rozumie sam wzorzec). `index/tree.tsv` istnieje tylko w projektach z hierarchią (pole `children` albo `ref` z `parent: true`), `index/impact.tsv` tylko z `switches.yaml`.

`card` zwykle wystarcza na "co to jest i z czym się łączy": opis, stan, warunek, osadzenia, hierarchia i odwołania w obie strony zgrupowane po relacji i rodzaju. Ucięta grupa kończy się podpowiedzią `reszta: bp refs . <adres> --in --rel <relacja> --kind <rodzaj>`. `refs` daje pełną listę z polem źródłowym i warunkiem.

## Budżety (zmierzone na `accountant-panel`)

| Pytanie | Koszt | Zamiast |
| --- | --- | --- |
| Mapa projektu (`INDEX.md`) | 3,7 tys. znaków | ok. 62 tys. (stare INDEX.md i FORMAT.md) |
| `card table/account` (kto wskazuje, po bytach) | 1,3 tys. znaków | 46 plików, ok. 73 tys. znaków |
| `refs table/account --in` (każda krawędź) | 2,2 tys. znaków na stronę 40 krawędzi | jak wyżej |
| `impact self-signup` | 0,6 tys. znaków | ok. 18 plików |
| `path step/bulk-summary` | 0,7 tys. znaków | 90 plików |

Jeśli odpowiedź zajmuje więcej niż ok. 6 tys. znaków, zawęź (`--kind`, `--rel`, `--depth`, `--limit`, adres elementu `#lista.klucz`) zamiast czytać dalej.

## Wyjście komend

- Domyślnie `--limit 40` pozycji i `--budget 6000` znaków. Ucięty wynik kończy się linią `pokazano N z M; dalej: --offset N` albo `obcięto do B znaków ...`. `--limit 0` daje samą liczbę (`razem: N`).
- `--json` daje zwarty JSON w jednej linii (`{ total, offset, items, next }`, `{ text }`, karta), też z `--limit` i `--budget`.
- Nieznany adres albo element: kod 1 i do 3 podpowiedzi (`Może: table/account, ...`). Nieznana flaga: kod 1 z podpowiedzią najbliższej.

## Czego nie czytać

- `index/edges.tsv` (ok. 67 tys. znaków), `entities.tsv`, `impact.tsv`, `tree.tsv` w całości.
- Katalogu `entities/<rodzaj>/` plik po pliku. Do przeglądu rodzaju: `bp list . <rodzaj>`.
- `FORMAT.md` i `index/format/*.md` przy samym czytaniu (są do edycji). `kinds/*.yaml`, gdy wystarczy `index/format/<rodzaj>.md`.
- `ui/` (stan interfejsu), `plugins/` (kod), `exports/` (składanie JSON).

## Świeżość indeksu

- Komendy `bp` liczą indeks na żywo z treści, więc zawsze są aktualne. `INDEX.md` i `index/*.tsv` mogą być stare.
- `bp index . --verify`: kod 0 = aktualny, kod 1 = nieaktualny. Gdy wolno pisać, `bp check .` odświeża indeks. Bez Node traktuj grep jako wskazówkę i potwierdzaj w pliku bytu.

## Przełączniki i warunki w odpowiedziach

- Kolumna `warunek` (`entities.tsv`, `edges.tsv`, linia w `card`, `[...]` w `refs`): `+feature/x` istnieje tylko z włączonym przełącznikiem, `-feature/x` znika z nim, `^` na końcu: warunek przodka w hierarchii. Spacja = i, `|` = lub. Przykład: `+feature/dash-deadlines +feature/start-screen^` (własny warunek i warunek przodka), `+feature/auth-local|+feature/auth-server` (byt wnoszony przez dowolny z dwóch przełączników).
- Krawędź z pustym warunkiem istnieje zawsze; krawędź z warunkiem pochodzi z nakładki przełącznika, z bytu z warunkiem albo z elementu z `when`/`unless`.
- Byty osadzone przez przełącznik (relacja `embed`) mają adres swojego rodzaju, ale leżą w pliku przełącznika: `card` pokazuje `plik:` albo listę `osadzenia`/`nakładki` z warunkiem i plikiem każdej, `show` wypisuje treść każdego osadzenia.
- Adres `alias:rodzaj/id` (projekt z `uses`) w `card`/`refs` kończy się kodem 1: uruchom komendę na katalogu tamtego projektu (ścieżka w `INDEX.md`). Kto tu wskazuje tamten byt: `grep $'\tpanel:table/workspace\t' index/edges.tsv`.
- Odpowiadając, podawaj adresy (`rodzaj/id`), żeby dało się je sprawdzić jedną komendą.

## Aplikacja (dla człowieka)

W katalogu narzędzia `npm run dev`, potem `http://127.0.0.1:4310/?project=<id projektu>` (projekt musi być w rejestrze `../projects/registry.yaml` albo `BLUEPRINT_REGISTRY`). Widok wybiera się w pasku u góry; widoki projektu wymienia `INDEX.md` (linia `Widoki UI`).

Więcej: `reference/commands.md` (pełny opis komend, formatów TSV i relacji). Specyfikacja: `docs/specs/agent-index.md` w paczce.
