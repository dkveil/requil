# Widok `list`

Tabela bytów wskazanych rodzajów z filtrami, sortowaniem i panelem szczegółów po prawej. Z panelu szczegółów otwiera się formularz edycji bytu. Kod: `product-blueprint/src/features/list-view/` (schemat konfiguracji: `product-blueprint/src/core/views/list-view.schema.ts`) i `product-blueprint/src/features/entity-editor/`.

## Przykład

```yaml
id: katalog
name: Katalog
type: list
kinds: [module, service, external, decision, table, concept, stage]
title: ["{name}", "{id}"]
subtitle: ["{summary}", "{goal}"]
columns:
  - { label: Nazwa, template: ["{name}", "{id}"] }
  - { label: Rodzaj, source: kind }
  - { label: Stan, field: state }
  - { label: Etap, field: stage }
  - { label: Opis, template: ["{summary}", "{goal}"], wide: true }
filters:
  - { field: stage, label: Etap }
  - { field: concept, label: Koncept }
sort: { column: 0, dir: asc }
```

## Klucze

| Klucz | Domyślnie | Znaczenie |
| --- | --- | --- |
| `kinds` | wymagane | Lista rodzajów bytów pokazanych w tabeli. Kolejność wierszy bez sortowania: rodzaje w tej kolejności, w każdym rodzaju kolejność z `_order.yaml`. |
| `columns` | jedna kolumna `Id` | Kolumny tabeli (niżej). |
| `title` | `{id}` | Szablon tytułu bytu: nagłówek szczegółów, etykiety linków do bytów, etykiety opcji w filtrach i w polach `ref` formularza. Może być listą wariantów. |
| `subtitle` | brak | Szablon akapitu pod nagłówkiem szczegółów. |
| `filters` | `[]` | Filtry po wartości pola: `field` (ścieżka z kropkami) i `label`. Opcje to wartości występujące w bytach; `enum` pokazuje etykietę, `ref` tytuł wskazanego bytu, lista daje osobną opcję dla każdego elementu. |
| `sort` | brak | Sortowanie startowe: `column` (indeks kolumny od 0) i `dir` (`asc` albo `desc`). |
| `stateFilter` | `true` | Filtr pola wspólnego `state` (wartości `built`, `planned`, `concept` i „Brak”). |
| `editable` | `true` | Przycisk „Edytuj” w szczegółach. |
| `common` | `{ state: state, evidence: evidence }` | Nazwy kluczy pól wspólnych. |
| `labels` | teksty powłoki | Teksty interfejsu: `kind`, `state`, `evidence`, `search`, `all`, `none`, `empty`, `pick`, `backrefs`, `edit`, `addedBy`, `readOnly`, `count`. |
| `detailsWidth` | `380` | Szerokość panelu szczegółów w pikselach. |

Kolumna ma `label` i jedno źródło wartości:

- `source: id` albo `source: kind` (id bytu albo nazwa rodzaju z definicji),
- `field: <ścieżka>`: wartość pola sformatowana według definicji rodzaju (`enum` daje etykietę, `ref` tytuł wskazanego bytu, `boolean` „tak” albo „nie”, lista elementy po przecinku),
- `template: <szablon>`: szablon tekstu (rozdział 6 specu).

Opcje kolumny: `mono: true` (czcionka o stałej szerokości), `wide: true` (szersza kolumna z drobniejszym tekstem).

## Zachowanie

- Wiersze to stan efektywny silnika (`engine.effective`), bez bytów wyłączonych warunkami `when` i `unless`. Byty dodane przez przełącznik są oznaczone kolorem i mają w szczegółach informację, który przełącznik je dodał; nie da się ich edytować.
- Wyszukiwanie przeszukuje id i teksty wszystkich kolumn (każde słowo musi wystąpić).
- Kliknięcie nagłówka kolumny przełącza sortowanie: rosnąco, malejąco, startowe. Puste wartości są zawsze na końcu.
- Szczegóły pokazują pola bytu w kolejności z pliku. Pole z sekcją treści ma nagłówek sekcji. Listy obiektów są tabelką, obiekty listą klucz i wartość. Elementy list z nakładek przełączników są oznaczone, usunięte przekreślone.
- Odwołanie (`ref`, `children`, klucze `map`) jest linkiem: kliknięcie wywołuje `navigate` store i przenosi do pierwszego widoku, którego konfiguracja wymienia rodzaj bytu; widok listy zaznacza wtedy byt, czyści filtry i przewija do wiersza. Odwołanie do innego projektu (`alias:id`) jest tylko do odczytu, z oznaczeniem aliasu.
- „Odwołują się tutaj”: byty projektu, których pola `ref`, `children` albo klucze `map` wskazują ten byt.
- Pola wspólne: `state` jako znacznik przy nagłówku, `evidence` jako lista wpisów.
- Stan widoku (filtry, tekst, sortowanie, zaznaczony byt) jest zapisywany w `ui/state.json` pod `views.<id widoku>`.
- Identyfikator DOM wiersza: `bp-list-row-<rodzaj>-<id>` (znaki spoza liter, cyfr, `-` i `_` zamienione na `_`). Widok rejestruje możliwości `isEntityShown` i `domId` dla paneli.

## Formularz edycji

Formularz powstaje z definicji rodzaju:

- pola skalarne: `string` (pole tekstowe), `text` (pole wielowierszowe), `number`, `boolean` (pole wyboru), `enum` (lista wartości), `ref` bez `item` (wybór z bytów wskazanych rodzajów; odwołanie `alias:id` jest tylko do odczytu),
- pole wspólne `state` (gdy rodzaj nie definiuje go sam),
- sekcje opisowe: `text` jako pole wielowierszowe, `list` jako jeden punkt w linii.

Pola złożone (`list` bez sekcji, `object`, `map`, `children`, `embed`) nie są edytowane w formularzu. Zapis wysyła tylko zmienione pola (`set`, a wyczyszczone pole jako `unset`) przez akcję `patchEntity`; serwer zmienia wskazane klucze przez Document API biblioteki `yaml`, więc komentarze YAML, kolejność kluczy, wolne notatki i sekcje spoza definicji zostają. Dowód: `node tests/editor/run.mjs`.
