# Widok `graph` (plansza)

Plansza z kartami bytów i krawędziami z pól `ref`. Pan, zoom, "Dopasuj" i "Reset" daje wspólne płótno powłoki. Widok dokłada karty, krawędzie SVG, przeciąganie kart ze skokiem siatki, auto layout kolumnami według powiązań, podświetlenie elementów wniesionych przez przełącznik wskazany w panelu i skok do karty (`navigate`). Kod: `product-blueprint/src/features/graph-view/`, schemat: `product-blueprint/src/core/views/graph-view.schema.ts`.

Komponent nie zna domeny: rodzaje, pola, etykiety, kolory i stałe układu pochodzą z pliku widoku. Struktura DOM odpowiada planszy wzorca: `#bp-model-layer > svg#bp-edges + div#bp-tables`, karta to `article.bp-table` z `data-id`.

## Klucze najwyższego poziomu

| Klucz | Domyślnie | Znaczenie |
| --- | --- | --- |
| `id`, `name`, `type: graph` | wymagane | Jak w każdym widoku. |
| `home` | `{ x: 20, y: 20, z: 1 }` | Start widoku i cel przycisku "Reset". |
| `card` | `{ width: 280, anchorY: 18, grid: 20 }` | Szerokość karty używana w geometrii krawędzi i przy centrowaniu, wysokość zaczepienia krawędzi pod górną krawędzią karty, skok siatki przy przeciąganiu i auto layoucie. |
| `edge` | `{ sameColumnBend: 70, minBend: 40, dotRadius: 3 }` | Wygięcie krzywej, gdy obie karty są w tej samej kolumnie, minimalne wygięcie w pozostałych przypadkach, promień kropki na końcu krawędzi. |
| `focus` | `{ zoom: 1, screenY: 140 }` | Skok do karty: zoom i pozycja górnej krawędzi karty na ekranie. Karta jest wyśrodkowana w poziomie. |
| `autoLayout` | brak | Gdy jest, w pasku płótna pojawia się przycisk `#bp-auto-layout`. Pola: `mode` (`tree` albo `kinds`: kolumny według kolejności `nodes`, karty w kolumnie ustawione według sąsiadów z wcześniejszych kolumn), `label` ("Arrange"), `title`, `left` (60), `top` (100), `columnWidth` (360), `gap` (40). Włącza też rozmieszczenie węzłów bez pozycji przy pierwszym renderze (niżej). |
| `onCardClick` | brak | `details`: klik w kartę (bez przeciągania) otwiera panel szczegółów bytu (`showDetails`). Bez klucza klik niczego nie otwiera (jak we wzorcu). |
| `nodes` | wymagane | Lista definicji węzłów. Kolejność definicji to kolejność kart w DOM. |
| `edges` | `[]` | Lista definicji krawędzi. |

## Węzeł (`nodes[]`)

| Klucz | Domyślnie | Znaczenie |
| --- | --- | --- |
| `kind` | wymagane | Rodzaj bytu. Węzły to byty z `engine.effective(...)` (z nakładkami), które spełniają warunki obecności. |
| `domPrefix` | `""` | Prefiks `data-id` karty i klucza pozycji w `ui/layout.json`. |
| `className` | brak | Dodatkowe klasy karty (bez prefiksu `bp-`, dokłada go widok). |
| `position` | `{ x: x, y: y }` | Pola bytu z pozycją startową. Zapisany układ ma pierwszeństwo. |
| `layout` | `tree` | `tree`: karta uczestniczy w układzie kolumnowym. `satellite`: karta trafia do ostatniej kolumny, na wysokości średniej środków kart, z którymi łączą ją krawędzie. |
| `color` | brak | Kolor z bytu odwołującego się wstecz: `kind`, `match` (pole, które wskazuje ten węzeł), `value` (pole z kolorem), `default`, `cssVar` (`--app`). Trafia do stylu karty jako zmienna CSS. |
| `label` | brak | Etykieta rodzaju nad tytułem karty, np. `Screen`. |
| `accent` | brak | Kolor rodzaju (wartość CSS): lewa krawędź karty i kolor etykiety. |
| `meta` | brak | Szablon krótkiej informacji obok etykiety, np. stan i funkcja. Pusty wynik niczego nie rysuje. |
| `card` | wymagane | Renderer karty (niżej). |

Karta bytu z polem wspólnym `state` dostaje atrybut `data-bp-state`; stany `planned` i `concept` mają przerywaną ramkę, `concept` dodatkowo tytuł kursywą.

Byt wniesiony nakładką `add` dostaje klasę `bp-feature` i `data-feature` z id przełącznika. Elementy list z nakładek (`by`, `removedBy`) dostają `bp-feature` albo `bp-removed` i `data-feature`.

### Karty

- `type: record`: karta rekordu. `title`, `subtitle` (szablony `@core/template`, `{id}` to id bytu), `rows`, `footer`.
  - `rows.list`: lista bytu z wierszami. `rows.key`: pole klucza wiersza, wypisywane w atrybucie `data-<keyAttribute>`. `columns`: lista `{ tag: b | span, text: szablon }` (zakres szablonu to element listy, `^` to byt). `badges`: lista `{ field, text }`, wygrywa pierwsza z wartością prawdziwą, trafia do `<em>`. `values`: `{ field, separator }`, lista wartości w `<small>`.
  - `footer.lines`: lista bytu wypisywana jako `<div>`. `footer.backrefs`: przyciski bytów, które wskazują węzeł przez listę `field` (`kind`, `field`, `attribute` dla `data-<attribute>`, `className`, `text` jako szablon na bycie odwołującym się). Klik otwiera panel i szczegóły tego bytu. `footer.notes`: lista bytu wypisywana jako `<p>` (przypisy). Stopka znika, gdy wszystkie trzy są puste.
- `type: list`: karta z listą punktów: `title`, opcjonalny `subtitle`, `items` (lista bytu), opcjonalny `itemText` (szablon dla elementów-obiektów).
- `type: note`: karta-notatka, jak `list`, bez podtytułu.
- `type: plugin`: `renderer` (nazwa renderera z pluginu projektu, `useRenderer`), opcjonalne `options`. Renderer dostaje `value` (dane bytu), `entity`, `bundle`, `isOn`, `options`.

## Krawędź (`edges[]`)

Dla każdego węzła rodzaju `kind` i każdego elementu listy `list`:

- `source`: pole elementu z id węzła źródłowego. Bez niego źródłem jest sam węzeł.
- `target`: pole elementu z id węzła docelowego. Bez niego celem jest sam węzeł.
- `sourceKind`, `targetKind`: rodzaj wskazywanego węzła. Domyślnie z definicji pola `ref` w rodzaju, potem `kind`.
- `sourceRow`: pole elementu z kluczem wiersza karty źródłowej, z którego wychodzi krawędź. Bez wiersza krawędź wychodzi z wysokości `card.anchorY`.
- `className`: klasy grupy `<g>` (bez prefiksu). Element z nakładki dokłada `bp-feature`.
- `layout: true`: krawędź buduje drzewo auto layoutu (rodzic to cel, dziecko to źródło; pomijane elementy usunięte i pętle).

Krawędź jest rysowana tylko, gdy obie karty są na planszy. Geometria liczona po renderze z `offsetLeft`/`offsetTop` kart i wiersza, tak jak we wzorcu.

## Auto layout

Węzły `tree` połączone krawędziami `layout` układają się od korzeni (węzły bez rodzica) w kolumny `left + n * columnWidth`, dzieci pod sobą z odstępem `gap`, posortowane po liczbie rodziców. Węzły bez powiązań idą do pierwszej kolumny pod pierwszym korzeniem. Węzły `satellite` idą do kolumny za drzewem. Wynik zapisuje się do `ui/layout.json` (węzły nieułożone dostają pozycję startową), potem widok dopasowuje się do kart.

### Węzły bez pozycji

Węzeł nie ma pozycji, gdy nie ma wpisu w `ui/layout.json` i nie ma liczbowych pól pozycji (`position`). Gdy widok ma `autoLayout`, przy pierwszym renderze planszy (po zamontowaniu, raz) takie węzły są rozmieszczane automatycznie i dopisywane do `ui/layout.json` (pozostałe wpisy zostają):

- Start: na prawo od już ułożonych kart (prawa krawędź najdalszej karty plus `gap`, w górę do skoku siatki), na wysokości najwyższej z nich; gdy żadna karta nie ma pozycji, `left` i `top` z `autoLayout`.
- Węzły połączone między sobą krawędziami `layout` (i węzły `satellite`) układa auto layout opisany wyżej.
- Pozostałe idą kolumnami według rodzaju (kolejność definicji `nodes`), jedna karta pod drugą z odstępem `gap`; kolumna zawija się, gdy przekroczy wysokość ułożonego drzewa, ale nie mniej niż 900 px.
- Karty nie nachodzą na siebie ani na karty już ułożone. Węzły, które pojawią się później (np. po włączeniu przełącznika), nie są rozmieszczane automatycznie: służy do tego przycisk "Ułóż".

W `accountant-panel` każdy węzeł ma pozycję z pól bytu, więc nic się tam nie zmienia. Sprawdzian: `npm run test:views` (plansze `product-model` bez `ui/`: 0 nakładań, układ zapisany i taki sam po ponownym wczytaniu), zrzut `docs/parity/tool/product-model-fundament.png`.

## Przykład

`projects/accountant-panel/views/model.yaml` (zakładka "Model bazy" wzorca): notatki, systemy zewnętrzne z kolorem z rodzaju `system`, tabele z wierszami kolumn, plakietkami PK/FK/UQ, ograniczeniami, decyzjami i przypisami, krawędzie z kluczy obcych i z linków systemów zewnętrznych.
