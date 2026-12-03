# Format plików projektu i CLI

Uzupełnienie rozdziałów 3, 4, 5, 9 i 10 specu (`product-blueprint-spec.md`). Opisuje to, co robi kod w `src/core/format`, `src/core/bundle`, `src/core/lint`, `src/core/assemble`, `src/core/agent-docs`, `src/server/project-fs` i `src/cli`.

## Plik bytu

`entities/<rodzaj>/<id>.md`:

```markdown
---
id: client-removal
name: Usunięcie konta klienta
related: []
question:
context:
options:
  - { label: Zakończyć powiązanie, effect: Historia biura zostaje. }
recommendation:
---

Wolna notatka: tekst przed pierwszą sekcją.

## Pytanie

Co robimy z powiązaniami klienta?

## Kontekst

- Pierwszy punkt.
- Drugi punkt.

## Rekomendacja

Zakończyć z przyczyną.
```

Zasady zapisu (to robi `serializeEntityFile`):

- Frontmatter zapisany bez zawijania linii. Kolejność kluczy jest kolejnością pól w danych i w eksporcie JSON.
- Lista małych map samych skalarów jest zapisywana w stylu flow, jedna mapa w linii (`- { name: id, type: bigint, pk: true }`). Mapa jest mała, gdy jej zapis ma do około 120 znaków. Lista, w której choć jeden element jest za długi albo ma zagnieżdżenia, zostaje w stylu blokowym.
- Pole z sekcją (`sections` w rodzaju) trafia do treści, jeśli da się je zapisać bez straty. W przeciwnym razie zostaje we frontmatterze. Bez straty znaczy: tekst bez nowej linii, bez spacji na brzegach i nie zaczyna się od `#`; lista niepustych takich tekstów. Pole zagnieżdżone (`details.today`) trafia do treści tylko razem z całym obiektem `details`, gdy każdy jego klucz ma sekcję i każdą wartość da się zapisać.
- Pole przeniesione do treści zostawia we frontmatterze zaślepkę `klucz:` w swoim miejscu. Kolejność podkluczy (`today`, `value`, ...) wynika z kolejności sekcji w pliku.
- Sekcja z nagłówkiem i bez treści to `[]` albo `''`. Brak nagłówka to brak pola. Zaślepka bez żadnej sekcji znika przy wczytaniu.
- Wartość `null` w polu z sekcją nie przeżyje zapisu (zaślepka bez sekcji to brak pola).

Zasady odczytu (`parseEntityFile`):

- Nagłówek sekcji to linia `## Tekst`. Sekcja zadeklarowana w rodzaju jest czytana według typu: `list` (każda niepusta linia `- tekst` to jeden string; linia bez `- ` też jest brana, z ostrzeżeniem) albo `text` (niepuste linie złączone spacją).
- Tekst przed pierwszym nagłówkiem i sekcje spoza definicji to wolne notatki (`notes`). Nie trafiają do danych ani eksportu, zapis je zachowuje.

Edycja (`patchEntityFile`, `patchEntity`): `set` (ścieżka z kropkami, np. `screen.title` albo `fields.2.name`), `unset`, `sections` (`pole: wartość` albo `null`, żeby usunąć sekcję). Zmienia tylko wskazane klucze przez Document API biblioteki `yaml`: komentarze YAML, kolejność kluczy, wolne notatki i pozostałe sekcje zostają. Między blokami treści zostaje dokładnie jedna pusta linia.

## Rodzaj bytu: rozszerzenia

- `idFrom`: szablon id dla rodzaju z `idField: false`, używany przy imporcie JSON, np. `"{source}-{table}"`. Wynik przechodzi przez slugify (do 48 znaków), a powtórzenia dostają `-2`, `-3`.
- `summary`: szablon opisu bytu w `index/entities.tsv` (silnik `core/template`): string albo lista wariantów (wygrywa pierwszy wariant z wypełnionymi polami). Podstawia `{pole}` i `{pole.podpole}`, przechodzi przez odwołania (`{lane.name}`), zna filtry `|join`, `|count`, `|label` i `|cut:N` (ucina tekst do N znaków na granicy słowa, dopisuje `...`; filtry można łączyć, np. `{areas|join|cut:130}`). Pusty wynik to ostrzeżenie `summary-empty`, opis krótszy niż 20 znaków `summary-short`, dłuższy niż 160 `summary-long`, ten sam opis w dwóch bytach jednego rodzaju `summary-duplicate`.

## Hierarchia przez odwołanie do rodzica (`ref` z `parent: true`)

```yaml
stage: { type: ref, kind: stage, parent: true }
```

Pole najwyższego poziomu rodzaju typu `ref` z `parent: true` wskazuje rodzica bytu. Indeks dla agentów buduje z niego hierarchię tak samo jak z pola `children` rodzica: `index/tree.tsv`, `path`, `subtree`, warunki dziedziczone po przodkach (`^`) i linia "Hierarchie" w `INDEX.md` (`decision.stage -> stage (rodzic)`). Krawędź w `edges.tsv` zostaje relacją `ref` (dziecko -> rodzic). Rdzeń czyta tę opcję z definicji rodzaju, bez zależności od widoków; widok `tree` z kluczem `parent: <pole>` powinien wskazywać to samo pole. Ustawione w `projects/product-model` i szablonie `templates/product-model` (pole `stage`).

## Odwołanie do elementu listy (`ref` z `item`)

```yaml
links:
  type: list
  of:
    type: object
    fields:
      table: { type: ref, kind: table }
      field: { type: ref, kind: table, item: fields.name }
```

`item: <lista>.<klucz>` znaczy: wartość to `klucz` jednego z elementów listy `<lista>` w bycie wskazanym przez sąsiednie pole `ref` tego samego rodzaju (tu `table`). Gdy lista to lista tekstów, `item` to sama nazwa listy. Lint:

- brak sąsiedniego pola wskazującego byt: błąd,
- brak elementu: ostrzeżenie, bo element może dopisywać nakładka innego bytu. Lint nie ostrzega, gdy ten sam byt sam dopisuje element w polu `map` z kluczami tego rodzaju (np. funkcja dopisuje pole do tabeli i jednocześnie się do niego odwołuje).

## Odwołania typowane (`ref` z `by`, `also`, `separator`, `loose`)

```yaml
ref: { type: ref, kind: step, by: anchor, also: [landing] }
target: { type: ref, kind: table, item: fields.name, separator: ".", loose: true }
```

- `by: <pole>`: wartość wskazuje byt rodzaju docelowego, którego pole `<pole>` ma tę wartość (zamiast `id`). Lint zgłasza brak takiego bytu (`ref-missing`) i wartość, która powtarza się w polu `<pole>` kilku bytów rodzaju docelowego, gdy jakieś odwołanie jej używa (`ref-by-ambiguous`, błąd), indeks daje krawędź `ref` do znalezionego bytu, szablony (`{ref.title}`) i `findReferenced` idą po tym polu. Pole `by` musi istnieć w rodzaju docelowym (`kind-ref-option`).
- `also: [wartość, ...]`: wartości dozwolone, które nie są bytem (np. kotwica rozwiązywana przez widok). Lint ich nie zgłasza, indeks nie tworzy krawędzi.
- `separator: "<znak>"` (z `item: <lista>.<klucz>`): wartość to `id<znak>element` w jednym tekście, np. `account.email`. Byt to najdłuższy przedrostek przed separatorem, który jest id bytu (id może zawierać separator). Element jest sprawdzany w liście `<lista>` po kluczu `<klucz>`; brak elementu to ostrzeżenie `ref-item-missing`, chyba że element dopisuje dowolny byt w polu `map` z kluczami tego rodzaju (nakładka przełącznika). Krawędź w indeksie: `item` do `rodzaj/id#<lista>.<element>`, a gdy wartość to samo `id`, `ref` do `rodzaj/id` (każdy cel z `#` ma relację `item`).
- `loose: true`: dopuszcza zwykły tekst. Wartość pusta albo taka, która nie zaczyna się od id istniejącego bytu, jest pomijana bez znaleziska i bez krawędzi. Element to wtedy początkowe znaki klucza (litery, cyfry, `_`, `-`), więc `workspace.started_at (fallback)` wskazuje element `started_at`. Wartość postaci `słowo<separator>słowo` bez spacji, której początek nie jest id żadnego bytu, daje ostrzeżenie `ref-loose-suspect` (prawdopodobna literówka, np. `acount.status`).
- Pole `ref` z `separator` i `required` może być kluczem naturalnym elementu listy (jak pole `string`).
- Edytor w UI: lista wartości dla pola z `by` to wartości tego pola w bytach docelowych plus `also` (`refOptionValues` z `@core/data`).

## Lint (`checkProject`, `lintBundle`, `checkBundle`)

`checkBundle` = znaleziska wczytywania (`bundle.findings`) i lintu. `checkProject` (`@core/views`) = `checkBundle` + walidacja `switches.yaml` (schemat i cykle w `requires`: błąd `requires-cycle`) + `details.yaml` + konfiguracja każdego widoku. Tej jednej funkcji używa CLI `check` i panel znalezisk w UI (liczona raz na wczytanie projektu). Lint sprawdza:

- składnię YAML, schemat `project.yaml`, rodzajów i widoków; id rodzaju i widoku zgodne z nazwą pliku,
- id bytu: poprawna nazwa pliku (litery, cyfry, `-`, `_`, `.`, bez kropki na początku, do 96 znaków), pole `idField` równe nazwie pliku. Ten sam wzorzec obowiązuje przy zapisie: tworzenie bytu z UI i `import-json` odrzucają niepoprawne id błędem `id-invalid` i niczego nie zapisują,
- `_order.yaml`: nieznane id, powtórzenia, byty spoza listy (ostrzeżenia),
- typy pól, pola wymagane, wartości `enum`, nieznane klucze (ostrzeżenie, chyba że `open: true`),
- każde `ref` (także z `by`, `also`, `separator`, `loose`), `children` i klucze `map` z `keys`; odwołania `alias:id` do projektów z `uses` (nieznany alias: błąd, niewczytany projekt: ostrzeżenie),
- byty `embed` są rejestrowane jako byty swojego rodzaju, więc można się do nich odwoływać; powtórzone id ostrzega, chyba że `switches.yaml` ma nakładkę `merge` dla tego rodzaju,
- dziecko wskazane przez kilku rodziców (ostrzeżenie),
- pola wspólne na każdym poziomie: `state` z listy, `state: built` bez `evidence` (ostrzeżenie), kształt `evidence`, `aliases` jako lista tekstów, warunki (`conditions.when` i `conditions.unless`) wskazujące istniejący byt rodzaju `kind` z `switches.yaml`. Gdy projekt używa warunków obecności, a nie ma `switches.yaml` z polem `kind`, warunki nie są sprawdzane (ostrzeżenie `switches-missing`). Projekt bez warunków nie dostaje tego ostrzeżenia.

## Eksport JSON (`exports/<nazwa>.yaml`)

```yaml
indent: 1
root:
  - { key: tables, kind: table }
  - { key: choices, kind: choice, as: map }
  - { key: tree, kind: step, roots: true }
  - { key: migration, kind: migration, as: single, id: plan }
ids: {}
```

- `as: list` (domyślnie): tablica bytów w kolejności `_order.yaml`; `roots: true` bierze tylko byty, które nie są niczyim dzieckiem.
- `as: map`: obiekt `id -> dane` (pole `idField` jest pomijane).
- `as: single`: jeden byt (`id`) jako obiekt.
- Pola `children` są rozwijane rekurencyjnie do pełnych obiektów w miejscu klucza.
- `indent`: wcięcie `JSON.stringify`.
- `ids`: opcjonalne szablony id per rodzaj, ważniejsze niż `idFrom` z rodzaju.

`assemble` składa dokument, `disassemble` rozkłada go z powrotem na byty i kolejności. Kolejność kluczy każdego obiektu przechodzi w obie strony bez zmian.

## CLI

`node bin/blueprint.mjs <komenda>` albo `npm run blueprint -- <komenda>`:

- `check <katalog> [--no-write]`: `checkProject` (wczytanie, walidacja, lint, `switches.yaml`, `details.yaml`, widoki) i reguły pluginów (wczytanie i każda reguła osobno: wyjątek reguły to błąd `plugin-rule-error` z id reguły, znaleziska spoza schematu `plugin-rule-invalid`), wikilinki i streszczenia (`link-missing`, `link-alias`, `link-ambiguous`, `summary-*`), wypisanie znalezisk, zapis indeksu dla agentów (`INDEX.md`, `FORMAT.md`, `index/`). `--no-write` nie pisze i zgłasza `index-stale`, gdy indeks jest nieaktualny. Kod 1, gdy są błędy.
- `export <katalog> <nazwa> [--out plik]`: dokument JSON na wyjście albo do pliku.
- `import-json <katalog> <nazwa> <plik.json | plik.html#idSkryptu>`: rozkłada dokument na pliki bytów. Usuwa i zapisuje na nowo pliki `.md` i `_order.yaml` tylko rodzajów objętych eksportem (rodzaje z `root` i ich `children`). Wolne notatki istniejących plików o tym samym id zostają.
- `index <katalog> [--verify]`: tylko zapis indeksu; `--verify` niczego nie pisze i kończy się kodem 1, gdy indeks jest nieaktualny.
- `find`, `list`, `show`, `card`, `refs`, `path`, `subtree`, `impact`: zapytania dla agentów, `new`: nowy projekt; opis w [agent-index.md](agent-index.md).
- `concept <project dir> [concept id] [--features a,b,c | --selected]`: the list of concepts or the brief of one concept; see [concepts.md](concepts.md).
- Każda komenda ma listę dozwolonych flag (`src/cli/command-flags.ts`); nieznana flaga kończy się kodem 1 i podpowiada najbliższą.

Indeks dla agentów ([agent-index.md](agent-index.md)): `INDEX.md` (mapa projektu z przepisami i linią `Źródło: sha256:<12>`), `FORMAT.md` (zasady wspólne formatu), `index/format/<rodzaj>.md` (pola rodzaju po jednej linii i przycięty przykład), `index/entities.tsv`, `index/edges.tsv`, `index/tree.tsv`, `index/impact.tsv`. Wszystkie są deterministyczne (bez dat), więc diff pokazuje tylko realne zmiany. Wczytywanie projektu i obserwowanie zmian pomijają `index/`, `INDEX.md` i `FORMAT.md`.

`project.yaml` może włączyć wzmianki (niepodlinkowane id w tekście, relacja `mention`): `index: { mentions: { kinds: [table], compoundOnly: true } }`. Wikilinki `[[rodzaj/id]]` i `[[rodzaj/id|tekst]]` w sekcjach, wolnych notatkach i polach `text` dają relację `link`.

## Test bezstratności

`npm run test:roundtrip`: składa `projects/accountant-panel` eksportem `schema` i porównuje co do bajta ze skryptem `schema` z `reference/accountant-panel/db-playground.html`; sprawdza, że `parse -> serialize` każdego pliku bytu daje identyczny plik, oraz że `patchEntityFile` zachowuje komentarze, kolejność kluczy i notatki.
