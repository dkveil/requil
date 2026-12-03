# Format projektu: Demo product

Plik generowany przez `blueprint index` i `blueprint check`. Nie edytuj ręcznie. Przed edycją bytu przeczytaj też format jego rodzaju.

## Plik bytu

- Jeden byt to plik `entities/<rodzaj>/<id>.md`: frontmatter YAML z danymi, potem sekcje `## Nagłówek` zadeklarowane w rodzaju. Nazwa pliku to id (litery, cyfry, `-`, `_`, `.`).
- Kolejność kluczy frontmattera jest kolejnością pól w danych i w eksporcie JSON: nie przestawiaj kluczy.
- Klucz bez wartości (np. `details:`) wyznacza miejsce pola przeniesionego do sekcji. Sekcja `list` to punkty `- tekst`, sekcja `text` to akapit.
- Tekst przed pierwszą sekcją i nagłówki spoza rodzaju to wolne notatki: zapis je zachowuje, nie trafiają do danych ani eksportu.
- Kolejność bytów rodzaju: `entities/<rodzaj>/_order.yaml` (nowy byt dopisz do listy).

## Pola wspólne (na bycie i na każdym obiekcie)

- `state`: built, planned albo concept; `state: built` wymaga `evidence`.
- `evidence`: lista `{ file | commit | endpoint, note }`.
- `when`: id przełącznika; obiekt istnieje tylko, gdy przełącznik jest włączony.
- `unless`: id przełącznika; obiekt znika, gdy przełącznik jest włączony.
- `aliases`: lista dodatkowych nazw bytu (szukanie w `find`, wzmianki).

## Odwołania i adresy

- Pole `ref` zawiera id bytu wskazanego rodzaju; `alias:id` wskazuje byt projektu z `uses`.
- Pole `children` to lista id dzieci, a pole `ref` z `parent: true` wskazuje rodzica (hierarchia). Mapa z `keys` ma za klucze id bytów. `ref` z `item` wskazuje element listy w bycie z sąsiedniego pola `ref`; z `separator` wartość to `id.element` w jednym tekście. `by` wskazuje byt po wartości jego pola zamiast `id`, `also` to wartości dozwolone, które nie są bytem.
- Pole `embed` zawiera cały byt innego rodzaju; indeks pokazuje go pod adresem tego rodzaju.
- Adres w indeksie i CLI: `rodzaj/id`; element listy `rodzaj/id#lista.klucz`; byt projektu powiązanego `alias:rodzaj/id`.
- Klucz elementu listy to pierwsze wymagane pole tekstowe elementu, gdy wartości wyglądają jak id i są unikalne (np. nazwa kolumny). Lista bez klucza nie dodaje segmentu do ścieżki; element pokazuje wtedy numer (`#lista.0`).

## Linki w tekście

- Wikilink `[[rodzaj/id]]`, `[[rodzaj/id#lista.klucz]]` albo `[[rodzaj/id|tekst]]` w sekcjach, wolnych notatkach i polach typu `text`; w kodzie (odwrotne apostrofy) nie jest linkiem. `check` zgłasza link do nieistniejącego bytu albo elementu (`link-missing`) i nieznany alias (`link-alias`); link bez rodzaju działa, gdy id jest jednoznaczne.
- Wzmianki (niepodlinkowane id w tekście) są wyłączone; włącza je `index.mentions` w `project.yaml`.

## Edycja

- Treść: `entities/`, `kinds/`, `project.yaml`, `switches.yaml`, `views/`, `exports/`.
- Nie edytuj: `INDEX.md`, `FORMAT.md`, `index/` (generowane) ani `ui/` (stan interfejsu).
- Po edycji uruchom `blueprint check <katalog>`: waliduje odwołania i odświeża indeks.

## Format rodzajów

- `endpoint` Endpoint: `index/format/endpoint.md`
- `feature` Feature: `index/format/feature.md`
- `screen` Screen: `index/format/screen.md`
- `stage` Stage: `index/format/stage.md`
- `table` Table: `index/format/table.md`
