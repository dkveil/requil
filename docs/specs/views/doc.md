# Widok `doc`: strona z bloków

Widok `doc` to zwykła przewijana strona (bez płótna, pasek zoomu ukryty) złożona z bloków. Dane czyta z jednego bytu źródłowego i z bytów, na które ten byt wskazuje (pola `children` i listy `ref`). Wszystkie teksty, nazwy pól i klasy pochodzą z pliku widoku. Kod: `product-blueprint/src/features/doc-view/`, schemat: `product-blueprint/src/core/views/doc-view.schema.ts`.

## Klucze najwyższego poziomu

| Klucz | Wymagany | Znaczenie |
| --- | --- | --- |
| `id`, `name`, `type` | tak | `type: doc`. |
| `source` | tak | `{ kind, id }`: byt, od którego liczone są ścieżki bloków. |
| `blocks` | nie | Lista bloków strony, gdy byt źródłowy istnieje. |
| `empty` | nie | Lista bloków, gdy bytu źródłowego nie ma. |
| `layer` | tak | Id warstwy strony (w DOM z prefiksem `bp-`). Gotowy styl w `classic.css` ma `migration-layer`. |
| `page` | tak | Klasa kontenera strony (w `classic.css`: `mig`). |
| `link` | nie | Linki do bytów w innym widoku (niżej). |

DOM: `<section id="bp-<layer>"><div class="bp-<page>">bloki</div></section>` oraz ukryty `<div id="bp-bar" hidden>` (widok nie ma płótna, więc pasek zoomu jest ukryty).

## Ścieżki i szablony

- `items`, `field`, `when` to ścieżki względne do bieżącego zakresu (na górze byt źródłowy, w karcie byt karty, w wierszu tabeli element listy). Ścieżki działają jak w `@core/template` (`resolvePath`).
- Lista elementów (`items`): pole typu `children` daje byty wskazanego rodzaju (w kolejności z pola), lista `ref` daje wskazane byty, każda inna lista daje swoje elementy. Elementy z warunkiem obecności (`when`/`unless` albo nazwy z `conditions`), który przy bieżącym stanie przełączników nie jest spełniony, są pomijane.
- Teksty to szablony `@core/template` (string albo lista wariantów). W elemencie listy zmienna `{$item}` to sam element (przydatne dla list stringów). W etykietach filtrów zmienna `{$count}` to liczba pasujących elementów.

## Części wiersza (`parts`, `cell`)

| `type` | Klucze | DOM |
| --- | --- | --- |
| `text` | `text` | tekst |
| `code` | `text`, `before`, `maxLength`, `optional` | `before` jako tekst, potem `<code>` z tekstem uciętym do `maxLength` znaków. `optional: true` pomija całość, gdy tekst jest pusty. |
| `small` | `text`, `optional` | `<small>` |
| `badge` | `field`, `label` (`enum` albo `value`), `className` (domyślnie `badge`), `prefix`, `map` | `<i class="bp-badge bp-<klasa>">`. Klasa to `map[wartość]` (gdy jest `map`, brak wpisu daje brak klasy) albo `prefix` + wartość. Tekst przy `label: enum` to etykieta wartości z definicji pola rodzaju (`values[].label`), przy braku etykiety sama wartość; przy `label: value` sama wartość. |
| `link` | `field`, `separator` | Link do bytu (niżej). Gdy pole jest listą, linki są złączone `separator` (domyślnie spacja). |

## Linki do bytów

```yaml
link: { kind: table, view: model, attribute: go-table, className: go-inline, separator: ".", empty: "-" }
```

Z wartości pola bierze się część przed pierwszym `separator`. Jeśli to `id` bytu rodzaju `kind`, który istnieje w projekcie przy jakimkolwiek stanie przełączników, powstaje `<button class="bp-<className>" data-<attribute>="<id>">wartość</button>`, a klik przenosi do bytu w widoku `view` (store: `navigate`, widok docelowy centruje i podświetla byt). W przeciwnym razie zostaje zwykły tekst (pusta wartość daje `empty`).

"Istnieje przy jakimkolwiek stanie" liczy się czysto z danych: byty bazowe rodzaju `kind`, byty osadzone w przełącznikach przez nakładki `add` i `merge` tego rodzaju oraz klucze map nakładek `extend` tego rodzaju (`possibleEntityIds` w `model/possible-entity-ids.ts`; silnik nie ma takiej funkcji).

## Bloki

| `type` | Klucze | DOM |
| --- | --- | --- |
| `heading` | `text`, `level` (1-6, domyślnie 1) | `<h1>` ... `<h6>` |
| `paragraph` | `text`, `className` | `<p>` |
| `chips` | `items`, `parts`, `className` | `<div>` z `<span>` na element, w środku części |
| `steps` | `items`, `title`, `text`, `note`, `className` | `<ol>`, w punkcie `<b>` (title), `<span>` (text), `<em>` (note) |
| `filters` | `id`, `items`, `field`, `attribute`, `options`, `className` | `<div>` z przyciskiem na opcję: `data-<attribute>="<value>"`, `aria-pressed`, etykieta z `{$count}`. Opcja `all: true` nie filtruje i liczy wszystkie elementy. Wybrana wartość jest w stanie widoku pod kluczem `id` (`ui/state.json`, `views.<id widoku>.<id filtra>`), domyślnie pierwsza opcja. |
| `cards` | `items`, `filter`, `className`, `classFrom`, `tag`, `title`, `badge`, `text`, `links`, `table`, `list` | Karta na element (po filtrze `filter`, czyli `id` bloku `filters`), opis niżej. |
| `table` | `items`, `columns`, `rowClass`, `className` | `<table>`; `<thead>` tylko gdy któraś kolumna ma `header`; wiersz na element, komórka z części `cell`. Pusta lista nie daje tabeli. |
| `list` | `items`, `text` (domyślnie `{$item}`), `className` | `<ul>` z `<li>`. Pusta lista nie daje nic. |
| `section` | `title`, `className`, `when`, `blocks` | `<section>` z `<h2>` i blokami w środku. Z `when` sekcja znika, gdy wskazana lista jest pusta albo pole puste. Sekcje nie zagnieżdżają się. |

`classFrom` i `rowClass`: `{ field, prefix, map }`, klasa to `map[wartość]` albo `prefix` + wartość.

Karta:

```html
<article class="bp-<className> bp-<classFrom>">
  <header><h2><span class="bp-<tag.className>">tag</span>title</h2><i class="bp-badge ...">badge</i></header>
  <p>text</p>
  <div class="bp-<links.className>">links.prefix link link</div>   (gdy pole links niepuste)
  <table>...</table>                                              (gdy tabela ma wiersze)
  <ul class="bp-<list.className>">...</ul>                        (gdy lista niepusta)
</article>
```

`tag`: `{ field, map, fallback, className }`, tekst to `map[wartość]` albo `fallback`.

## Przykład

Pełny przykład: `projects/accountant-panel/views/migration.yaml` (zakładka "Migracja" wzorca).

```yaml
id: plan
name: Plan
type: doc
layer: migration-layer
page: mig
source: { kind: plan, id: main }
blocks:
  - { type: heading, text: Plan }
  - type: section
    title: Ryzyka
    className: mig-block
    when: risks
    blocks:
      - { type: list, items: risks }
```
