# Komendy zapytań i pliki indeksu

`bp` = `node <narzędzie>/bin/blueprint.mjs` (ścieżkę podaje `INDEX.md` projektu). Wszystkie komendy: `bp <komenda> <katalog projektu> ...`. Zapytania nie czytają `index/`, liczą wszystko z treści. Flaga spoza listy komendy kończy się kodem 1 i podpowiedzią najbliższej.

## Wspólne flagi zapytań

| Flaga | Domyślnie | Znaczenie |
| --- | --- | --- |
| `--limit N` | 40 (`card`: 12 adresów na grupę) | ile pozycji; `0` = tylko liczba (`razem: N`) |
| `--offset N` | 0 | od której pozycji |
| `--budget ZNAKI` | 6000 | twardy limit znaków wyjścia (także JSON) |
| `--json` | nie | zwarty JSON w jednej linii: `{ total, offset, items, next }`, `{ text }` albo karta |

## Komendy

| Komenda | Wynik (linia) |
| --- | --- |
| `find . <tekst> [--kind r]` | `adres<TAB>opis<TAB>miejsce trafienia` (id, alias, opis albo pole; element listy po kluczu, np. `columns.id.note`); nieznany rodzaj: kod 1 |
| `list . <rodzaj>` | `adres<TAB>opis` każdego bytu rodzaju w kolejności kolekcji; nieznany rodzaj: kod 1 i lista rodzajów |
| `card . <adres>` | `adres:`, `opis:`, `warunek:`, `plik:` (albo `osadzenia`/`nakładki` z plikiem i warunkiem każdej), `wskazuje:`, `wskazywany przez:` (grupy `relacja rodzaj (liczba): adresy`; ucięta grupa podpowiada `reszta: bp refs ...`), hierarchia, wpływ dla przełącznika |
| `card . <rodzaj/id#lista.klucz>` | karta elementu: tylko krawędzie do tego elementu i z jego pól |
| `refs . <adres> --in` | nagłówek `do: <adres>`, potem `z<TAB>ścieżka<TAB>relacja[<TAB>#element][<TAB>[warunek]]` |
| `refs . <adres> --out` | `ścieżka<TAB>relacja<TAB>do[<TAB>[warunek]]` |
| `refs . <adres>` | obie strony: `z<TAB>ścieżka<TAB>relacja<TAB>do[<TAB>[warunek]]` |
| `refs ... --rel R --kind K` | tylko relacja R (`ref`, `child`, `key`, `item`, `embed`, `when`, `unless`, `link`, `mention`) i drugi koniec rodzaju K |
| `refs . <rodzaj/id#lista.klucz>` | tylko krawędzie do elementu (`--in`) i z jego pól (`--out`); nieistniejący element: kod 1 z podpowiedzią |
| `path . <adres>` | `głębokość<TAB>adres<TAB>opis` od korzenia do bytu |
| `subtree . <adres> [--depth N]` | wcięta lista potomków (domyślnie 3 poziomy); `[+N]` = liczba dzieci ukrytych głębiej |
| `impact . <id przełącznika>` | nazwa, `koszt:`, potem niepuste grupy `## Grupa (N)` i linie `tekst<TAB>adres celu` |
| `concept .` | concepts (`concepts/<id>.yaml`, named sets of switches): `id<TAB>status<TAB>switch count<TAB>name`; the shared query flags do not apply |
| `concept . <concept id> [--features a,b,c \| --selected]` | brief of the concept (Markdown, printed whole, no `--budget`): scope, then per switch its cost, requirements, open questions, impact and its whole file, then the list of files to read; `--features` narrows it to the given switches, `--selected` to the ones the user has switched on in the app (`ui/state.json`); unknown concept or an id outside it: exit code 1 |
| `show . <adres>` | cały plik bytu; byt z kilkoma osadzeniami albo nakładkami: treść każdego z nagłówkiem `osadzony w ...` |
| `show . <adres> --brief` | pola proste, listy jako `lista (N)`, sekcje z rozmiarami |
| `show . <adres> --sections "Pytanie,Kontekst"` | tylko wybrane sekcje (po nagłówku) |
| `show . <rodzaj/id#lista.klucz>` | sam element listy (też `#lista.N` po numerze) |
| `index . --verify` | `Indeks aktualny (...)`, kod 0, albo `BŁĄD indeks nieaktualny ...`, kod 1 |
| `check . [--no-write]` | walidacja i znaleziska; bez flagi odświeża `INDEX.md`, `FORMAT.md` i `index/` |
| `new <katalog> --id <id> --name <nazwa> [--template t \| --copy <projekt>] [--registry plik]` | zakłada projekt (skill `blueprint-new-project`) |

## Pliki indeksu (generowane, nie edytuj)

| Plik | Kolumny |
| --- | --- |
| `index/entities.tsv` | `adres`, `opis`, `stan`, `warunek` |
| `index/edges.tsv` | `z`, `ścieżka`, `relacja`, `do`, `warunek` (pusty = krawędź bezwarunkowa) |
| `index/tree.tsv` | `adres`, `głębokość` (korzeń 0), `przodkowie` (` > `) |
| `index/impact.tsv` | `przełącznik`, `obszar` (grupa linii wpływu, np. baza albo ścieżki; to nie grupa przełączników z `switches.yaml`), `cel`, `tekst` |
| `index/format/<rodzaj>.md` | pola rodzaju po jednej linii i przycięty przykład |

Warunek: `+rodzaj/id` (tylko z przełącznikiem), `-rodzaj/id` (znika z nim), `^` (warunek przodka w hierarchii); spacja = i, `|` = lub (np. `+feature/a|+feature/b +feature/c^`).

## Relacje w `edges.tsv`

| Relacja | Skąd |
| --- | --- |
| `ref` | pole typu `ref` do całego bytu (także w listach i obiektach, także z `by`) |
| `item` | odwołanie do elementu listy: cel zawsze `rodzaj/id#lista.klucz` (`ref` z `item` albo z `separator`) |
| `child` | pole `children` (rodzic -> dziecko) |
| `key` | klucz mapy z `keys` (np. przełącznik dopisuje pola do tabeli) |
| `embed` | byt osadzony w polu `embed` (np. tabela dodawana przez przełącznik) |
| `when`, `unless` | warunek obecności wskazujący przełącznik (nazwy pól z `conditions` w `project.yaml`) |
| `link` | wikilink `[[rodzaj/id]]` albo `[[rodzaj/id#lista.klucz]]` w prozie; z wolnych notatek ścieżka `(notatki)` |
| `mention` | niepodlinkowane id w tekście (proza, bez list wartości słownikowych), tylko gdy `project.yaml` ma `index.mentions` |

Kolumna `ścieżka` to ścieżka pola w bycie źródłowym z kluczem naturalnym elementu listy (np. `fields.workspace_id.fk`). Lista bez klucza nie dodaje segmentu. Odwołania do nieistniejących bytów nie trafiają do `edges.tsv` (zgłasza je `check`).

## Grep bez wielkich odczytów (bash)

- `grep -E $'\ttable/account(#[^\t]*)?\t' index/edges.tsv`: kto wskazuje (także na elementy listy).
- `awk -F'\t' '$5!=""' index/edges.tsv`: krawędzie istniejące tylko z przełącznikiem.
- `grep $'^feature/self-signup\t' index/impact.tsv`: wpływ przełącznika.
- `grep -c '^step/' index/entities.tsv`: ile bytów rodzaju.
- `grep -E $'[+-]feature/self-signup\\^?([ |]|$)' index/entities.tsv`: byty zależne od przełącznika.
- W PowerShell: `Select-String -Path index/edges.tsv -Pattern "\ttable/account(#[^\t]*)?\t"`.
