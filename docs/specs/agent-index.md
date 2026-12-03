# Indeks dla agentów

Uzupełnia rozdział 9 specu. Podstawa: research i pomiary w [../research/agent-indexing.md](../research/agent-indexing.md).

## 1. Problem

Pomiar na `accountant-panel` (tokeny liczone jako znaki / 3,5):

- 234 pliki bytów to ok. 51,7 tys. tokenów.
- Dotychczasowe `INDEX.md` i `FORMAT.md` to razem 17,8 tys. tokenów, czyli jedna trzecia treści, a agent czytał je w całości.
- Pytanie "które byty odwołują się do tabeli `account`" wymagało przeczytania 46 plików (20,8 tys. tokenów), bo odwołania wsteczne nie były nigdzie zapisane.

## 2. Zasady

1. Warstwy i ujawnianie progresywne: mała mapa, potem spisy do grepa, potem plik bytu. Agent nigdy nie musi czytać spisu w całości.
2. Jeden fakt w jednej linii, kolumny rozdzielone tabulatorem. TSV jest najtańszym formatem dla tych danych (lista krawędzi: 12,5 tys. tokenów jako TSV, 14,8 tys. jako tabela Markdown, 19,0 tys. jako YAML, 20,4 tys. jako JSONL).
3. Adres zamiast ścieżki. Ścieżka pliku wynika z adresu, więc indeks jej nie powtarza.
4. Indeks jest pochodną treści: generowany, deterministyczny (bez dat), z odciskiem źródeł. Odwołań wstecznych nie dopisujemy do plików bytów.
5. Bez języka zapytań: komendy CLI mają stałe znaczenie i kilka flag. Te same komendy staną się narzędziami MCP.
6. Bez indeksu wektorowego i bez bazy: pliki tekstowe, grep i CLI.

## 3. Adres bytu

- `rodzaj/id`: byt. Plik: `entities/<rodzaj>/<id>.md`. Zawsze z rodzajem, bo to samo `id` może istnieć w kilku rodzajach.
- `rodzaj/id#lista.klucz`: element listy w bycie, po kluczu naturalnym (np. `table/account#fields.email`), nie po numerze.
- `alias:rodzaj/id`: byt projektu wskazanego w `uses`.

## 4. Pliki generowane

Wszystkie powstają przez `blueprint index <katalog>` (robi to także `check` i serwer aplikacji po zmianie treści).

| Plik | Zawartość | Jak używać |
| --- | --- | --- |
| `INDEX.md` | Mapa projektu, poniżej 200 linii (do 1,2 tys. tokenów): opis, rodzaje z liczbą bytów i jednym zdaniem, hierarchie (pola `children` i `ref` z `parent: true`), grupy przełączników, widoki (linia tylko, gdy są), projekty z `uses` (alias -> ścieżka), rozmiary plików indeksu w tokenach, relacje obecne w `edges.tsv` ("brak", gdy projekt nie ma krawędzi), schemat adresu, legenda warunków (tylko w projektach z przełącznikami), przepisy "pytanie -> komenda albo grep" ze skrótem `bp` = `node <ścieżka narzędzia względem projektu>/bin/blueprint.mjs` (`<narzędzie>`, gdy ścieżki nie da się policzyć, np. inny dysk), linia `Źródło: sha256:<12 znaków>` | czytać w całości, zawsze jako pierwszy |
| `FORMAT.md` | Zasady wspólne formatu (ok. 1,5 tys. tokenów): plik bytu, sekcje, pola wspólne, adresy, wikilinki, kolejność, czego nie edytować | czytać przed pierwszą edycją |
| `index/format/<rodzaj>.md` | Format jednego rodzaju: pola w jednej linii każde, odwołania, wartości list, sekcje, jeden krótki przykład | czytać przed edycją bytu tego rodzaju |
| `index/entities.tsv` | `adres`, `opis`, `stan`, `warunek`: jeden byt w linii, w kolejności kolekcji | grep po id albo słowie |
| `index/edges.tsv` | `z`, `ścieżka`, `relacja`, `do`, `warunek`: jedna krawędź w linii; `warunek` pusty, gdy krawędź istnieje zawsze | `grep -E $'\t<adres>(#[^\t]*)?\t'` = kto wskazuje; `grep $'^<adres>\t'` = na co wskazuje |
| `index/tree.tsv` | `adres`, `głębokość` (korzeń = 0), `przodkowie` (adresy od korzenia rozdzielone ` > `) dla rodzajów z hierarchią (pole `children` albo pole `ref` z `parent: true`); brak pliku, gdy projekt nie ma hierarchii | grep po adresie = cała gałąź od korzenia |
| `index/impact.tsv` | `przełącznik`, `obszar` (id grupy linii wpływu z `impact.group` nakładki w `switches.yaml`, np. baza, ścieżki; to nie grupa przełączników), `cel`, `tekst`: wpływ każdego przełącznika, tylko linie z celem (tylko projekty z `switches.yaml`) | `grep $'^<adres przełącznika>\t'` |

Relacje w `edges.tsv`:

| Relacja | Znaczenie |
| --- | --- |
| `ref` | pole typu `ref` wskazujące cały byt; z `by` do bytu o wskazanej wartości pola; wartości z `also`, tekst luźny (`loose`) i odwołania do nieistniejących bytów nie dają krawędzi (te ostatnie zgłasza `check`) |
| `child` | pole typu `children` (rodzic -> dziecko) |
| `key` | klucz mapy z `keys` (np. przełącznik dopisuje pola do tabeli) |
| `item` | każde odwołanie do elementu listy, cel zawsze `rodzaj/id#lista.klucz`: `ref` z `item` bez `separator` (element bytu z sąsiedniego pola) i `ref` z `separator`, gdy wartość wskazuje element |
| `embed` | byt osadzony w polu `embed`; w `entities.tsv` ma adres swojego rodzaju i warunek przełącznika, który go wnosi |
| `when`, `unless` | warunek obecności wskazujący przełącznik (także na zagnieżdżonym obiekcie) |
| `link` | wikilink w prozie |
| `mention` | niepodlinkowana wzmianka id w tekście (tylko gdy projekt je włączy) |

Kolumna `ścieżka` to ścieżka pola w bycie źródłowym (`fields.workspace_id.fk`, `kids`, `reads.table`), z kluczem naturalnym elementu listy, gdy rodzaj go ma. Lista bez klucza nie dodaje segmentu (bez numeru pozycji), a identyczne krawędzie są scalane. Link z wolnych notatek ma ścieżkę `(notatki)`.

Klucz naturalny elementu listy: pierwsze wymagane pole typu `string` obiektu listy (dla listy `embed`: id bytu), o ile w danej liście wszystkie wartości wyglądają jak id (litery, cyfry, `_`, `.`, `-`, nie same cyfry) i są unikalne; inaczej lista nie ma klucza. `show rodzaj/id#lista.N` przyjmuje też numer pozycji.

Warunek w `entities.tsv` (i w `card`): pełny warunek obecności bytu jako koniunkcja członów rozdzielonych spacją, człon to alternatywa literałów rozdzielonych `|`. Literał: `+rodzaj/id` (pole `when`), `-rodzaj/id` (pole `unless`), z `^` na końcu, gdy pochodzi od przodka w hierarchii. Warunek bytu = jego własne `when`/`unless` i warunki wszystkich przodków (np. `+feature/dash-deadlines +feature/start-screen^`). Byt osadzony przez przełącznik ma `+<adres przełącznika>`; osadzony przez kilka przełączników ma alternatywę (`+feature/auth-local|+feature/auth-server`); byt z własnym plikiem i nakładkami z przełączników jest bezwarunkowy. `card` wymienia wszystkie osadzenia (właściciel, ścieżka, plik, warunek, opis), `show` treść każdego.

Warunek w `edges.tsv`: warunek węzła, z którego krawędź wychodzi (dla bytu osadzonego: warunek tego osadzenia, a nie całego adresu), i `when`/`unless` obiektów na ścieżce pola (np. element listy z własnym `when`). Ta sama krawędź z kilku osadzeń albo elementów ma alternatywę ich warunków; alternatywa `+x|-x` znika (krawędź bezwarunkowa).

## 5. Linki i wzmianki w prozie

- Wikilink `[[rodzaj/id]]`, `[[rodzaj/id#lista.klucz]]` albo `[[rodzaj/id|tekst]]` w sekcjach treści, wolnych notatkach i polach typu `text`. Wikilink w kodzie (`` `...` `` i bloki ```` ``` ````) nie jest linkiem. `check` zgłasza link do nieistniejącego bytu albo elementu listy (`link-missing`) i link z aliasem spoza `uses` (`link-alias`). UI pokazuje wikilink jako odnośnik do bytu (link do elementu otwiera byt, element w podpowiedzi), link `alias:rodzaj/id` jako nieklikalne odwołanie do innego projektu z nazwą aliasu. Linki trafiają do `edges.tsv` jako `link`.
- Istniejącej prozy projektu `accountant-panel` nie przepisujemy na wikilinki: zmieniłoby to eksport JSON i test bezstratności.
- Wzmianki: `project.yaml` może włączyć wyszukiwanie id wskazanych rodzajów jako całych słów w tekstach innych bytów:

```yaml
index:
  mentions:
    kinds: [table]
    compoundOnly: false   # true = tylko id złożone (z "_", "-" albo cyfrą), bo proste słowa dają szum
```

  Wynik to relacja `mention`. Domyślnie wyłączone: w pomiarze 69% wzmianek dotyczyło id będących zwykłymi słowami. Skanowana jest tylko proza: sekcje treści, wolne notatki, pola `text` i `string`; elementy list tekstów bez spacji (wartości słownikowe, np. `values: [a, b]`) i pola `enum` są pomijane.
- Pole wspólne `aliases` (lista stringów) na bycie: dodatkowe nazwy używane przez `find` i przez wzmianki.

## 6. Streszczenia

Szablon `summary` w definicji rodzaju daje kolumnę `opis`. Reguły: jedno zdanie, 40-140 znaków, z kontekstem odróżniającym byt od sąsiadów (nie sam tytuł). Szablon może być listą wariantów (silnik szablonów rdzenia), żeby byty bez tytułu też miały opis; filtr `{pole|cut:N}` ucina tekst do N znaków na granicy słowa i dopisuje `...`. `check` ostrzega: `summary-empty` (pusty opis), `summary-short` (poniżej 20 znaków), `summary-long` (powyżej 160), `summary-duplicate` (ten sam opis w dwóch bytach jednego rodzaju). Szablony obu projektów w paczce dają 0 takich ostrzeżeń.

## 7. Komendy zapytań

Wszystkie: `node bin/blueprint.mjs <komenda> <katalog projektu> ...`. Wyjście domyślnie zwięzłe, w liniach TSV albo krótkim tekście. Każda komenda ma listę dozwolonych flag; nieznana flaga kończy się kodem 1 z podpowiedzią najbliższej. Wspólne flagi zapytań: `--limit N` (domyślnie 40; w `card` limit adresów na grupę, domyślnie 12; `0` = tylko liczba `razem: N`), `--offset N`, `--budget ZNAKI` (domyślnie 6000), `--json` (zwarty JSON w jednej linii, też przycięty do `--limit` i `--budget`). Gdy wynik jest ucięty, ostatnia linia mówi `pokazano N z M; dalej: --offset N` albo `obcięto do B znaków ...`; ucięta grupa `card` podpowiada `reszta: bp refs <adres> --in|--out --rel <relacja> --kind <rodzaj>`. Zapytania liczą indeks z treści na żywo, nie czytają plików `index/`. Nieznany adres kończy się kodem 1 i podpowiada do 3 adresów (to samo id w innych rodzajach, potem najbliższe id); samo `id` bez rodzaju działa, gdy jest jednoznaczne.

| Komenda | Wynik |
| --- | --- |
| `index <katalog> [--verify]` | generuje indeks; `--verify` nie pisze, tylko porównuje odcisk i kończy się kodem 1, gdy indeks jest nieaktualny |
| `find <katalog> <tekst> [--kind rodzaj]` | byty pasujące po id, aliasie, streszczeniu albo tekście pól: `adres`, `opis`, miejsce trafienia (element listy po kluczu naturalnym, np. `columns.id.note`, numer tylko dla list bez klucza); nieznany rodzaj kończy się kodem 1 z listą rodzajów |
| `list <katalog> <rodzaj>` | wszystkie byty rodzaju w kolejności kolekcji (z osadzonymi): `adres`, `opis`; nieznany rodzaj kończy się kodem 1 z listą rodzajów |
| `show <katalog> <adres> [--brief] [--sections a,b]` | plik bytu; `--brief` to pola proste i lista sekcji z rozmiarami, `--sections` wybrane sekcje; adres z `#` pokazuje sam element listy |
| `card <katalog> <adres>` | karta kontekstu: opis, stan, warunek, plik albo lista osadzeń/nakładek, odwołania wychodzące i przychodzące pogrupowane po relacji i rodzaju (z licznikami i podpowiedzią reszty), miejsce w hierarchii, wpływ, jeśli byt jest przełącznikiem; adres `rodzaj/id#lista.klucz` daje kartę elementu |
| `refs <katalog> <adres> [--in] [--out] [--rel relacja] [--kind rodzaj]` | krawędzie bytu z warunkiem (`[warunek]` na końcu linii); `--kind` filtruje rodzaj drugiego końca; adres `rodzaj/id#lista.klucz` pokazuje tylko krawędzie do elementu i z jego pól, nieistniejący element kończy się kodem 1 z podpowiedzią |
| `path <katalog> <adres>` | przodkowie w hierarchii od korzenia |
| `subtree <katalog> <adres> [--depth N]` | potomkowie jako wcięta lista |
| `impact <katalog> <id przełącznika>` | wpływ przełącznika z kosztem; puste grupy są pomijane |
| `concept <project dir> [concept id] [--features a,b,c \| --selected]` | without an id the list of concepts, with an id the brief of the concept for a coding agent; the shared query flags do not apply, see [concepts.md](concepts.md) |

Komenda zakładająca projekt (bez UI, ta sama funkcja co `POST /api/projects`, `createProjectAt` w `src/server/registry/create-project.ts`):

```
node bin/blueprint.mjs new <katalog docelowy> --id <id> --name <nazwa> [--template <id szablonu> | --copy <katalog projektu>] [--registry <plik>]
```

- Bez `--template` i `--copy`: szablon `empty`. Szablon kopiuje cały katalog `templates/<id>/` poza bytami, `ui/` i indeksem (więc także `AGENTS.md` i `CLAUDE.md`).
- `--copy`: `project.yaml`, `kinds/`, `views/`, `switches.yaml`, `details.yaml`, `exports/`, `plugins/` wskazanego projektu, bez bytów i bez `ui/`, oraz `AGENTS.md` i `CLAUDE.md` z szablonu `empty`.
- `project.yaml` dostaje nowe `id` i `name`, bez `description`. Katalog docelowy nie może istnieć, `id` nie może być w rejestrze (kod 1).
- Rejestr: `--registry <plik>` (tworzony, gdy go nie ma) albo domyślny (`BLUEPRINT_REGISTRY` albo `../projects/registry.yaml` względem narzędzia), gdy istnieje. Wpis to ścieżka względem pliku rejestru. Bez rejestru projekt powstaje, ale nie jest dopisany.
- Na końcu komenda zapisuje indeks (`INDEX.md`, `FORMAT.md`, `index/`).

## 8. Świeżość

- Odcisk: sha256 z posortowanej listy `ścieżka + treść` wszystkich plików treści (te same pliki, które czyta wczytywanie projektu: bez `ui/`, `plugins/`, `index/`, `INDEX.md`, `FORMAT.md`), pierwsze 12 znaków, w `INDEX.md`. Projekty z `uses` nie wchodzą do odcisku.
- `check` odświeża indeks. `check --no-write` i `index --verify` porównują wszystkie pliki indeksu co do bajta z wygenerowanymi na nowo (to obejmuje odcisk, a także zmianę generatora), zgłaszają `index-stale` i kończą się kodem 1. `check` zgłasza też `link-missing` (błąd), `link-ambiguous` i `summary-empty` (ostrzeżenia).
- Serwer aplikacji odświeża indeks po każdej zmianie treści: po edycji z UI (zapis bytu przez API) i po zmianie pliku przez agenta (obserwator katalogu projektu), z opóźnieniem 400 ms liczonym od ostatniej zmiany. Pliki indeksu są pomijane przez obserwatora, więc zapis indeksu nie wywołuje kolejnego odświeżenia. Sprawdza to `npm run test:core` (`index --verify` kończy się kodem 0 po zmianie pliku i po edycji przez API).
- Błąd odświeżania w serwerze nie znika: trafia do logu serwera (`[index-refresh] <katalog>: indeks nie został odświeżony ...`), a odświeżenie jest ponawiane przy następnej zmianie treści.
- Generator sortuje po kodach znaków (bez porównań zależnych od locale), więc wynik nie zależy od systemu.
- `INDEX.md` zawiera ścieżkę narzędzia względem katalogu projektu (skrót `bp`), więc przeniesienie projektu albo narzędzia zmienia `INDEX.md` i `index --verify` zgłosi nieaktualny indeks do najbliższego `check`.
- Zasada dla agenta zapisana w `INDEX.md`: po własnej edycji uruchom `check`; bez CLI traktuj indeks jako wskazówkę i potwierdzaj w pliku bytu.

## 9. Budżety (bramka testu)

Dla `accountant-panel`:

| Pytanie | Przed | Cel po zmianie |
| --- | --- | --- |
| Start pracy: mapa projektu | 17,8 tys. tokenów (`INDEX.md` + `FORMAT.md`) | `INDEX.md` do 1,2 tys. |
| Kto wskazuje na `table/account` | 46 plików, 20,8 tys. | `refs --in` albo grep `$'\ttable/account\t'` (cały byt): do 1 tys.; grep z elementami `(#[^\t]*)?\t` (także kolumny migracji, odwołania typowane): do 1,6 tys. |
| Co zmienia `self-signup` | ok. 18 plików, 4,9 tys. | `impact`: do 600 |
| Gałąź do `step/bulk-summary` | 90 plików, 13,7 tys. | `path`: do 200 |

`refs --in` pokazuje najpierw krawędzie do całego bytu, potem do jego elementów (`#lista.klucz`).

Test `npm run test:index` sprawdza budżety, nieznane flagi, pełne warunki i osadzenia, kolumnę warunku w `edges.tsv`, relację `item` i zapytania o element, hierarchię z `parent: true` w `product-model`, wikilinki do elementów, w kodzie i z nieznanym aliasem, wzmianki bez list słownikowych, `--json`, `--limit 0`, podpowiedź reszty w `card`, `find --kind`, ostrzeżenia streszczeń i odwołań typowanych (`ref-by-ambiguous`, `ref-loose-suspect`) na kopii projektu, odwołania typowane (kolumny migracji w `refs --in table/account`, krok docelowy przejścia w `refs --out`), determinizm (dwa przebiegi dają identyczne pliki), wykrywanie nieaktualnego indeksu, zgodność krawędzi z danymi oraz komendy `list` (wszystkie byty rodzaju, stronicowanie, nieznany rodzaj) i `new` (szablon, kopia z `AGENTS.md`, wpisy w rejestrze, odrzucony duplikat id).

## 10. Poza zakresem

Indeks wektorowy, streszczenia generowane przez model, własny język zapytań, odwołania wsteczne zapisywane w plikach bytów, serwer MCP (komendy są do niego przygotowane: stałe nazwy, wynik w `--json`).
