# Product Blueprint: spec narzędzia

Status: wdrożony. Spec nie czekał na akceptację (decyzja usera z 2026-12-02: praca ciągła do 2026-12-03 07:00). Decyzje podjęte bez usera są zebrane w rozdziale 12 do przeglądu, a wyniki testów w rozdziale 14.

Dokumenty szczegółowe: [format.md](format.md) (pliki bytów, rodzaje, eksporty, CLI), [switches.md](switches.md) (przełączniki, nakładki, koszt, wpływ, szablony), [details.md](details.md) (panel szczegółów), [agent-index.md](agent-index.md) (indeks i komendy dla agentów), [ui-theme.md](ui-theme.md) (motywy), [views/graph.md](views/graph.md), [views/tree.md](views/tree.md), [views/doc.md](views/doc.md), [views/list.md](views/list.md).

Ścieżki liczone od katalogu paczki (tam, gdzie leży `GOAL.md`).

## 1. Cel i zakres

`product-blueprint/` to lokalne narzędzie do mapowania produktów. Pliki są dla agentów (odczyt bez uruchamiania aplikacji, czytelny diff), UI jest dla ludzi (plansze, drzewa, listy, przełączniki, szczegóły). Narzędzie nie zna żadnej domeny: rodzaje bytów, widoki, przełączniki i teksty pochodzą z danych projektu. Kryterium ukończenia: `reference/accountant-panel/db-playground.html` odwzorowany 1:1 jako projekt `projects/accountant-panel/`, a jedyny kod własny tego projektu to renderer makiet ekranów.

Poza zakresem: język zapytań, edytor rodzajów bytów w UI, konta, praca wielu osób naraz, chmura, MCP, Electron, implementacje importerów, diff projektów, awans konceptu (rozdział 11).

## 2. Słownik

- Projekt: katalog z konfiguracją, rodzajami bytów, bytami, widokami, stanem UI i pluginami.
- Rodzaj bytu (kind): definicja pól, typów, odwołań i sekcji opisowych. Jest danymi.
- Byt (entity): jeden plik, jeden obiekt danego rodzaju.
- Przełącznik (switch): byt rodzaju wskazanego w `switches.yaml`, który można włączyć lub wyłączyć. Wybór (choice) to grupa przełączników, z której zawsze dokładnie jeden jest włączony.
- Nakładka (overlay): zmiana, którą włączony przełącznik nakłada na inne byty (nowy byt, dopisane pola, pola oznaczone jako usunięte, przypisy, scalenie list).
- Warunek obecności: klucze `when` i `unless` na bycie albo na dowolnym zagnieżdżonym obiekcie. Projekt może nadać im własne nazwy (`conditions` w `project.yaml`).
- Widok: konfiguracja typu `graph`, `tree`, `doc` albo `list`, albo widok z pluginu.

## 3. Format danych

### 3.1 Porównanie

| Kryterium | YAML | JSON ze schematem | Markdown z frontmatterem YAML |
| --- | --- | --- | --- |
| Agent czyta i edytuje bez narzędzia | tak | tak, ale cudzysłowy i przecinki łatwo zepsuć | tak |
| Jeden byt w pliku, czytelny diff | tak | średnio: długie teksty w jednej linii, brak komentarzy | tak |
| Proza obok danych | słabo: bloki `|` z wcięciami, bez nagłówków | nie: tekst w stringach z `\n` | tak: treść pliku to zwykły Markdown z nagłówkami |
| Parsowanie w przeglądarce i w Node | tak, `yaml` już jest zależnością | tak, natywnie | tak, frontmatter czyta `yaml`, treść dzieli 40 linii własnego kodu |
| Minimum zależności | 0 nowych | 0 nowych, ale walidator JSON Schema byłby nową zależnością | 0 nowych |
| Komentarze i kolejność pól przy zapisie z UI | tak (`yaml` Document API) | nie ma komentarzy | tak (jak YAML) |

### 3.2 Decyzja

Markdown z frontmatterem YAML. Dane strukturalne są we frontmatterze, proza (opisy, uzasadnienia, sprawy otwarte) w treści jako sekcje `## Nagłówek`. Powody: jako jedyny format daje prozę obok danych bez utraty czytelności, nie dodaje zależności, a walidację robią definicje rodzajów (zod jest już zależnością), więc JSON Schema nie wnosi nic ponad nowy pakiet. Definicje i konfiguracja (rodzaje, widoki, przełączniki) są czystym YAML, bo nie zawierają prozy.

### 3.3 Plik bytu

Ścieżka: `entities/<rodzaj>/<id>.md`. Nazwa pliku to `id` (litery, cyfry, `-`, `_`, `.`, do 96 znaków).

```markdown
---
id: auth-local
group: Do ustalenia
choice: auth
name: Logowanie i 2FA u nas
summary: Hasło i ustawienia 2FA w naszej bazie.
details:
short: U nas
---

## Jak jest dziś

- Hasło i ustawienia 2FA są w bazie starego panelu.

## Do ustalenia

- To jeden z dwóch wariantów.
```

Zasady:

- Frontmatter to mapa YAML. Kolejność kluczy jest znacząca i zachowywana.
- Sekcje treści są zadeklarowane w definicji rodzaju (`sections`): każda mapuje nagłówek na pole (także zagnieżdżone, np. `details.today`) i ma typ `list` (punkty `- ...`, każdy punkt to jeden string) albo `text` (akapit, jeden string).
- Pole przeniesione do treści może mieć we frontmatterze klucz bez wartości (`details:`). To zaślepka: wyznacza pozycję pola wśród kluczy. Bez zaślepki pole trafia na koniec. Kolejność podkluczy wynika z kolejności sekcji w treści.
- Sekcja z nagłówkiem i bez treści to pusta lista albo pusty string. Brak nagłówka to brak pola.
- Tekst sekcji nie jest interpretowany jako Markdown: punkt listy to surowy string do końca linii. String z nową linią zostaje we frontmatterze.
- Tekst przed pierwszym nagłówkiem sekcji i sekcje niezadeklarowane w rodzaju to wolne notatki. Narzędzie je zachowuje, nie trafiają do eksportów.
- Kolejność bytów w kolekcji: `entities/<rodzaj>/_order.yaml` (lista `id`). Byt spoza listy trafia na koniec alfabetycznie, a lint zgłasza ostrzeżenie.

### 3.4 Pola wspólne

Każdy byt i każdy zagnieżdżony obiekt może mieć:

- `state`: `built`, `planned` albo `concept`.
- `evidence`: lista wpisów `{ file }`, `{ commit }` albo `{ endpoint }`, opcjonalnie z `note`. Twierdzenie `state: built` bez `evidence` to ostrzeżenie lintu.
- `when: <id przełącznika>`: istnieje tylko, gdy przełącznik jest włączony.
- `unless: <id przełącznika>`: znika, gdy przełącznik jest włączony.

Projekt może zmienić nazwy kluczy warunków: `conditions: { when: feature, unless: hiddenBy }`.

## 4. Projekt

```
projects/<id>/
  project.yaml          nazwa, opis, warunki, odwołania do innych projektów, pluginy, kolejność widoków
  switches.yaml         konfiguracja przełączników, nakładek, kosztu i wpływu (opcjonalna)
  details.yaml          układ paneli szczegółów (opcjonalny)
  kinds/<rodzaj>.yaml   definicje rodzajów bytów
  entities/<rodzaj>/    byty i _order.yaml
  views/<id>.yaml       widoki
  concepts/<id>.yaml    concepts: named sets of switches (optional, see docs/specs/concepts.md)
  exports/<nazwa>.yaml  składanie bytów w jeden dokument JSON (opcjonalne)
  plugins/<nazwa>/      kod własny projektu
  ui/state.json         stan UI: przełączniki, aktywny widok, tryby (zapisuje UI)
  ui/layout.json        układ: pozycje węzłów na planszach (zapisuje UI)
  INDEX.md, FORMAT.md   generowane dla agentów
```

Treść (`entities`, `kinds`, `views`) i stan UI (`ui/`) są rozdzielone: przesunięcie tabeli albo kliknięcie przełącznika nigdy nie zmienia pliku z treścią.

### 4.1 Rejestr

Rejestr to plik z listą ścieżek: zmienna `BLUEPRINT_REGISTRY` albo domyślnie `../projects/registry.yaml` względem narzędzia. Ścieżki względne liczone są od pliku rejestru. Szablony leżą w `product-blueprint/templates/<nazwa>/` (rodzaje, widoki, `project.yaml`, bez bytów).

Tworzenie projektu w UI: pusty, z szablonu albo jako kopia rodzajów i widoków innego projektu (bez bytów i bez stanu UI). Przełączanie projektów: lista w górnym pasku.

### 4.2 Odwołania między projektami

`project.yaml`:

```yaml
uses:
  - { as: prod, path: ../production-map }
```

Odwołanie do bytu innego projektu to `<alias>:<id>` w polu typu `ref` (rodzaj wynika z definicji pola), np. `fk: prod:account`. Byty z projektu wskazanego w `uses` są tylko do odczytu: narzędzie je wczytuje, rozwiązuje odwołania i pokazuje jako węzły z oznaczeniem pochodzenia, ale nigdy nie zapisuje do cudzego katalogu. Lint zgłasza odwołanie do nieistniejącego aliasu albo bytu.

## 5. Rodzaje bytów

`kinds/<rodzaj>.yaml`:

```yaml
id: table
name: Tabela
plural: Tabele
description: Tabela bazy panelu.
idField: id            # klucz z id w danych; false = id tylko w nazwie pliku
summary: "{summary}"   # szablon jednego zdania do INDEX.md
fields:
  summary: { type: text, required: true }
  x: { type: number }
  fields:
    type: list
    of:
      type: object
      fields:
        name: { type: string, required: true }
        type: { type: string }
        pk: { type: boolean }
        fk: { type: ref, kind: table }
        values: { type: list, of: { type: string } }
sections:
  - { field: details.today, heading: Jak jest dziś, type: list }
```

Typy pól: `string`, `text`, `number`, `boolean`, `enum` (`values` z `value` i `label`), `ref` (`kind` albo `kinds`, opcjonalnie `item` dla odwołania do elementu listy w bycie, `by` dla odwołania po wartości innego pola, `also` dla wartości dozwolonych bez bytu, `separator` dla postaci `id.element` w jednym tekście, `loose` dla tekstu, który nie musi być odwołaniem; opis w [format.md](format.md)), `list` (`of`), `object` (`fields`), `map` (`of`, opcjonalnie `keys` jako `ref`), `children` (lista `id` bytów podrzędnych danego rodzaju: hierarchia), `embed` (byt innego rodzaju zapisany w środku, np. tabela dodawana przez funkcję), `any`.

Z definicji powstają: walidacja bytu, lint odwołań (każde `ref`, `children`, klucze map, warunki `when`/`unless`), opis formatu w `FORMAT.md` i formularz edycji w UI. `lint_schema.py` wzorca nie jest już potrzebny: jego sprawdzenia to odwołania i wartości z list, które wynikają z definicji.

## 6. Przełączniki, wybory, nakładki

Konfiguracja w `switches.yaml` (schemat i opis: `docs/specs/switches.md`). Silnik jest czystą funkcją stanu:

- `requires`: włączenie przełącznika włącza wymagane, wyłączenie wyłącza zależne (kaskada).
- wybór: włączenie opcji wyłącza pozostałe; zawsze jedna jest włączona.
- wartości domyślne i ich rewizje (zmiana domyślnych dla zapisanych stanów).
- nakładki: `add` (nowe byty), `extend` (dopisane elementy list), `remove` (elementy oznaczone jako usunięte), `merge` (scalenie list bytu o tym samym `id`). Każdy element wyniku niesie informację, który przełącznik go wniósł.
- warunki `when`/`unless` na bytach i zagnieżdżonych obiektach.
- koszt przełącznika (liczby z nakładek z polskimi formami liczby mnogiej) i wpływ (lista zmian w innych bytach, z szablonów tekstu i z linkami do bytu w widoku).

Przełączniki i wybory działają we wszystkich widokach: panel przełączników jest częścią powłoki, a każdy widok dostaje ten sam stan efektywny.

Szablony tekstu: `"{title} ({lane.name})"`. Ścieżka w klamrach przechodzi przez pola i odwołania (`lane` to `ref`, więc `lane.name` czyta byt). `^` to obiekt nadrzędny. Filtry: `|join`, `|count` i `|label` (etykieta pola `enum`, dla odwołania streszczenie bytu docelowego albo `id`; opis w [switches.md](switches.md)). Szablon może być listą wariantów: wygrywa pierwszy, którego wszystkie ścieżki mają wartość. To nie jest język zapytań: nie ma warunków, pętli ani funkcji.

## 7. Widoki

`views/<id>.yaml` ma `id`, `name`, `type` i konfigurację typu. Opis konfiguracji każdego typu: `docs/specs/views/<typ>.md`.

- `graph`: plansza. Węzły to byty wskazanych rodzajów rysowane wbudowanymi rendererami kart albo rendererem z pluginu. Krawędzie powstają z pól `ref`. Pozycje startowe z pól bytu, zmiany pozycji w `ui/layout.json`. Auto layout kolumnami według powiązań, dopasowanie do treści, zoom, reset. Węzły bez żadnej pozycji są rozmieszczane automatycznie przy pierwszym renderze (gdy widok ma `autoLayout`), obok już ułożonych. Klik w kartę może otwierać szczegóły (`onCardClick: details`).
- `tree`: hierarchia jednego albo kilku rodzajów z pola dzieci albo z odwołania do rodzica; minimum to rodzaj, źródło hierarchii i szablon tytułu, grupy, warianty, kotwice, makiety i chipy są opcjonalne. Tryb zwarty (diagram) i pełny (karty), filtr gałęzi, indeks, panel szczegółów węzła, przejścia między gałęziami.
- `doc`: strona z bloków (nagłówek, akapit, kroki, karty z tabelą, tabela, lista) z filtrami.
- `list`: tabela bytów z filtrami i szczegółami bytu, z formularzem edycji.

Wspólne dla widoków: panel przełączników, panel szczegółów, linki ze szczegółów do bytu w innym widoku (widok centruje i podświetla byt), stan widoku w `ui/state.json`.

Wygląd: styl wzorca przeniesiony 1:1 jako arkusz rdzenia (`src/app/styles/classic.css`, klasy z prefiksem `bp-`). Struktura DOM widoków odpowiada wzorcowi, dzięki czemu testy porównawcze czytają oba ekrany tym samym ekstraktorem.

Motywy ([ui-theme.md](ui-theme.md)): klasyczny (domyślny, 1:1 ze wzorcem) i minimalny (nakładka `src/app/styles/theme-minimal.css` pod atrybutem `data-bp-theme="minimal"`) w wariancie jasnym, ciemnym i według systemu. Ten sam DOM i te same teksty; wybór w menu projektu, pamiętany w przeglądarce.

Blok powiązań: panel szczegółów (i szczegóły widoku `list`) może pokazać sekcję "Powiązania" (blok `relations` w `details.yaml`, opis w [details.md](details.md)): odwołania wychodzące ("Wskazuje") i przychodzące ("Wskazywany przez") z indeksu rdzenia, pogrupowane po rodzaju i relacji, z licznikami i przyciskami do bytu. Styl: `src/features/details/details-relations.css` i klasy `.bp-list-relations` w `src/features/list-view/list-view.css`, w obu motywach.

## 8. Pluginy

`project.yaml`: `plugins: [plugins/screen-mockup]`. Plugin to katalog z dwoma modułami ES:

- `index.tsx` (albo `index.ts`, `index.jsx`, `index.js`): eksport `plugin` typu `BlueprintPlugin`, część UI ładowana przez przeglądarkę;
- `rules.ts` (opcjonalnie): eksporty `rules` i `importers`, część logiczna bez Reacta. CLI ładuje najpierw `rules.ts`, a gdy go nie ma, `index.*` (wtedy reguły i importery czyta z `plugin`). Przeglądarka ładuje tylko `index.*` i uruchamia reguły z `plugin` raz na wczytanie projektu (znaleziska trafiają na listę znalezisk wczytania); plugin, który chce mieć reguły także w UI, re-eksportuje je z `rules.ts` w `plugin`.

Typy (`src/core/model/plugin.types.ts`, import `import type { ... } from '@core/model'` działa w pluginie):

```ts
type PluginUi = {
  renderers?: Record<string, RendererComponent>;
  views?: Record<string, ViewComponent>;
};

type PluginLogic = {
  rules?: Rule[];
  importers?: Importer[];
};

type BlueprintPlugin = { id: string } & PluginUi & PluginLogic;

type RendererProps = { value: unknown; entity?: Entity; bundle: Bundle; isOn: (item: unknown) => boolean; options?: Record<string, unknown> };

type ViewProps = { view: ViewDef; context: ViewContext };

type ViewContext = {
  bundle: Bundle;
  engine: SwitchEngine;
  switchState: SwitchState;
  isOn: (item: unknown) => boolean;
  viewState: Record<string, unknown>;
  setViewState: (patch: Record<string, unknown>) => void;
  navigate: (target: { view?: string; kind: string; id: string }) => void;
  showDetails: (target: { kind: string; id: string }) => void;
  renderers: Record<string, RendererComponent>;
  findRenderer: (name: string) => RendererComponent | null;
};

type Rule = { id: string; check: (context: RuleContext) => Finding[] };
```

Widok z pluginu dostaje w `context` projekt, silnik i stan przełączników, `isOn`, swój stan z `ui/state.json` z funkcją zapisu, nawigację do bytu w innym widoku, otwarcie panelu szczegółów i renderery wszystkich pluginów projektu. Widoki wbudowane mogą `context` ignorować.

### 8.1 Importery (tylko interfejs)

Importer czyta kod (changelog Liquibase, trasy Next.js, `routes.rb`) i zwraca byty, które w kodzie istnieją. Narzędzie pokazuje różnicę i zapisuje pliki dopiero po zgodzie. Teraz istnieje tylko interfejs, bez uruchamiania.

Konfiguracja w `project.yaml`:

```yaml
importers:
  - { plugin: liquibase, id: changelog, sourceRoot: ../../backend, options: { changelog: db/changelog.xml } }
```

`plugin` to `id` pluginu z `plugins`, `id` to `id` importera w tym pluginie, `sourceRoot` to katalog kodu względem projektu, `options` trafiają do importera bez zmian.

```ts
type Importer = {
  id: string;
  title: string;
  describe: () => { reads: string[]; produces: string[] };
  run: (context: ImporterContext) => Promise<ImportResult>;
};

type ImporterContext = {
  sourceRoot: string;
  options: Record<string, unknown>;
  readFile: (path: string) => Promise<string>;
  glob: (pattern: string) => Promise<string[]>;
  bundle: Bundle;
};

type ImportResult = {
  entities: { kind: string; id: string; data: { state: 'built'; evidence: Evidence[] } & Record<string, unknown> }[];
  missing: { kind: string; id: string; reason?: string }[];
  findings: Finding[];
};
```

- `entities`: byty znalezione w kodzie; każdy ma `state: built` i niepustą listę `evidence` (`{ file }`, `{ commit }` albo `{ endpoint }`, opcjonalnie `note`).
- `missing`: byty projektu, których nie ma już w kodzie (kandydaci do zmiany stanu albo usunięcia).
- `findings`: uwagi importera.

Wynik jest sprawdzany schematem `ImportResultSchema` (`src/shared/plugins/import-result.schema.ts`): `id` zgodne ze wzorcem id bytu (`ENTITY_ID_PATTERN`: litery, cyfry, `-`, `_`, `.`, do 96 znaków). Wpis `importers` w `project.yaml` jest częścią schematu projektu (`ImporterRefSchema`, `src/core/schema/importer-ref.schema.ts`): zły wpis to błąd `project-invalid`. `check` ostrzega `importer-plugin-missing`, gdy `plugin` nie jest `id` ani nazwą katalogu żadnego pluginu z `plugins`, i `importer-missing`, gdy plugin nie ma importera o tym `id` (ostrzeżenia, bo implementacje importerów są na później).

Projekt `accountant-panel` ma jeden plugin: renderer makiet ekranów. Wszystko inne robi rdzeń.

## 9. Warstwa dla agentów

Szczegóły warstwy (adresy, pliki indeksu, relacje, komendy zapytań, budżety tokenów, świeżość): [agent-index.md](agent-index.md).

- `INDEX.md`: generowana mapa projektu do przeczytania w całości (rodzaje z liczbą bytów, hierarchie, przełączniki, widoki, przepisy "pytanie -> grep albo komenda", odcisk źródeł), poniżej 1,2 tys. tokenów.
- `FORMAT.md` i `index/format/<rodzaj>.md`: generowane zasady formatu i format każdego rodzaju (pola, typy, odwołania, sekcje, przykład).
- `index/*.tsv`: spisy do grepa (byty, krawędzie, hierarchia, wpływ przełączników), jeden fakt w linii.
- CLI: `node bin/blueprint.mjs check <katalog projektu>` (albo `npm run check -- <katalog>`): wczytanie, walidacja bytów, lint odwołań, walidacja `switches.yaml`, `details.yaml` i konfiguracji każdego widoku, reguły z pluginów projektu, wpisy `importers`, odświeżenie indeksu, kod wyjścia 1 przy błędach. Także `export` (składa dokument JSON), `import-json` (rozkłada dokument JSON na pliki bytów), `index [--verify]`, komendy zapytań `find`, `list`, `show`, `card`, `refs`, `path`, `subtree`, `impact` i `new` (nowy projekt bez UI).
- Skille dla agentów w `product-blueprint/.claude/skills/` (`blueprint-read`, `blueprint-edit`, `blueprint-new-project`, `blueprint-views`, `blueprint-plugin`, `blueprint-map-code`, `blueprint-dev`) i krótkie `AGENTS.md` (z `CLAUDE.md`) w narzędziu, w każdym projekcie i szablonie. Opis i instalacja: `docs/agents/README.md`.
- CLI działa bez kroku budowania i bez nowych zależności: `bin/run-ts.mjs` ładuje kod TypeScript przez Vite, który już jest zależnością.
- Rdzeń (`src/core`) to czyste funkcje nad wczytanym projektem, bez Reacta i bez DOM. Ten sam kod działa w przeglądarce, w CLI i będzie działał w serwerze MCP albo w Electronie.

## 10. Zapis

- UI zapisuje stan (`ui/state.json`) i układ (`ui/layout.json`) osobno od treści.
- Edycja treści z UI zmienia tylko wskazane klucze przez `yaml` Document API: komentarze, kolejność pól i wolne notatki w treści zostają.
- Serwer obserwuje katalog projektu. Zmiana pliku przez agenta odświeża otwartą aplikację.

## 11. Etap późniejszy (tylko opis)

- Diff projektów: porównanie dwóch projektów o wspólnych rodzajach po `id`: byty tylko w A, tylko w B, różne pola. Wynik jako widok `list` z filtrem rodzaju różnicy. Podstawą jest `assemble` rdzenia, które daje kanoniczną postać bytu.
- Awans konceptu: przeniesienie bytu z projektu konceptów do mapy produkcji: kopia pliku, zmiana `state` z `concept` na `planned`, zamiana odwołań `alias:id` na lokalne, wpis w `evidence`. Zawsze za zgodą usera, z podglądem diffu.
- Implementacje importerów, serwer MCP (narzędzia `list`, `read`, `check`, `write` nad rdzeniem), Electron.

## 12. Decyzje podjęte bez usera (do przeglądu)

1. Format: Markdown z frontmatterem YAML dla bytów, YAML dla konfiguracji (rozdział 3).
2. Zero nowych zależności w czasie działania. Jedyna nowa zależność to `playwright` jako devDependency do testów porównawczych: nie trafia do aplikacji i nie ma kosztu w czasie działania.
3. Plansza i drzewo rysowane własnym płótnem (pan, zoom, karty HTML, krawędzie SVG) jak we wzorcu, nie przez `@xyflow/react`. Powód: 1:1 z wzorcem i wspólny ekstraktor testów. Tailwind nie jest używany przez nowe UI: styl wzorca jest zwykłym CSS z prefiksem `bp-`. Obie zależności zostały w `package.json` do decyzji usera.
4. Dotychczasowy kod SPA ze sztywnymi rodzajami (plansze, katalog, koncepty, etapy) został zastąpiony. Dotychczasowe dane `product-blueprint/model/` przeniesiono do projektu `projects/product-model/`, a ich rodzaje i widoki są szablonem `product-model`.
5. Nowa warstwa `src/core` (alias `@core`) obok warstw aplikacji: kod wspólny dla przeglądarki, serwera i CLI.
6. Stan UI i układ są w plikach projektu (`ui/`), nie w localStorage, żeby agent też je widział.
7. Stałe wzorca zapisane w kodzie HTML (kolory i nazwy systemów, etykiety rodzajów węzłów, etykiety statusów migracji) stały się danymi projektu (rodzaj `system`, listy wartości w definicjach, konfiguracja widoków). Nie wchodzą do eksportu JSON.
8. Spec nie czekał na akceptację.
9. Umowa DOM: widoki renderują strukturę wzorca z klasami i id z prefiksem `bp-` oraz z atrybutami `data-*` wzorca (np. `data-table`, `data-feature`). Te nazwy brzmią domenowo, ale są tylko nazwami stylu i kotwicami testów: zachowaniem sterują dane projektu. Zmiana nazw to mechaniczna podmiana w `classic.css`, komponentach i ekstraktorze testów.
10. Wzorzec trzyma wszystkie trzy zakładki w DOM i ukrywa nieaktywne, narzędzie montuje tylko aktywny widok. Test porównawczy traktuje element niezamontowany tak samo jak ukryty (to samo dla zaznaczenia i filtra odczytywanych z ukrytej warstwy). To jedyna normalizacja w teście poza prefiksem klas.
11. Przycisk wyboru projektu jest pierwszym elementem paska zakładek. To jedyna widoczna różnica względem wzorca (zakładki są przesunięte w prawo).
12. Styl makiet ekranów (`.bp-screen`, `.bp-si`) leży w pluginie projektu, nie w arkuszu rdzenia.
13. Sprawdzenia z `lint_schema.py`, których nie da się wyprowadzić z definicji rodzajów, nie zostały przeniesione, bo wymagałyby drugiego pliku kodu w projekcie: tabele bazy panelu muszą wskazywać tabelę, użycie tabeli z funkcji bez jej przełącznika, nazwy kolumn w `removes`, decyzja nieprzypięta do niczego, higiena tekstu. Mechanizm jest gotowy: reguły pluginu (`rules`) uruchamia `check`. Przejście wskazujące kotwicę zamiast id (`ref` z `by` i `also`) i cele kolumn migracji w postaci `tabela.kolumna` (`ref` z `separator`, `item` i `loose`) są już sprawdzane przez definicje rodzajów.
14. Stary kod SPA leży w `legacy/` obok narzędzia (poza repo narzędzia), do usunięcia po przeglądzie.
15. `playwright` 1.65.2 pobrał własną przeglądarkę Chromium (rewizja 1255) do pamięci podręcznej Playwrighta.
16. Motyw minimalny jako nakładka CSS na ten sam DOM, przełączana w menu projektu i pamiętana w przeglądarce (`localStorage`, klucz `blueprint.theme`), nie w plikach projektu: to preferencja oglądającego. Motyw klasyczny zostaje domyślny i jedyny porównywany ze wzorcem co do piksela.
17. Tryb ciemny tylko dla motywu minimalnego (inne wartości tych samych tokenów); motyw klasyczny nie ma trybu ciemnego.
18. Indeks dla agentów jako pliki TSV (jeden fakt w linii, grep) zamiast tabel Markdown: najtańszy format w pomiarze (`agent-index.md`, rozdział 2). `INDEX.md` zostaje krótką mapą w Markdown.
19. Wikilinki `[[rodzaj/id]]` są opcjonalne: działają w prozie, `check` je sprawdza, ale istniejącej prozy `accountant-panel` nie przepisano (zmieniłoby to eksport JSON i test bezstratności).
20. Wzmianki id w tekście (relacja `mention`) są wyłączone domyślnie i włączane per projekt (`index.mentions` w `project.yaml`), bo w pomiarze większość trafień to zwykłe słowa.
21. Typ `ref` dostał opcje `by` (odwołanie po wartości innego pola), `also` (wartości dozwolone bez bytu), `separator` (postać `id.element` w jednym tekście) i `loose` (tekst, który nie musi być odwołaniem), żeby sprawdzenia wzorca dało się wyrazić definicją rodzaju zamiast kodu projektu.
22. Serwer aplikacji przyjmuje żądania zapisu tylko z własnego adresu (nagłówek `Origin` równy adresowi serwera) i tylko z `Content-Type: application/json`; pliki spoza katalogu narzędzia, rejestru i projektów z rejestru nie są serwowane.
23. Komenda `new` zakłada projekt w dowolnym katalogu tą samą funkcją co UI; projekt jako kopia dostaje `AGENTS.md` i `CLAUDE.md` z szablonu `empty` (instrukcja źródłowego projektu dotyczy jego danych).
24. Filtr szablonu `|label` dla odwołania daje streszczenie bytu docelowego z szablonu `summary` jego rodzaju (zgodnie z umową indeksu), a nie pole `name`, bo rdzeń nie zna nazw pól. Domyślne `{pole}` bez zmian.
25. Plansza rozmieszcza węzły bez pozycji tylko przy pierwszym renderze i tylko z `autoLayout` w widoku; węzły dodane później (np. przełącznikiem) czekają na "Ułóż", żeby układ nie zmieniał się sam podczas pracy.
26. Projekty do wydania startują w stanie domyślnym: `accountant-panel` bez `ui/` (jak wzorzec), `product-model` tylko z `ui/layout.json` (czytelny układ trzech plansz). Testy pracują na kopiach projektów.
27. Usprawnienia UI po przeglądzie wzorców na Mobbin ([../research/ui-mobbin.md](../research/ui-mobbin.md)): paleta poleceń (Ctrl+K albo `/`), okno skrótów (`?`), znaleziska podzielone na błędy i ostrzeżenia, tryby nowego projektu jako karty, lista z widocznymi aktywnymi filtrami i panelem szczegółów w siatce. Nowe elementy powłoki są montowane poza kontenerami porównywanymi z wzorcem i pojawiają się dopiero po wywołaniu. Przełączniki zamiast pól wyboru i pozostałe szlify dotyczą tylko motywu minimalnego.
28. Indeks po drugim przeglądzie: piąta kolumna `warunek` w `edges.tsv`, warunek bytu jako koniunkcja z przodkami i alternatywa osadzeń, relacja `item` dla każdego celu z `#`, nieznana flaga komendy kończy się kodem 1, hierarchia także z pola `ref` z opcją `parent: true`, ostrzeżenia o streszczeniach (`summary-short`, `summary-long`, `summary-duplicate`).
29. Skille dla agentów leżą w `product-blueprint/.claude/skills/` i nie zostały zainstalowane w katalogu domowym usera. Instrukcja instalacji: [../agents/README.md](../agents/README.md).
30. Język narzędzia to angielski (decyzja usera z 2026-12-03, pod publikację open source). Teksty powłoki UI i domyślne etykiety widoków są po angielsku, bez mechanizmu wielu języków: projekt, który chce innych etykiet, ustawia je w `details.yaml` i `views/*.yaml`. Projekt `accountant-panel` ma polskie etykiety wpisane jawnie, więc zgodność 1:1 ze wzorcem zostaje. Wartości pola `state` to `built`, `planned`, `concept` (wcześniej polskie); dane `product-model` zostały przeliczone. Komunikaty walidacji, wyjście CLI, generowane `INDEX.md` i `FORMAT.md`, skille i dokumenty są jeszcze po polsku i czekają na osobny krok.

## 13. Plan etapów

1. Rdzeń: format, wczytywanie, rodzaje, lint, `INDEX.md`, `FORMAT.md`, CLI, składanie JSON.
2. Silnik przełączników, nakładek, szablonów, kosztu i wpływu.
3. Serwer, rejestr, powłoka UI, pluginy.
4. Widoki `graph`, `tree`, `doc`, `list`, panel przełączników i szczegółów.
5. Eksport wzorca do `projects/accountant-panel/` i test bezstratności co do bajta.
6. Renderer makiet i testy Playwright porównujące z wzorcem.

## 14. Testy i wyniki (2026-12-03)

Wszystkie komendy w `product-blueprint/`. Testy pracują na kopiach projektów w katalogu tymczasowym (nie tworzą `ui/` w `projects/`). `npm test` uruchamia po kolei `test:roundtrip`, `test:engine`, `test:core`, `test:index`, `test:editor`, `test:views` i `test:parity`.

| Komenda | Co sprawdza | Wynik |
| --- | --- | --- |
| `npm run typecheck`, `npm run build` | typy i build aplikacji | kod 0 |
| `npm run test:roundtrip` | JSON złożony z `projects/accountant-panel/` kontra zawartość `<script id="schema">` wzorca, co do bajta; `parse -> serialize` każdego pliku bytu; zachowanie komentarzy przy edycji | zgodny co do bajta (252382 znaki), 234/234 pliki |
| `npm run test:engine` | silnik przełączników kontra funkcje wycięte w locie z kodu wzorca (stan, kaskady, nakładki, koszt, sprawy otwarte, wpływ) w 51 stanach, plus 5 celowych mutacji konfiguracji | 85688 porównań, 0 różnic, wszystkie mutacje wykryte |
| `npm run test:core` | cykl `requires`, zepsuty `switches.yaml`, walidacja id, `unset`, odwołania typowane (`by`, `also`, `separator`, `loose`), filtr szablonu `|label` (9 szablonów), wpisy `importers` (brak pluginu, brak importera, zły wpis), ochrona API (Content-Type, Origin), `fs.allow` bez restartu, odświeżanie indeksu przez serwer po zmianie pliku i po edycji z UI | 27/27 |
| `npm run test:index` | budżety tokenów (tabela niżej), odwołania typowane, determinizm (19 plików, 0 różnic po drugim przebiegu), wykrywanie nieaktualnego indeksu, zgodność krawędzi (878 krawędzi, 0 `ref` bez celu), komendy na `product-model`, `list` (17/17 bytów `table`, stronicowanie, nieznany rodzaj kod 1), `new` (szablon, kopia z `AGENTS.md`, rejestr, duplikat id kod 1), wikilinki i wzmianki | OK |
| `npm run test:editor` | edycja bytu przez serwer i przez `patchEntity`: komentarze, kolejność kluczy i notatki zostają; zmiana na dysku w trakcie edycji | 25/25 |
| `npm run test:views` | Playwright: drzewo z pola dzieci i z odwołania do rodzica (oba tryby), drzewo `product-model` (27 węzłów), plugin z samym `rules.ts` w CLI, reguła pluginu na liście znalezisk w aplikacji (1 wpis, 1 uruchomienie), plansze `product-model` bez `ui/` (10, 21 i 4 karty, 0 nakładań, układ zapisany i ten sam po ponownym wczytaniu) | 12/12 sprawdzeń OK |
| `npm run test:parity` | Playwright: wzorzec i narzędzie obok siebie, 23 stany (domyślny, wszystko wyłączone, wszystko włączone, 20 losowych), zakresy: przełączniki, model bazy, szczegóły, ścieżki (oba tryby, każdy filtr gałęzi, makiety), migracja, nawigacja między widokami, nakładanie się węzłów | 1513171 porównań, 0 różnic treści i geometrii, 0 błędów konsoli, 0 nakładań (296 s) |
| `node tests/parity/run.mjs --only=overlaps --theme=minimal` i `--theme=minimal-dark` | nakładanie się węzłów w motywie minimalnym, 23 stany | 0 nakładań, 0 błędów konsoli w obu wariantach |
| `npm run check -- ../projects/accountant-panel` | walidacja, lint, konfiguracja, pluginy, indeks | 0 błędów, 0 ostrzeżeń |
| `npm run check -- ../projects/product-model` | jak wyżej | 0 błędów, 8 ostrzeżeń (systemy zewnętrzne `built` bez `evidence`, znane) |
| `node bin/blueprint.mjs index ../projects/accountant-panel --verify` | indeks aktualny | kod 0 |
| `node tests/parity/screenshots.mjs` (trzy motywy), `node tests/parity/pixel-diff.mjs` | zrzuty do `docs/parity/{reference,tool,minimal,minimal-dark}/` i porównanie pikseli wzorca z narzędziem | różnica 0,24-0,33% pikseli, poza paskiem zakładek najwyżej 129 pikseli na 1,7 mln |

Budżety tokenów (`npm run test:index`, `accountant-panel`, tokeny = znaki / 3,5):

| Pytanie | Przed | Po | Limit |
| --- | --- | --- | --- |
| mapa projektu (`INDEX.md`) | 17797 (`INDEX.md` + `FORMAT.md`) | 1054 | 1200 |
| kto wskazuje na `table/account` (cały byt): grep `edges.tsv` | 20800 (46 plików) | 681 | 1000 |
| kto wskazuje na `table/account` z kolumnami: grep `edges.tsv` | 20800 (46 plików) | 1482 | 1600 |
| kto wskazuje na `table/account`: `refs --in` | 20800 (46 plików) | 627 | 1000 |
| co zmienia `self-signup`: `impact` | 4900 (18 plików) | 179 | 600 |
| gałąź do `step/bulk-summary`: `path` | 13700 (90 plików) | 186 | 200 |

`INDEX.md` projektu `product-model`: 686 tokenów.

Test porównawczy wykrywa realne różnice: zmiana jednego słowa w opisie jednej tabeli projektu daje 2 różnice i kod wyjścia 1.
