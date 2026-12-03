# Product Blueprint

Lokalne narzędzie do mapowania produktów. Pliki projektu są dla agentów (czytelne bez uruchamiania aplikacji), UI jest dla ludzi (plansze, drzewa, listy, przełączniki, szczegóły). Narzędzie nie zna żadnej domeny: rodzaje bytów, widoki i teksty pochodzą z danych projektu. Pełny opis formatu: `../docs/specs/product-blueprint-spec.md`.

## Uruchomienie

```
npm ci
npm run dev
```

Aplikacja wstaje pod `http://127.0.0.1:4310`. Port zmienia zmienna `BLUEPRINT_PORT` albo flaga `npx vite --port 4311`. Konkretny projekt otwiera adres `?project=<id>`; bez parametru otwiera się pierwszy projekt z rejestru.

`npm run build` sprawdza typy i buduje aplikację. Pluginy projektów nie wchodzą do builda: przeglądarka ładuje je w czasie działania z serwera deweloperskiego.

## Rejestr projektów

Rejestr to plik YAML z listą ścieżek. Domyślnie `../projects/registry.yaml` (względem tego katalogu), inny wskazuje zmienna `BLUEPRINT_REGISTRY`. Ścieżki są liczone od pliku rejestru, `id`, nazwa i opis projektu pochodzą z jego `project.yaml`.

```yaml
projects:
  - path: accountant-panel
  - path: ../../inne-repo/docs/mapa-produkcji
```

Nowy projekt tworzy się w UI: przycisk z nazwą projektu w górnym pasku, potem "Nowy projekt…". Do wyboru: pusty, z szablonu (`templates/<id>/`) albo kopia rodzajów, widoków, `switches.yaml`, `details.yaml`, `exports/` i `plugins/` innego projektu, bez bytów i bez stanu UI (z `AGENTS.md` i `CLAUDE.md` z szablonu `empty`). Katalog powstaje obok pliku rejestru, a wpis trafia do rejestru. Bez UI to samo robi `node bin/blueprint.mjs new <katalog> --id <id> --name <nazwa> [--template <id> | --copy <katalog projektu>] [--registry <plik>]` (katalog dowolny, wpis do rejestru podanego albo domyślnego, gdy istnieje).

## Struktura projektu

```
<projekt>/
  project.yaml          id, nazwa, opis, warunki, uses, pluginy, kolejność widoków
  switches.yaml         przełączniki i nakładki (opcjonalnie)
  details.yaml          układ paneli szczegółów (opcjonalnie)
  kinds/<rodzaj>.yaml   definicje rodzajów bytów
  entities/<rodzaj>/    byty (<id>.md: frontmatter YAML i sekcje Markdown) oraz _order.yaml
  views/<id>.yaml       widoki: graph, tree, doc, list albo typ z pluginu
  concepts/<id>.yaml    concepts: named sets of switches (optional)
  exports/<nazwa>.yaml  składanie bytów w jeden JSON (opcjonalnie)
  plugins/<nazwa>/      kod własny projektu
  ui/state.json         stan UI (zapisuje aplikacja)
  ui/layout.json        pozycje węzłów na planszach (zapisuje aplikacja)
  INDEX.md, FORMAT.md   generowane dla agentów
```

Zmiana pliku treści na dysku (np. przez agenta) odświeża otwartą aplikację. Zapisy do `ui/` nie odświeżają widoku.

## Pluginy

`project.yaml`: `plugins: [plugins/<nazwa>]`. Wskazany katalog musi mieć `index.tsx` (albo `index.ts`, `index.jsx`, `index.js`), wskazany plik jest ładowany wprost. Moduł eksportuje nazwany obiekt `plugin` typu `BlueprintPlugin` (`src/core/model/plugin.types.ts`), czyli część UI (`renderers`, `views`) i opcjonalnie część logiczną (`rules`, `importers`):

```tsx
import { useState } from 'react';
import type { BlueprintPlugin, RendererProps, ViewProps } from '@core/model';
import './moj-plugin.css';

const Makieta = ({ value, isOn }: RendererProps) => <div className="moja-makieta">{String(value)}</div>;

const MojWidok = ({ view, context }: ViewProps) => {
  const [licznik, setLicznik] = useState(0);
  const pierwszy = context.bundle.entities.screen?.[0];
  return (
    <button onClick={() => (pierwszy ? context.showDetails({ kind: 'screen', id: pierwszy.id }) : setLicznik(licznik + 1))}>
      {view.name}: {licznik}
    </button>
  );
};

export const plugin = { id: 'moj-plugin', renderers: { makieta: Makieta }, views: { 'moj-typ': MojWidok } } satisfies BlueprintPlugin;
```

Plugin może importować `react` (ta sama instancja co aplikacja), typy z `@core/model` i własne pliki CSS (`import './plik.css'`). Reguły (`rules`) z `plugin` aplikacja uruchamia raz na wczytanie projektu, a ich znaleziska pokazuje na liście znalezisk wczytania. Widok z pluginu działa, gdy plik w `views/` ma `type` równy kluczowi w `views` pluginu. Dostaje `view` (konfigurację z YAML) i `context`: `bundle`, `engine`, `switchState`, `isOn`, `viewState` i `setViewState` (stan widoku w `ui/state.json`), `navigate` (skok do bytu w innym widoku), `showDetails` (panel szczegółów bytu), `renderers` i `findRenderer`. Błąd ładowania pluginu trafia na listę znalezisk wczytania (menu projektu).

Reguły i importery można trzymać w osobnym `rules.ts` obok `index.tsx`, bez Reacta:

```ts
import type { Importer, Rule } from '@core/model';

export const rules: Rule[] = [{ id: 'bez-opisu', check: ({ bundle }) => [] }];
export const importers: Importer[] = [];
```

CLI (`check`) ładuje najpierw `rules.ts`, a gdy go nie ma, `index.*`. Przeglądarka ładuje tylko `index.*`, więc reguły widoczne w aplikacji muszą być w `plugin`. Importery są na razie tylko interfejsem: wpis `importers: [{ plugin, id, sourceRoot, options }]` w `project.yaml` (schemat `ImporterRefSchema`, `src/core/schema/importer-ref.schema.ts`; `check` ostrzega `importer-plugin-missing`, gdy `plugin` nie jest `id` ani nazwą katalogu pluginu z `plugins`, i `importer-missing`, gdy plugin nie ma importera o tym `id`), wynik `{ entities, missing, findings }` sprawdzany schematem `ImportResultSchema` (`src/shared/plugins/import-result.schema.ts`); opis w rozdziale 8 specu.

## CLI

```
npm run check -- ../projects/accountant-panel
node bin/blueprint.mjs            # lista komend
```

Każda komenda ma listę dozwolonych flag; nieznana flaga kończy się kodem 1 z podpowiedzią najbliższej. Komendy:

| Komenda | Co robi |
| --- | --- |
| `check <katalog> [--no-write]` | wczytuje projekt, sprawdza rodzaje, odwołania (także `ref-by-ambiguous`, `ref-loose-suspect`), wikilinki, streszczenia, konfigurację widoków i `switches.yaml`, reguły pluginów (`plugin-rule-error` przy wyjątku reguły) i wpisy `importers`; bez `--no-write` odświeża `INDEX.md`, `FORMAT.md` i cały `index/`, z `--no-write` zgłasza `index-stale`. Kod 1 przy błędach |
| `index <katalog> [--verify]` | tylko zapis indeksu; `--verify` nic nie pisze, kod 1 gdy indeks nieaktualny |
| `export <katalog> <nazwa> [--out plik]` | dokument JSON według `exports/<nazwa>.yaml` |
| `import-json <katalog> <nazwa> <plik.json \| plik.html#id>` | rozkłada dokument na pliki bytów |
| `new <katalog> --id <id> --name <nazwa> [--template <id> \| --copy <katalog>] [--registry <plik>]` | nowy projekt (wyżej) |
| `find`, `list`, `show`, `card`, `refs`, `path`, `subtree`, `impact` | zapytania dla agentów (niżej) |
| `concept <project dir> [concept id] [--features a,b,c \| --selected]` | the list of concepts or the brief of one concept for a coding agent (`../docs/specs/concepts.md`) |

## Komendy zapytań dla agentów

Agent czyta projekt tanio: najpierw `INDEX.md` (podaje skrót `bp` ze ścieżką narzędzia), potem jedna komenda albo grep w `index/*.tsv`, plik bytu na końcu. Komendy (`node bin/blueprint.mjs <komenda> <katalog> ...`, flagi `--limit` (`0` = tylko liczba), `--offset`, `--budget`, `--json` (zwarty JSON, też z limitem i budżetem)):

- `find <tekst> [--kind rodzaj]`: byty po id, aliasie, opisie albo treści pól (miejsce trafienia z kluczem elementu listy).
- `list <rodzaj>`: wszystkie byty rodzaju (adres i opis).
- `card <adres>`: opis, warunek, osadzenia, hierarchia, odwołania pogrupowane (ucięta grupa podpowiada `refs`).
- `refs <adres> [--in|--out] [--rel r] [--kind rodzaj]`: krawędzie z warunkiem; adres `rodzaj/id#lista.klucz` zawęża do elementu.
- `path <adres>`, `subtree <adres> [--depth N]`: hierarchia z pól `children` i `ref` z `parent: true`.
- `impact <id przełącznika>`, `show <adres> [--brief] [--sections a,b]`.

Adresy, pliki indeksu (`edges.tsv` z kolumną `warunek`), notacja warunków, relacje, budżety tokenów i świeżość: `../docs/specs/agent-index.md`.

## Motywy

Dwa motywy z tym samym DOM: klasyczny (domyślny, styl wzorca 1:1, `src/app/styles/classic.css`) i minimalny (nakładka `src/app/styles/theme-minimal.css`) w wariancie jasnym i ciemnym. Wybór w menu projektu (sekcja "Wygląd"), pamiętany w `localStorage` przeglądarki (`blueprint.theme`); parametr `?theme=minimal|minimal-dark|minimal-system|classic` ma pierwszeństwo. Opis: `../docs/specs/ui-theme.md`.

## Paleta poleceń i skróty

`Ctrl+K` (`⌘K` na macOS) albo `/` poza polem tekstowym otwiera paletę: szuka bytów w indeksie projektu (identyfikator, aliasy, opis, wartości pól; jak `blueprint find`), widoków, projektów z rejestru i poleceń (motywy, "Znaleziska wczytania", "Nowy projekt", "Skróty klawiszowe"). Wyniki są w grupach z licznikiem; strzałki wybierają, Enter otwiera (byt: przejście do widoku, który go pokazuje), Escape zamyka i oddaje fokus. `?` pokazuje listę wszystkich skrótów, ta sama lista jest w menu projektu.

| Skrót | Gdzie | Działanie |
| --- | --- | --- |
| `Ctrl+K`, `/` | wszędzie (`/` poza polem tekstowym) | paleta poleceń |
| `?` | poza polem tekstowym | lista skrótów |
| `Esc` | okno, menu, panel | zamyka, fokus wraca na miejsce |
| `+` `=` `-` `0` | płótno | powiększ, pomniejsz, 100% |
| `J`, `K` | lista | następna, poprzednia pozycja |
| `↑`, `↓` | wiersz listy z fokusem | sąsiedni wiersz |
| `Enter`, `Spacja` | wiersz listy | zaznacz albo odznacz |

Kod: `src/features/command-palette/`, `src/features/shortcuts/` (stan okien powłoki, skróty globalne, lista skrótów). Opis: `../docs/specs/ui-theme.md`, sekcja "Powłoka".

## Testy

| Skrypt | Co sprawdza |
| --- | --- |
| `npm run typecheck`, `npm run build` | typy (`tsc --noEmit`) i build aplikacji |
| `npm run test:roundtrip` | JSON złożony z `projects/accountant-panel/` kontra JSON wzorca co do bajta; `parse -> serialize` każdego pliku bytu; zachowanie komentarzy przy edycji |
| `npm run test:engine` | silnik przełączników, nakładek, kosztu i wpływu kontra kod wzorca w 51 stanach plus celowe mutacje |
| `npm run test:core` | cykl `requires`, zepsuty `switches.yaml`, walidacja id, `unset`, odwołania typowane, filtr szablonu `|label`, wpisy `importers`, ochrona API (Content-Type, Origin), `fs.allow`, odświeżanie indeksu przez serwer |
| `npm run test:index` | budżety tokenów, odwołania typowane, determinizm indeksu, wykrywanie nieaktualnego indeksu, zgodność krawędzi, komendy na `product-model`, `list` i `new`, wikilinki i wzmianki |
| `npm run test:editor` | edycja bytu przez serwer i `patchEntity`: komentarze, kolejność kluczy i notatki zostają |
| `npm run test:views` | Playwright: drzewo z pola dzieci i z odwołania do rodzica, drzewo `product-model`, plugin z samym `rules.ts` w CLI, reguły pluginu na liście znalezisk w aplikacji, plansze `product-model` bez `ui/` (rozmieszczenie węzłów bez pozycji, 0 nakładań, zapis układu) |
| `npm run test:parity` | Playwright: wzorzec i narzędzie obok siebie w 23 stanach (treść, geometria, błędy konsoli, nakładanie węzłów); `--theme=minimal|minimal-dark` dla motywu minimalnego. Opis: `../docs/parity/README.md` |
| `npm run test:screenshots` | zrzuty do `../docs/parity/` i porównanie pikseli wzorca z narzędziem |
| `npm test` | wszystkie powyższe skrypty `test:*` poza zrzutami, po kolei |

Testy pracują na kopiach projektów w katalogu tymczasowym: nie zmieniają `../projects/` i nie tworzą tam `ui/`.

## Skille i `AGENTS.md`

- `AGENTS.md` (i `CLAUDE.md` z linią `@AGENTS.md`): instrukcja dla agenta rozwijającego narzędzie.
- `.claude/skills/blueprint-*/SKILL.md`: `blueprint-read` (czytanie), `blueprint-edit` (zmiany bytów), `blueprint-new-project` (nowy projekt i rodzaje), `blueprint-views` (widoki, szczegóły, przełączniki), `blueprint-plugin`, `blueprint-map-code`, `blueprint-dev` (rozwój narzędzia). Instalacja poza tym katalogiem: `../docs/agents/README.md`.
- Każdy projekt (i szablon w `templates/`) ma własny krótki `AGENTS.md` i `CLAUDE.md` dla agenta pracującego na danych.
