---
name: blueprint-dev
description: Rozwija samo narzędzie Product Blueprint (kod w product-blueprint/src, testy w tests/): warstwy i aliasy, konwencje kodu (zero komentarzy, kebab-case, strzałki, type, bez any, rdzeń bez wiedzy o domenie), przepisy na nowy typ widoku, typ bloku szczegółów i komendę CLI, bramka testów i zasada 1:1 ze wzorcem (umowa DOM, motyw klasyczny nietykalny). Używaj przy zmianach kodu narzędzia, np. "dodaj typ widoku", "nowa komenda CLI", "napraw błąd w narzędziu", "zmień rdzeń", "add a view type", "fix the blueprint tool", "add a CLI command".
---

# blueprint-dev: rozwój narzędzia

Katalog narzędzia: `product-blueprint/` (ten skill leży w `.claude/skills/blueprint-dev/`). Komendy uruchamiaj w nim. Kontrakt: `../docs/specs/product-blueprint-spec.md` i dokumenty obok; zmiana zachowania wymaga zmiany dokumentu w tym samym kroku.

## Warstwy (`src/`, aliasy w `tsconfig.json` i `vite.config.ts`)

| Warstwa | Alias | Co | Nie wolno |
| --- | --- | --- | --- |
| `core/` | `@core` | czyste funkcje: format, bundle, lint, schematy, szablony, silnik przełączników, indeks, schematy widoków | Reacta (poza `import type` w `model/plugin.types.ts`), DOM, `node:*` |
| `server/` | `@server` | system plików, rejestr, API dla aplikacji, zapis indeksu | Reacta |
| `cli/` | `@cli` | `main.ts`, `parse-args.ts`, `commands/<komenda>.ts` | logiki rdzenia w komendzie |
| `app/` | brak (wejście) | punkt wejścia, motywy, most testowy | |
| `widgets/` | `@widgets` | powłoka (`workspace`) | |
| `features/` | `@features` | widoki (`*-view`), szczegóły, przełączniki, edytor, wybór projektu | importów z innych features poza barrelem |
| `entities/` | `@entities` | `project`: store, API, akcje | |
| `shared/` | `@shared` | `lib/` (np. `zod-setup`), `components/canvas`, `plugins/` | importów z wyższych warstw |

Importy w dół warstw, między folderami przez barrel `index.ts` (jawna lista eksportów), względne tylko wewnątrz folderu.

## Konwencje (egzekwowane w review)

- Zero komentarzy (żadnych banerów, JSDoc, opisów). Wyjątek: jedna linia "dlaczego" przy nieoczywistym obejściu.
- Pliki kebab-case, named exports (bez `export default`), strzałki zamiast `function`, `type` zamiast `interface`, zero `enum`, zero `any` (`unknown` i zawężanie).
- Nigdy `x === undefined`: truthiness albo `== null`.
- Dane z zewnątrz (YAML, JSON, HTTP) przez schemat zod `XSchema`, typ przez `z.infer`, import zod z `@shared/lib/zod-setup`.
- Guard clauses, `catch (error)`, stałe `SCREAMING_SNAKE_CASE` z jednostką (`DEFAULT_BUDGET_CHARS`).
- Plik do ok. 250 linii, komponent na plik, stan i efekty w hookach `use-*.ts`, propsy destrukturyzowane w sygnaturze.
- Rdzeń nie zna domeny: w `src/` nie ma słów ani stałych domeny projektów (nazwy rodzajów, pól, etykiet). Wszystko przychodzi z YAML projektu. Teksty powłoki UI i domyślne etykiety widoków po angielsku; projekt nadpisuje etykiety w swoim YAML.
- Reużywaj komponentów z `src/shared/components` (`Dialog`, `DialogActions`, `DialogError`, `PopoverMenu`, `Canvas`) i hooków z `@shared/lib/overlay` (`useModalFocus`, `useDismiss`, `useMenuKeyboard`). Nie twórz drugiej kopii okna, menu ani ich stylów w folderze feature'a; wspólne style menu i okien są w `src/app/styles/shell.css`.
- Bez nowych zależności i bez zmian `package.json` bez zgody usera.
- Dokumenty po polsku, bez em dash i en dash.

## Zasada 1:1 ze wzorcem

- `reference/accountant-panel/db-playground.html` (w paczce) jest wzorcem: projekt `accountant-panel` ma dawać ten sam DOM, teksty i geometrię. Katalogi `reference/` i `legacy/` tylko do odczytu.
- Umowa DOM: klasy i id wzorca z prefiksem `bp-`, atrybuty `data-*` bez zmian, `data-bp-*` wolne dla narzędzia.
- `src/app/styles/classic.css` (motyw klasyczny) jest nietykalny. Nowe style w osobnych plikach; motyw minimalny tylko pod `[data-bp-theme=minimal]` (`docs/specs/ui-theme.md`).
- Nie zmieniaj treści `projects/accountant-panel/`: to fixture testów bezstratności i porównania.

## Bramka testów (przed oddaniem)

```
npm run typecheck        # tsc --noEmit
npm run build            # typy i build Vite
npm run test:roundtrip   # JSON z accountant-panel co do bajta = wzorzec; parse -> serialize każdego pliku
npm run test:engine      # silnik przełączników kontra kod wzorca
npm run test:core        # rdzeń na projekcie przykładowym
npm run test:index       # budżety indeksu, determinizm, świeżość
npm run test:editor      # edycja przez serwer i patchEntity zachowuje komentarze i kolejność
npm run test:parity      # Playwright: wzorzec kontra narzędzie (długie; zawęż: node tests/parity/run.mjs --only=model)
npm run test:views       # widoki na projekcie minimalnym i product-model, reguły pluginu w UI, plansze bez pozycji
npm run check -- ../projects/accountant-panel   # 0 błędów, 0 ostrzeżeń
```

Uruchamiaj testy dotyczące zmiany w trakcie, całą bramkę przed oddaniem. Wynik raportuj liczbami z wyjścia, nie słowem "działa". Zmiana generatora indeksu zmienia `INDEX.md`/`index/` projektów: odśwież je `npm run check -- ../projects/<id>` i opisz w raporcie.

## Przepisy

Nowy typ widoku, nowy blok szczegółów, nowa komenda CLI, nowa opcja pola rodzaju, nowa reguła lintu: `reference/recipes.md`.

## Uruchamianie kodu TS w Node

`node bin/run-ts.mjs <plik.ts> [argumenty]` ładuje moduł przez Vite SSR (aliasy działają) i woła eksport `main(args): Promise<number>`. Tak działają `bin/blueprint.mjs` i testy w `tests/*/run.mjs`.
