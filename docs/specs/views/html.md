# Widok `html` (strona dowolna)

Zakładka z dowolną treścią HTML. Służy do dokumentacji i stron, których nie da się złożyć z danych: agent pisze plik HTML, aplikacja go pokazuje. Kod: `product-blueprint/src/features/html-view/`.

## Pliki

```yaml
# views/notes.yaml
id: notes
name: Notes
type: html
```

Treść leży obok, w `views/notes.html` (albo w pliku wskazanym kluczem `file`, ścieżka względem katalogu projektu). Loader dokleja ją do definicji widoku jako pole `html`; reguła działa dla każdego typu widoku, więc plugin też może z niej korzystać.

## Zachowanie

- Strona działa w ramce `iframe` z `sandbox="allow-scripts"`: skrypty i style strony działają, ale strona nie ma dostępu do aplikacji ani do jej pochodzenia.
- Aplikacja dokleja podstawowy arkusz (czcionka, marginesy, tabele) i kolory motywu jako zmienne CSS: `--bp-bg`, `--bp-surface`, `--bp-text`, `--bp-muted`, `--bp-line`, `--bp-accent`. Strona bez własnych stylów wygląda jak reszta aplikacji, także w motywie ciemnym.
- Link do bytu: `<a data-entity="rodzaj/id">tekst</a>`. Kliknięcie przenosi do pierwszego widoku, który pokazuje ten rodzaj (to samo `navigate`, co w pozostałych widokach).
- Pusty albo brakujący plik HTML daje komunikat z nazwą pliku do uzupełnienia.

## Zakładki: dodawanie i menu

Przycisk „+” w pasku zakładek otwiera menu typów: Board (`graph`), Tree (`tree`), List (`list`), Document (`doc`), HTML page (`html`). Po wyborze typu okno pyta o nazwę i, zależnie od typu, o rodzaje bytów albo byt źródłowy. Serwer zapisuje `views/<id>.yaml` z konfiguracją startową (`src/core/views/starter-view.ts`) i dopisuje widok do `views` w `project.yaml`:

- `graph`: karta `list` na każdy wybrany rodzaj, kolor rodzaju, krawędzie z list obiektów z polem `ref` do wybranych rodzajów, układ `mode: kinds`.
- `tree`: hierarchia po polach `ref` z `parent: true`; typ jest niedostępny, gdy żaden rodzaj takiego pola nie ma.
- `list`: kolumny nazwa, rodzaj, stan, opis.
- `doc`: nagłówek, opis i sekcja na każdą listę tekstów bytu źródłowego; typ jest niedostępny w projekcie bez bytów.
- `html`: strona startowa z instrukcją w komentarzu.

Prawy przycisk na zakładce (także Shift+F10 i klawisz menu; F2 zmienia nazwę) otwiera menu: Rename, Duplicate, Move left, Move right, Copy file path, Delete (z potwierdzeniem drugim kliknięciem). Zmiana nazwy zapisuje klucz `name` przez Document API biblioteki `yaml`, więc komentarze i kolejność kluczy w pliku widoku zostają. Duplikat kopiuje plik widoku, stronę HTML i zapisany układ planszy.

API: `POST /api/projects/<id>/views` (nowy widok), `PUT /api/projects/<id>/views` (kolejność), `PATCH`, `POST` (duplikat) i `DELETE` na `/api/projects/<id>/views/<widok>`.
