# Przełączniki: schemat `switches.yaml` i silnik

Plik `switches.yaml` w katalogu projektu jest opcjonalny. Bez niego silnik jest wyłączony: każdy byt jest obecny, nic się nie nakłada, panel przełączników jest pusty. Z nim silnik (`@core/switches`) liczy z danych projektu stan przełączników, stan efektywny bytów (nakładki), koszt, bilans, sprawy otwarte, model panelu i wpływ przełącznika. Silnik nie zna domeny: nazwy pól, rodzajów i wszystkie teksty pochodzą z tego pliku.

## Klucze najwyższego poziomu

| Klucz | Wymagany | Znaczenie |
| --- | --- | --- |
| `kind` | tak | Rodzaj bytów, które są przełącznikami. Kolejność przełączników to kolejność kolekcji. |
| `fields` | nie | Nazwy pól przełącznika: `name`, `short`, `group`, `choice`, `default`, `requires` (domyślnie takie same jak klucze). |
| `choices` | nie | Wybory: `kind` (rodzaj bytów wyborów, `id` bytu to klucz wyboru) i `name` (pole z nazwą). |
| `defaultChanges` | nie | Rewizje wartości domyślnych: `kind` oraz pola `rev`, `enable`, `enableIfAny`. |
| `overlays` | nie | Lista nakładek (niżej). Kolejność ma znaczenie. |
| `cost` | nie | Liczniki kosztu, separator i teksty. |
| `open` | nie | Sprawy otwarte i decyzje. |
| `impact` | nie | Grupy wpływu i skany bytów. |
| `panel` | nie | `groupCounter: auto` albo `enabled`. |

## Stan

Stan to `{ values: { <id przełącznika>: boolean }, defaultsRev: number }`.

- `restore(saved)`: wartość z zapisu, a gdy jej brak, `default` przełącznika. Potem każda rewizja z `defaultChanges` o `rev` większym niż zapisane `defaultsRev` włącza przełączniki z `enable` (gdy ma `enableIfAny`, tylko jeśli któryś z wymienionych jest włączony) i podbija `defaultsRev`. Potem w każdym wyborze bez włączonej opcji włącza się pierwsza opcja, a na koniec domyka się `requires` (włączony przełącznik włącza wymagane, aż nic się nie zmienia).
- `set(state, id, on)`: nie zmienia wejścia. Włączenie włącza rekurencyjnie wymagane i wyłącza pozostałe opcje tego samego wyboru. Wyłączenie wyłącza rekurencyjnie przełączniki, które wymagają wyłączanego. Wyłączenie opcji wyboru nie włącza innej opcji (panel pozwala tylko wybrać opcję). Jedno wywołanie odwiedza każdą parę (przełącznik, wartość) najwyżej raz, więc cykl w `requires` nie zawiesza silnika: włączenie elementu cyklu włącza cały cykl, wyłączenie wyłącza cały cykl. Lint (`checkProject`) zgłasza każdy cykl błędem `requires-cycle`.
- `isOn(state, item)`: warunki obecności z `bundle.conditions` (w tym projekcie `when: feature`, `unless: hiddenBy`). Działa na bycie i na dowolnym zagnieżdżonym obiekcie.

## Nakładki

Każda nakładka ma `id`, `op`, `source` (pole przełącznika z danymi nakładki) i `kind` (rodzaj bytów, na które działa).

| `op` | `source` w przełączniku | Dodatkowe klucze | Działanie |
| --- | --- | --- | --- |
| `add` | lista osadzonych bytów | `lists`, `stamp` | Osadzone byty stają się bytami rodzaju `kind` z `addedBy`. Elementy list z `stamp` dostają pochodzenie `by`. |
| `merge` | lista osadzonych bytów | `lists` | Byt o tym samym `id` jest scalany: listy z `lists` są doklejane, każdy element z `by`. Byty bazowe też przechodzą przez scalanie (bez `by`). Dane bytu pochodzą z pierwszego źródła. |
| `extend` | mapa `id bytu -> elementy` | `list` | Elementy są dopisywane na koniec listy `list` wskazanego bytu, z `by`. |
| `remove` | mapa `id bytu -> wartości` | `list`, `match` | Elementy listy, których pole `match` jest wśród wartości, dostają `removedBy`. Nie znikają. |

Kolejność: najpierw `add` i `merge` dla wszystkich włączonych przełączników (w kolejności przełączników, a w przełączniku w kolejności nakładek), potem `extend` i `remove` tak samo.

Wynik `effective(state, kind)` to lista `EffectiveEntity`: `id`, `kind`, `data` (dane bytu albo osadzonego obiektu), `entity` (byt z projektu, gdy jest), `addedBy` i `lists` (każda lista objęta nakładkami tego rodzaju jako `{ value, by?, removedBy? }[]`). Listy niewymienione w nakładkach czyta się z `data`.

## Koszt i bilans

```yaml
cost:
  counters:
    - { overlay: new-tables, sign: "+", forms: [tabela, tabele, tabel] }
  separator: " · "
  empty: bez zmian w bazie
  nothingEnabled: nic
```

Licznik liczy elementy w polu `source` wskazanej nakładki: długość listy albo sumę długości list w mapie. Etykieta to niezerowe liczniki jako `<sign><liczba> <forma>` złączone separatorem, z polską odmianą (1 tabela, 2-4 tabele poza 12-14, reszta tabel). Gdy wszystkie są zerowe: `empty`. Bilans sumuje koszty włączonych przełączników, a gdy żaden nie jest włączony, zwraca `nothingEnabled`.

## Sprawy otwarte

```yaml
open:
  field: details.open
  decisions:
    kind: decision
    related: related
    line: "Decyzja: {question}"
    foundationLine: "{question}"
  labels:
    title: Do ustalenia
```

- `openCount(id)`: decyzje, których `related` zawiera przełącznik, plus długość listy `field`.
- `openTotal()`: suma list `field` wszystkich przełączników plus liczba decyzji.
- `openQuestions()`: decyzje bez `related` (`foundation`, tekst z `foundationLine`), potem grupy: jedna na wybór albo przełącznik z niepustą listą `field` (linie bez powtórzeń, nazwa wyboru albo przełącznika), potem grupy przełączników, które są pierwsze w `related` jakiejś decyzji. Każda grupa ma `decisionLines` (decyzje z tym przełącznikiem na pierwszym miejscu `related`, tekst z `line`) i `lines`. `total` to suma wszystkich linii.
- `labels` to teksty dla panelu (silnik ich nie używa).

## Panel

`panel(state)` zwraca grupy w kolejności pierwszego wystąpienia pola `group`. Wiersz to przełącznik (`name`, `on`, `cost`, `openCount`) albo wybór (jeden wiersz na wybór w miejscu pierwszej opcji: nazwa wyboru, aktywna opcja, opcje z etykietą `short` albo `name`, koszt i sprawy otwarte aktywnej opcji). Licznik grupy to `włączone/wszystkie`, a przy `groupCounter: auto` grupa złożona wyłącznie z opcji wyborów pokazuje liczbę wyborów.

## Wpływ

```yaml
impact:
  groups:
    - { id: flows, title: Co zmienia w ścieżkach }
    - { id: database, title: Co zmienia w bazie, empty: Bez zmian w bazie }
  scans:
    - kind: step
      skipIf: ref
      scopes: [effects]
      rules:
        - group: flows
          when: "Dochodzi krok „{title}” ({lane.name})"
          unless: "Znika krok „{title}” ({lane.name})"
        - group: flows
          items: [reads, writes]
          when:
            - "Krok „{^title}”: dochodzi {table} ({what})"
            - "Krok „{^title}”: dochodzi {sys.name}: {what}"
```

Skan przechodzi byty rodzaju `kind` w głąb od korzeni (byty, których nikt nie ma w polu typu `children`), w kolejności kolekcji, bez powtórek i bez filtrowania warunkami. Byt z niepustym polem `skipIf` jest pomijany. Zakresy to sam byt i elementy list z `scopes`. W każdym zakresie reguły idą po kolei: reguła bez `items` sprawdza sam zakres, reguła z `items` sprawdza elementy wskazanych list (ścieżki z kropką, kilka list jedna po drugiej). Gdy warunek `when` elementu wskazuje przełącznik, powstaje linia z szablonu `when`, gdy `unless`, z szablonu `unless`. Linia ma cel: rodzaj i `id` skanowanego bytu.

Nakładka może mieć `impact: { group, text, per }`. Dla `add` i `merge` linia powstaje na każdy osadzony byt (`{$entity}` to jego `id`). Dla `extend` i `remove` linia powstaje na każdy element (`per: item`, `{$item}` to element, `{$entity}` to `id` bytu docelowego) albo raz na byt (`per: entity`). Celem jest byt docelowy. Linie nakładek idą po liniach skanów, w kolejności nakładek.

W każdej grupie linia o tekście, który już jest, jest pomijana. Pusta grupa z `empty` dostaje jedną linię z tym tekstem, bez celu.

## Szablony (`@core/template`)

- `{ścieżka}` czyta pola po kropkach. Pole typu `ref` w definicji rodzaju przeskakuje do wskazanego bytu (`{lane.name}`). `id` bytu jest dostępne jako `{lane.id}`.
- `^` na początku to zakres nadrzędny (`{^title}`, `{^^title}`).
- `{$entity}`, `{$item}`: zmienne nakładek.
- `{areas|join}` łączy listę przecinkiem ze spacją, `{fields|count}` daje długość.
- `{genre|label}` daje etykietę pola typu `enum` (`label` z `values`, a gdy jej nie ma, samą wartość). Dla pola typu `ref` daje streszczenie bytu docelowego z szablonu `summary` jego rodzaju (wewnątrz tego streszczenia odwołania z `|label` dają już tylko `id`), a gdy rodzaj nie ma szablonu albo wynik jest pusty, `id` bytu. Działa też na listach (`{tags|label}`, każdy element osobno) i łączy się z innymi filtrami (`{tags|label|count}`). Bez definicji pola (np. przy składaniu JSON) wartość zostaje bez zmian. Samo `{pole}` zawsze daje surową wartość.
- Lista szablonów to warianty: wygrywa pierwszy, w którym każda ścieżka ma niepustą wartość. Gdy żaden, ostatni.
- Nie ma warunków, pętli ani funkcji.

## Przykład minimalny

```yaml
kind: feature
choices: { kind: choice, name: name }
overlays:
  - { id: new-tables, op: add, source: tables, kind: table, lists: [fields], stamp: [fields] }
cost:
  counters:
    - { overlay: new-tables, sign: "+", forms: [tabela, tabele, tabel] }
  empty: bez zmian
  nothingEnabled: nic
```

Pełny przykład: `projects/reference-project/switches.yaml`.

## Weryfikacja

`npm run test:engine` porównuje silnik z kodem wzorca wyciętym w locie z `reference/reference-project/db-playground.html` (stan po starcie, kaskady `set`, nakładki z pochodzeniem, koszty, bilans, sprawy otwarte, panel, wpływ każdego przełącznika) dla stanu domyślnego, skrajnych i 48 losowych. Test sprawdza też, że celowo zepsuta konfiguracja daje różnice.
