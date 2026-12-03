# Panele: przełączniki i szczegóły (`details.yaml`)

Powłoka ma dwa panele wspólne dla wszystkich widoków:

- panel przełączników (`#bp-features-toggle`, `#bp-features`): grupy, wiersze przełączników i wyborów, koszt, sprawy otwarte, bilans, kopiowanie wyborów. Pokazuje się tylko, gdy projekt ma `switches.yaml` (silnik włączony). Model panelu, koszty, liczniki i sprawy otwarte liczy silnik (`docs/specs/switches.md`).
- panel szczegółów (`#bp-details`): szczegóły dowolnego bytu dowolnego projektu oraz lista spraw otwartych.

Plik `details.yaml` w katalogu projektu jest opcjonalny. Bez niego panele działają z neutralnymi tekstami, a szczegóły bytu mają układ domyślny z definicji rodzaju. Wszystkie teksty, które widzi użytkownik, pochodzą z tego pliku albo z `switches.yaml` (`open.labels`).

## Klucze najwyższego poziomu

| Klucz | Znaczenie |
| --- | --- |
| `close` | `title` i `label` (aria) przycisku zamykania szczegółów. |
| `hidden` | Etykiety celu, którego nie ma teraz na widoku: `on` (przełącznik włączony), `off` (wyłączony). |
| `scalarsTitle` | Nagłówek bloku `scalars` w układzie domyślnym. |
| `links` | Mapa `rodzaj celu -> link`: jak prowadzić do bytu w widoku (niżej). |
| `switches` | Teksty panelu przełączników (niżej). |
| `openQuestions` | Teksty i klasy panelu spraw otwartych (niżej). |
| `kinds` | Mapa `rodzaj -> układ szczegółów` (niżej). |
| `relations` | Teksty sekcji powiązań i wikilinków (niżej). |

## Linki do bytu w widoku

```yaml
links:
  table: { view: model, attribute: data-go-table, label: mapa bazy, hidden: { on: po włączeniu, off: po włączeniu } }
  step: { view: flows, attribute: data-go-node, label: ścieżki }
```

- `view`: id widoku, który pokazuje byty tego rodzaju. Klik w link woła `navigate({ view, kind, id })` ze store, widok centruje i podświetla byt.
- `attribute`: nazwa atrybutu `data-*` na przycisku (domyślnie `data-go`). Wartość atrybutu to identyfikator DOM bytu, który podaje widok.
- `label`: tekst znacznika `<i>` (domyślnie nazwa rodzaju).
- `hidden`: etykiety dla celu poza widokiem, gdy różnią się od globalnych.

Czy cel jest teraz widoczny i jaki ma identyfikator DOM, panel pyta widok przez `getViewCapabilities(type)` (`isEntityShown`, `domId`). Gdy widok nie zarejestrował możliwości, panel liczy widoczność z danych: byt jest w stanie efektywnym, jego warunek obecności jest spełniony, a gdy rodzaj ma pole `children` tego samego rodzaju, każdy przodek od korzenia też jest obecny. Identyfikator DOM to wtedy `id`.

Widoczny cel daje `<button class="go" data-...>tekst<i>etykieta</i></button>`, niewidoczny `<li class="muted">tekst<i>etykieta z hidden</i></li>`, linia bez celu zwykłe `<li>`.

## Panel przełączników (`switches`)

| Klucz | Domyślnie | Znaczenie |
| --- | --- | --- |
| `title` | Przełączniki | Przycisk otwierający i nagłówek panelu. |
| `close` | Zwiń / Zwiń panel | `title` i `label` przycisku zwijania. |
| `details` | Szczegóły | Przycisk szczegółów w wierszu. |
| `detailsLabel` | `Szczegóły: {name}` | Etykieta aria przycisku szczegółów (szablon, `{name}`). |
| `openTotal` | Sprawy otwarte: | Przycisk spraw otwartych w podsumowaniu. |
| `balance` | Bilans: | Etykieta bilansu. |
| `copy`, `copied` | Kopiuj wybory, Skopiowano | Przycisk kopiowania i tekst po skopiowaniu. |
| `copyKey` | switches | Klucz obiektu kopiowanego do schowka: `{"<copyKey>": {id: bool}}`. |

Znaczek spraw otwartych przy wierszu to szablon `open.labels.badge` z `switches.yaml` (`{count}`). Stan panelu (otwarty, rozwinięte grupy) jest w `ui/state.json` (`panelOpen`, `openGroups`). Najechanie na wiersz ustawia `hoveredSwitch` w store, widoki podświetlają elementy wniesione przez ten przełącznik. Wybór opcji wyboru przenosi otwarte szczegóły przełącznika z wyborem na wybraną opcję.

## Sprawy otwarte (`openQuestions`)

Tytuł, podtytuł (`{total}`, `{groups}`) i nagłówek decyzji bez powiązań biorą się z `switches.yaml` `open.labels` (`title`, `summary`, `foundation`); `openQuestions` może je nadpisać tymi samymi kluczami. Dodatkowo:

- `close`: `title` i `label` przycisku zamykania (gdy inne niż globalne).
- `link`: znacznik przy decyzji bez powiązań.
- `groupClass`, `foundationClass`: klasy przycisków grupy i decyzji (bez prefiksu `bp-`).

## Układ szczegółów rodzaju (`kinds`)

```yaml
kinds:
  decision:
    title: "{name}"
    subtitle: "Do ustalenia · decyduje: {owner}"
    blocks:
      - { type: text, text: "{question}", className: lead }
      - { type: list, field: context, title: Kontekst, hideEmpty: true }
```

`title` i `subtitle` to szablony (`docs/specs/switches.md`, rozdział o szablonach) liczone na bycie. Zmienne: `{$id}`, `{$kind}` (nazwa rodzaju), `{$cost}` (koszt przełącznika z silnika). `close` nadpisuje przycisk zamykania. `blocks` to lista bloków w kolejności:

| `type` | Klucze | Wynik |
| --- | --- | --- |
| `text` | `text` (szablon), `title`, `tag` (`p` albo `div`), `className`, `hideEmpty` | Opcjonalny `<h3>`, potem akapit. |
| `list` | `field`, `title`, `className`, `item` (`bold`, `text`: szablony na elemencie), `hideEmpty` | Opcjonalny `<h3>`, potem `<ul>`. Bez `item` elementy to teksty, z `item` `<li><b>..</b>..</li>`. |
| `impact` | `groups` (opcjonalnie lista id) | Grupy wpływu przełącznika z silnika z liniami jako linkami. Tylko dla rodzaju przełączników. |
| `sections` | | Niepuste sekcje opisowe z definicji rodzaju, w ich kolejności. |
| `scalars` | `title`, `exclude` | Pola proste bytu poza sekcjami. |
| `backrefs` | `kind`, `field`, `title`, `className`, `blocks` (tylko `text` i `list`) | Byty rodzaju `kind`, których pole `field` wskazuje ten byt, jako karty. |
| `links` | `title`, `sources` | Przyciski do bytów z pól odwołań. Źródło: `field`, `kind`, `mode` (`details` otwiera szczegóły, `go` prowadzi do widoku przez `links`), `text` (szablon na bycie docelowym), `className`. |
| `relations` | `title`, `limit` (domyślnie 12), `mentions` (domyślnie `true`) | Powiązania z indeksu projektu (niżej). |

Klasy (`className`) podaje się bez prefiksu `bp-`, panel go dodaje. Struktura panelu (`header`, `div.body`, `ul.links`, `button.go`, `li.muted`) jest stała.

Gdy `kinds` nie opisuje rodzaju, działa układ domyślny: tytuł z `name`, `title` albo `id`, podtytuł z nazwą rodzaju, akapit wiodący z szablonu `summary` rodzaju, wpływ (dla przełączników), pola proste, sekcje i powiązania (`relations`). Układ opisany w `kinds` dostaje powiązania tylko wtedy, gdy ma blok `relations`.

## Powiązania (blok `relations`)

Źródłem jest indeks projektu z `@core/index` (`buildProjectIndex`, ten sam co w CLI), liczony raz na wczytanie projektu i trzymany w store (`projectIndex`, hook `useProjectIndex()`). Blok pokazuje krawędzie bytu w trzech częściach: odwołania wychodzące, przychodzące i wzmianki (`mention`, słabsza grupa, z obu kierunków). W każdej części grupy są po relacji i rodzaju drugiego końca, z licznikiem; grupa pokazuje do `limit` bytów i tekst `more` dla reszty. Każdy byt to link otwierający jego szczegóły; byt projektu z `uses` jest zwykłym tekstem. Cel elementu listy (`rodzaj/id#lista.klucz`) ma klucz elementu w znaczniku `<i>`. Na bycie powiązania nie zależą od stanu przełączników.

Teksty (`relations` w `details.yaml`):

| Klucz | Domyślnie |
| --- | --- |
| `title` | Powiązania |
| `outgoing` | Wskazuje |
| `incoming` | Wskazywany przez |
| `mentions` | Wzmianki |
| `more` | `i jeszcze {count}` (szablon) |
| `broken` | nie ma takiego bytu (podpowiedź przy zepsutym wikilinku) |
| `rels` | mapa `relacja -> etykieta`; domyślnie `ref` odwołanie, `child` hierarchia, `key` klucz mapy, `item` element listy, `embed` osadzenie, `when` warunek, `unless` warunek wykluczający, `link` link |

Szczegóły w widoku `list` pokazują ten sam blok (zamiast dawnej listy odwołań wstecznych); klik prowadzi do bytu przez `navigate`.

## Wikilinki w tekstach

Teksty akapitów i list panelu szczegółów oraz teksty pól i podtytuł szczegółów w widoku `list` rozpoznają `[[rodzaj/id]]` i `[[rodzaj/id|tekst]]` (`parseWikilinks`, rozwiązanie `resolveIndexLink` z `@core/index`). Link do istniejącego bytu to przycisk `.bp-wikilink` (panel otwiera szczegóły, lista prowadzi do bytu), link do projektu z `uses` to tekst `.bp-wikilink-foreign`, zepsuty link to tekst `.bp-wikilink-broken` z podpowiedzią `broken`. Tekst bez `[[` renderuje się bez zmian w DOM.

## Kto otwiera szczegóły

Cel szczegółów jest w store (`details`): `{ kind, id }` albo `{ special: 'open-questions' }`. Panel przełączników otwiera szczegóły przełączników i spraw otwartych. Każdy widok może pokazać szczegóły dowolnego bytu:

- `showDetails({ kind, id })` albo hook `useShowDetails()` z `@features/details`: otwiera szczegóły i, gdy cel należy do panelu przełączników, otwiera też panel;
- albo bezpośrednio ze store: `openDetails({ kind, id })` (i `setUi({ panelOpen: true })` dla przełączników, decyzji i spraw otwartych).
- plansza (`graph`) z opcją widoku `onCardClick: details`: klik w kartę (bez przeciągnięcia, próg `CLICK_THRESHOLD_PX` płótna, nie na przycisku w karcie) otwiera szczegóły bytu. Domyślnie wyłączone; włączone w planszach projektu i szablonu `product-model`.

Nawigacja bez jawnego `view` (`navigate({ kind, id })`) wybiera pierwszy widok, którego możliwości (`showsKind`) mówią, że pokazuje ten rodzaj: `graph` (rodzaj w `nodes`), `list` (rodzaj w `kinds`), `doc` (rodzaj źródła i rodzaje list z `items` źródła). Widok bez `showsKind` jest dopasowywany jak wcześniej, po wystąpieniu nazwy rodzaju w konfiguracji. Dopasowanie rejestruje `@features/details` przez `setViewKindMatcher`.

Szczegóły przełączników, bytów rodzaju decyzji i spraw otwartych są widoczne tylko przy otwartym panelu przełączników, jak we wzorcu. Szczegóły pozostałych bytów są widoczne zawsze, gdy cel jest ustawiony. W atrybucie `data-details` przełącznik ma samo `id`, inne byty `<rodzaj>:<id>`.
