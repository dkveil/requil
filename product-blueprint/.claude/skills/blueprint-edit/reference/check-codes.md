# Kody `check` i jak je naprawić

Format linii: `BŁĄD <plik>: <ścieżka pola>: <opis>. [kod]` albo `uwaga ...`. Błąd daje kod wyjścia 1.

## Błędy

| Kod | Przyczyna | Naprawa |
| --- | --- | --- |
| `project-missing` | katalog nie ma `project.yaml` | zły katalog albo dodaj `project.yaml` (`id`, `name`) |
| `yaml-syntax` | zły YAML (wcięcie, dwukropek w tekście bez cudzysłowu) | tekst z `: `, `#`, `{`, `[` na początku ujmij w `"..."` |
| `front-matter-missing`, `front-matter-shape` | plik nie zaczyna się od `---` albo frontmatter nie jest mapą | dodaj `---` na początku i po frontmatterze |
| `id-mismatch` | pole `id` inne niż nazwa pliku | ujednolić (nazwa pliku wygrywa) |
| `id-invalid` | niedozwolone znaki w id (zapis z UI i `import-json`) | litery, cyfry, `-`, `_`, `.` |
| `required` | brak pola wymaganego | dopisz pole (wymagane: `index/format/<rodzaj>.md`) |
| `type` | zły typ wartości (`oczekiwano: ...`) | popraw wartość, np. lista zamiast tekstu |
| `enum-value` | wartość spoza listy | jedna z wartości podanych w komunikacie |
| `ref-missing` | brak bytu `id` (albo z polem `by` równym wartości) wskazanego rodzaju | literówka w id, zły rodzaj albo brakujący byt do dodania |
| `ref-by-ambiguous` | odwołanie z `by` używa wartości, która powtarza się w polu `by` kilku bytów | zmień wartość pola `by` w jednym z bytów (np. kotwicę), żeby była unikalna |
| `ref-type` | puste albo nietekstowe odwołanie | wpisz `id` |
| `ref-item-owner` | `ref` z `item` bez sąsiedniego pola `ref` | dodaj pole wskazujące byt właściciela listy |
| `ref-alias` | `alias:id` z aliasem spoza `uses` | popraw alias albo dodaj `uses` w `project.yaml` |
| `uses-missing` | ścieżka z `uses` nie istnieje | popraw `path` (względem katalogu projektu) |
| `condition-unknown`, `condition-type` | warunek wskazuje nieistniejący przełącznik | id bytu rodzaju `kind` z `switches.yaml` |
| `state-value` | `state` spoza `built`, `planned`, `concept` | popraw wartość |
| `evidence-type` | `evidence` nie jest listą obiektów z tekstami | `evidence: [{ file: src/a.ts, note: ... }]` |
| `aliases-type` | `aliases` nie jest listą tekstów | `aliases: [nazwa, inna]` |
| `link-missing` | wikilink do nieistniejącego bytu albo elementu listy (`[[rodzaj/id#lista.klucz]]`) | popraw `[[rodzaj/id]]` albo klucz elementu |
| `link-alias` | wikilink `[[alias:rodzaj/id]]` z aliasem spoza `uses` | popraw alias (komunikat wymienia aliasy z `uses`) |
| `kind-unknown` | katalog `entities/<x>/` bez `kinds/<x>.yaml` | dodaj rodzaj albo przenieś pliki |
| `kind-duplicate` | ten sam rodzaj zdefiniowany w dwóch plikach `kinds/` | zostaw jeden plik |
| `kind-id-mismatch` | `id` w `kinds/<x>.yaml` różne od nazwy pliku | ujednolić |
| `kind-ref-unknown` | pole rodzaju wskazuje nieistniejący rodzaj | popraw `kind`/`kinds` |
| `kind-ref-option` | opcja `ref` wskazuje pole, którego nie ma w rodzaju docelowym (`by`, lista z `item` przy `separator`) | popraw nazwę pola w definicji |
| `view-config` | konfiguracja widoku nie przechodzi schematu | komunikat podaje ścieżkę klucza; skill `blueprint-views` |
| `view-type-unknown` | nieznany `type` widoku w projekcie bez pluginów | `graph`, `tree`, `doc`, `list` albo dodaj plugin |
| `switches-config`, `requires-cycle` | zły `switches.yaml` albo cykl w `requires` | `docs/specs/switches.md` |
| `details-config` | zły `details.yaml` | `docs/specs/details.md` |
| `plugin-not-found`, `plugin-load`, `plugin-invalid` | ścieżka z `plugins`, błąd wczytania albo zły eksport modułu pluginu | skill `blueprint-plugin` |
| `plugin-rule-error` | reguła pluginu rzuciła wyjątek (komunikat ma id reguły) | popraw regułę |
| `plugin-rule-invalid` | reguła zwróciła znaleziska spoza schematu (`level`, `code`, `message`) | popraw regułę |
| `import-duplicate` | `import-json`: dokument ma dwa obiekty o tym samym id | popraw dokument |
| `index-stale` | tylko przy `--no-write`: indeks nieaktualny | `bp check .` bez flagi |

## Ostrzeżenia

| Kod | Przyczyna | Naprawa |
| --- | --- | --- |
| `id-missing` | rodzaj z `idField`, a plik nie ma tego pola | dopisz `id: <nazwa pliku>` |
| `order-missing` | byt spoza `_order.yaml` | dopisz id do `_order.yaml` |
| `order-unknown`, `order-duplicate` | `_order.yaml` wymienia brakujący byt albo dwa razy ten sam | usuń wpis |
| `unknown-key` | klucz spoza definicji rodzaju | literówka albo pole do dodania w `kinds/` (nie dodawaj bez prośby) |
| `state-without-evidence` | `state: built` bez `evidence` | dodaj dowód albo zmień stan na `planned` |
| `evidence-key`, `evidence-empty` | zły klucz albo wpis bez `file`/`commit`/`endpoint` | popraw wpis |
| `ref-item-missing` | `item` wskazuje element, którego nie ma | sprawdź nazwę elementu (może go dopisywać przełącznik) |
| `ref-loose-suspect` | pole `ref` z `loose: true` ma wartość `słowo<separator>słowo`, a początek nie jest id żadnego bytu | prawdopodobna literówka w id (np. `acount.status`); popraw albo zostaw, jeśli to zwykły tekst |
| `ref-alias-unloaded` | projekt z `uses` nie wczytany | sprawdź ścieżkę |
| `children-multi-parent` | to samo dziecko u kilku rodziców | zostaw jednego rodzica |
| `duplicate-id` | ten sam byt zdefiniowany w kilku miejscach (np. dwa `embed`) | zmień id albo dodaj nakładkę `merge` |
| `section-line`, `section-duplicate` | linia sekcji listy bez `- ` albo powtórzony nagłówek | popraw treść |
| `link-ambiguous` | wikilink bez rodzaju pasuje do kilku bytów | pisz `[[rodzaj/id]]` |
| `summary-empty` | szablon `summary` rodzaju daje pusty opis | uzupełnij pole albo dodaj wariant szablonu |
| `summary-short` | opis krótszy niż 20 znaków | dodaj kontekst w szablonie (rodzic, tor, rodzaj) |
| `summary-long` | opis dłuższy niż 160 znaków | przytnij pole filtrem `cut` w szablonie (np. `{summary\|cut:120}`) |
| `summary-duplicate` | dwa byty jednego rodzaju mają ten sam opis | dodaj do szablonu pole, które je odróżnia |
| `switches-missing` | warunki są, ale brak `switches.yaml` z `kind` | dodaj `switches.yaml` albo usuń warunki |
| `view-missing`, `view-id-mismatch` | `project.yaml` wymienia brakujący widok, id inne niż plik | popraw |
| `importer-plugin-missing`, `importer-missing` | wpis `importers` wskazuje brakujący plugin albo importer | popraw `project.yaml` |
| `import-key-missing`, `import-key-unknown` | `import-json`: dokument bez klucza z eksportu albo z kluczem spoza eksportu | sprawdź dokument i `exports/<nazwa>.yaml` |
