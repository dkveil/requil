# Widok `tree`: hierarchia

Widok rysuje byty jednego albo kilku rodzajów jako drzewo. Ma dwa tryby: zwarty (diagram z węzłami stałej wielkości) i pełny (karty z całą treścią węzła). Obok płótna są dwa panele: indeks (`#bp-flow-index`) z filtrem gałęzi, trybem kart i legendami, oraz panel węzła (`#bp-node-detail`) otwierany kliknięciem węzła w trybie zwartym.

Kod: `product-blueprint/src/features/tree-view/`. Schemat konfiguracji: `product-blueprint/src/core/views/tree-view.schema.ts` (zod, czysty moduł, używany też przez CLI). Przykłady: `projects/accountant-panel/views/flows.yaml` (pełna konfiguracja), `projects/product-model/views/plan.yaml` (kilka rodzajów, hierarchia przez odwołanie do rodzica).

## Minimum

```yaml
id: drzewo
name: Drzewo
type: tree
kind: node
children: children
title: "{name}"
```

Wymagane są trzy rzeczy: rodzaj (`kind` albo `kinds`), źródło hierarchii (`children` albo `parent`) i szablon tytułu (`title`). Wszystko inne jest opcjonalne i ma wartości domyślne.

## Dane

- Hierarchia z pola dzieci: `children: <pole>` wskazuje listę `id` bytów podrzędnych. Korzenie to byty, których żaden byt drzewa nie wymienia jako dziecka.
- Hierarchia z odwołania do rodzica: `parent: <pole>` wskazuje pole `ref` w dziecku z `id` rodzica. Lista pól (`parent: [feature, stage]`) bierze pierwsze niepuste, więc rodzaje mogą wskazywać rodzica różnymi polami. Korzenie to byty bez rodzica (albo z rodzicem spoza drzewa). Byty w cyklu odwołań stają się korzeniami.
- Kilka rodzajów: `kinds` to lista rodzajów, każdy wpis to nazwa rodzaju albo obiekt `{ kind, title, text, caption, index }` z własnymi szablonami, ważniejszymi niż szablony wspólne. Kolejność węzłów: kolejność rodzajów, potem `_order.yaml`. `id` muszą być unikalne w obrębie drzewa (przy powtórzeniu wygrywa pierwszy byt).
- Szablony są liczone względem bytu węzła (opis szablonów: rozdział 6 specu). Dostępne są też zmienne `{$kind}` (id rodzaju) i `{$kindName}` (nazwa rodzaju z definicji).
- Węzeł i każdy element list (chipy, notatki, efekty, elementy makiety) podlega warunkom obecności (`when`/`unless` albo nazwy z `conditions` projektu). Element z warunkiem `when` dostaje klasę `bp-feature` i atrybut `data-feature`.

## Klucze konfiguracji

| Klucz | Znaczenie |
| --- | --- |
| `kind` / `kinds` | Rodzaj albo lista rodzajów węzłów (dokładnie jedno z dwóch). |
| `children` / `parent` | Pole listy dzieci albo pole odwołania do rodzica (dokładnie jedno z dwóch). |
| `title` | Szablon tytułu węzła (wymagany). |
| `text` | Szablon tekstu karty. |
| `caption` | Szablon podpisu nad tytułem karty (po etykiecie wariantu). Bez wariantu jest też podpisem węzła na diagramie. |
| `edgeLabel` | Szablon etykiety krawędzi od rodzica do węzła. |
| `heading` | Szablon nagłówka nad korzeniem. |
| `variant` | Wariant kształtu: `field` (pole wariantu, enum z etykietami w definicji rodzaju), `diamond` (wartości rysowane w trybie zwartym jako romb). Węzeł dostaje klasę `bp-k-<wartość>`, indeks pokazuje legendę wariantów. |
| `anchors` | Kotwice i przejścia: `field` (pole kotwicy, cel filtra gałęzi), `goto` (pole przejścia: węzeł z wypełnionym polem pokazuje nazwę kotwicy, do której prowadzi, a kliknięcie skacze do niej), `aliases` (`{ anchor, switch, on, off }`: przejście do `anchor` prowadzi do `on`, gdy przełącznik jest włączony, inaczej do `off`). |
| `group` | Dekoracja grupą: `field` (pole odwołania w węźle), `kind` (rodzaj bytu grupy), `name` i `color` (szablony względem bytu grupy), `owner` (szablon właściciela grupy, domyślnie `{id}`) i `own` (wartość `owner` grupy własnej). Węzeł z grupy innej niż własna dostaje klasę `bp-outside` i nazwę grupy w podpisie, krawędź między grupami jest kolorowana, przejścia biorą kolor grupy własnej, indeks pokazuje legendę grup. |
| `screen` | Makieta: `field` (pole obiektu makiety), `renderer` (nazwa renderera z pluginu), `title` (pole tytułu makiety, pokazywane pod nazwą węzła). Węzeł z makietą ma klasę `bp-has-screen` i miniaturę na diagramie; bez `screen` indeks nie pokazuje przełącznika miniatur. |
| `notes` | Notatki: `list` (pole listy), `text` (szablon względem notatki). |
| `chips` | Sekcje chipów: `title`, `list`, `label` i `text` (szablony, mogą być listą wariantów), `dot` (szablon koloru kropki), `link` (opcjonalnie: `field` z id bytu, `kind`, `view`, `attribute`; chip z wypełnionym polem staje się przyciskiem `data-<attribute>`, który przenosi do bytu w widoku `view`). Szablony liczone są względem elementu listy (`^` to węzeł). |
| `effects` | Kroki w tle: `list`, `title` (nagłówek sekcji), `group` (pole grupy efektu), `name` i `text` (szablony względem efektu). Efekt pokazuje te same sekcje chipów co węzeł. |
| `touches` | Skąd brać grupy "dotknięte" przez węzeł (chipy pod węzłem na diagramie): lista `{ list, group }`. Grupa własna węzła jest pomijana. |
| `labels` | Teksty: `transition`, `from`, `to`, `index`, `all`, `focusHeading` (szablon nagłówka przy filtrze gałęzi, liczony względem korzenia), `modesTitle`, `modesAria`, `modes.auto/compact/full`, `thumbs`, `variantsLegend`, `groupsLegend`, `close`, `closeAria`. |
| `home` | Widok startowy płótna `{ x, y, z }`. |
| `compact` | Stałe trybu zwartego: `stepX`, `stepY`, `nodeWidth`, `nodeHeight`, `pad`, `headingSpace`, `headingLift`, `thumbHeight`, `thumbGap`, `attachGap`, `bus`, `cornerRadius`, `labelCharWidth`, `labelPadding`. |
| `full` | Stałe trybu pełnego: `cardWidth`, `gapX`, `gapY`, `rootGap`, `headingHeight`, `anchorY`, `bus`, `cornerRadius`, `labelOffsetX`, `labelOffsetY`. |
| `index` | Indeks: `label` (szablon pozycji w indeksie; węzeł z pustą etykietą nie trafia do indeksu; per rodzaj przez `kinds[].index`), wcięcia `indent`, `indentStep`, `maxDepth`. |
| `viewport` | Dopasowanie i skoki: `indexPad` (lewy margines przy otwartym indeksie), `panelPad` (prawy przy otwartym panelu węzła), `edgePad`, `jumpOffset`, `jumpShiftX`, `jumpScreenY`, `jumpMinZoom`. |
| `defaults` | Stan początkowy: `cardMode` (`auto`, `compact`, `full`), `showThumbs`, `indexOpen`. |

Stałe układu mają w schemacie wartości domyślne równe wzorcowi.

## Zachowanie

- Tryb `auto` pokazuje karty pełne, gdy filtr gałęzi jest ustawiony, inaczej diagram.
- Filtr gałęzi szuka węzła z daną kotwicą wśród widocznych węzłów i pokazuje tylko jego poddrzewo. Zmiana filtra albo trybu czyści zaznaczenie i dopasowuje płótno.
- Tryb zwarty: układ kolumnami według głębokości, liść zajmuje wiersz, rodzic stoi w wierszu pierwszego dziecka. Miniatury makiet powiększają wysokość wiersza.
- Tryb pełny: karty mierzone po renderze (pomiar tylko po zmianie danych, trybu, korzeni albo układu), dzieci w kolejnej kolumnie, krawędzie z zaokrąglonymi narożnikami.
- Podpis karty: etykieta wariantu i `caption` rozdzielone ` · `; w panelu węzła między nimi nazwa grupy.
- Skok do bytu z innego widoku (`navigate` w store) i do kotwicy: gdy węzeł jest poza filtrem, filtr jest zdejmowany; płótno centruje węzeł; w trybie zwartym węzeł zostaje zaznaczony, w pełnym karta mignie.

## Stan widoku

Zapisywany w `ui/state.json` pod `views.<id>`: `focus` (kotwica filtra), `cardMode`, `showThumbs`, `indexOpen`. Zaznaczony węzeł nie jest zapisywany.

## Możliwości dla paneli

`registerViewCapabilities('tree', ...)`: `isEntityShown` zwraca prawdę, gdy rodzaj należy do drzewa, a węzeł jest osiągalny z widocznych korzeni przez widoczne dzieci (niezależnie od filtra gałęzi); `domId` to id bytu (wartość `data-node`).

## Testy

- `node tests/parity/run.mjs --only=flows,overlaps,nav`: widok `flows` projektu `accountant-panel` 1:1 ze wzorcem.
- `node tests/views/run.mjs`: projekt tymczasowy z jednym rodzajem i konfiguracją minimalną (`kind`, `children` albo `parent`, `title`) w obu trybach bez błędów konsoli oraz widok `plan` projektu `product-model` (27 węzłów); zrzut `docs/parity/tool/product-model-tree.png`.
