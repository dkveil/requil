---
name: blueprint-plugin
description: Pisze plugin projektu Product Blueprint (plugins/<nazwa>/ wskazany w project.yaml) z rendererem kart, własnym typem widoku z ViewContext, regułami sprawdzanymi przez check i interfejsem importera, rozstrzyga, czy potrzebny jest plugin, czy zmiana rdzenia, i testuje go przez check i aplikację. Używaj, gdy konfiguracja YAML nie wystarcza, np. "napisz plugin", "własny renderer makiety", "własny widok", "dodaj regułę lintu do projektu", "importer z kodu", "write a blueprint plugin", "custom renderer", "project lint rule".
---

# blueprint-plugin: kod własny projektu

`bp` = `node <narzędzie>/bin/blueprint.mjs`. Kontrakt (prawda ostateczna): `<narzędzie>/src/core/model/plugin.types.ts`, opis: rozdział 8 `docs/specs/product-blueprint-spec.md` i sekcja "Pluginy" w `<narzędzie>/README.md`. Kontrakt się zmienia: przed pisaniem przeczytaj `plugin.types.ts` (77 linii).

## Plugin czy rdzeń?

- Plugin: coś specyficznego dla jednego projektu (makieta ekranu tej aplikacji, reguła spójności tej domeny, importer z tego repo). Nie da się tego wyrazić w YAML widoku.
- Rdzeń (skill `blueprint-dev`): coś, czego potrzebowałby każdy projekt (nowy typ bloku, nowa opcja widoku, nowa komenda). Rdzeń nie może znać domeny.
- Najpierw sprawdź, czy wystarczy konfiguracja (skill `blueprint-views`): szablony, karty `record`/`list`, bloki `doc`, `details.yaml`.

## Budowa

```
<projekt>/
  project.yaml            plugins: [plugins/<nazwa>]
  plugins/<nazwa>/
    index.tsx             export const plugin = { id, renderers?, views?, rules?, importers? }
    rules.ts              opcjonalnie: export const rules, importers (bez Reacta)
    <nazwa>.css           opcjonalnie, import './<nazwa>.css' w index.tsx
```

- Reguły i importery trzymaj w `rules.ts` i re-eksportuj je w `plugin` w `index.tsx` (jak w przykładzie). CLI (`check`) ładuje najpierw `rules.ts` (albo `rules.js`) z katalogu pluginu, a dopiero bez niego `index.*`; aplikacja ładuje `index.*`. Re-eksport daje te same reguły w obu miejscach.
- `index.tsx` (albo `.ts`, `.jsx`, `.js`) ładuje przeglądarka. Może importować `react` i typy `import type { ... } from '@core/model'`. Nie importuj kodu narzędzia poza typami.
- Wpis w `plugins` może też wskazywać wprost plik modułu.
- Klasy CSS pluginu nazywaj własnym prefiksem (np. `starter-...`), nie `bp-` (to przestrzeń rdzenia).
- Kod pluginu pisz jak kod narzędzia: strzałki, `type`, bez `any`, bez komentarzy, komponent na plik przy większym pluginie.

## Części

| Część | Typ | Gdzie użyta |
| --- | --- | --- |
| `renderers: { nazwa: Komponent }` | `RendererProps`: `value`, `entity?`, `bundle`, `isOn`, `options?` | karta `graph` `{ type: plugin, renderer: nazwa, options }`, makieta w `tree` (`screen.renderer`) |
| `views: { typ: Komponent }` | `ViewProps`: `view` (YAML widoku), `context` | `views/<id>.yaml` z `type: typ` |
| `rules: Rule[]` | `{ id, check: ({ bundle }) => Finding[] }` | `bp check .` (znaleziska z Twoimi kodami) |
| `importers: Importer[]` | `{ id, title, describe, run }` | na razie tylko interfejs, nic go nie uruchamia |

`context` widoku: `bundle`, `engine` (np. `engine.effective(switchState, 'screen')` daje byty z nakładkami), `switchState`, `isOn(obiekt)` (warunki `when`/`unless`), `viewState`/`setViewState` (stan w `ui/state.json`), `navigate({ view?, kind, id })`, `showDetails({ kind, id })`, `renderers`, `findRenderer(nazwa)`.

Działający przykład (renderer, widok, reguła, CSS): `examples/plugins/starter-rules/` z widokami `examples/views/ekrany.yaml` (typ z pluginu) i `examples/views/karty.yaml` (karta `plugin`). Próba: skopiuj `../blueprint-new-project/examples/starter/` do katalogu tymczasowego, dodaj `plugins/starter-rules/`, oba widoki, ekran bez sekcji `examples/entities/screen/invoice-export.md` (i jego id w `_order.yaml`), w `project.yaml` `plugins: [plugins/starter-rules]` i `views: [katalog, ekrany, karty]`. `bp check .` daje kod 0 i `uwaga entities/screen/invoice-export.md: ekran bez sekcji „Po co”. [screen-purpose]`. Przykład z produkcji: `projects/accountant-panel/plugins/screen-mockup/index.tsx`.

## Reguły

```ts
import type { Finding, Rule } from '@core/model';

export const rules: Rule[] = [
  {
    id: 'screen-purpose',
    check: ({ bundle }) =>
      (bundle.entities.screen ?? [])
        .filter((entity) => !entity.data.purpose)
        .map((entity): Finding => ({ level: 'warning', code: 'screen-purpose', message: 'ekran bez sekcji „Po co”.', file: entity.file, kind: 'screen', id: entity.id })),
  },
];
```

- `bundle.entities[rodzaj]` to byty z plików (bez nakładek); `entity.data` to dane, `entity.file` ścieżka względna.
- `level: 'error'` daje kod wyjścia 1 w `check`. Kod znaleziska ma mówić, co jest nie tak (kebab-case).
- Reguła musi być czystą funkcją: bez zapisu plików i bez sieci.
- Wyjątek w regule nie zatrzymuje `check`: daje błąd `plugin-rule-error` z id reguły. Znaleziska spoza schematu (`level` inny niż `error`/`warning`, brak `code` albo `message`) dają `plugin-rule-invalid`.

## Importer (tylko interfejs)

`Importer.run(context)` dostaje `sourceRoot`, `options`, `readFile`, `glob`, `bundle` i zwraca `{ entities, missing, findings }`; każdy byt z `state: built` i niepustym `evidence`. Wpis w `project.yaml`: `importers: [{ plugin, id, sourceRoot, options }]`. Dziś nic nie uruchamia importerów: mapowanie kodu rób ręcznie (skill `blueprint-map-code`), a importer pisz tylko na prośbę, z wynikiem zgodnym z `ImportResultSchema` (`src/shared/plugins/import-result.schema.ts`).

## Test

1. `bp check .`: wczytuje plugin (błędy `plugin-not-found`, `plugin-load`, `plugin-invalid`) i uruchamia reguły (`plugin-rule-error`, `plugin-rule-invalid`). Kod 0, a znaleziska reguł tam, gdzie powinny być. Sprawdź też przypadek negatywny (zepsuj jeden byt na kopii projektu).
2. Aplikacja: w narzędziu `npm run dev`, otwórz `http://127.0.0.1:4310/?project=<id>` (projekt musi być w rejestrze; inny rejestr: zmienna `BLUEPRINT_REGISTRY`). Błąd ładowania pluginu trafia na listę znalezisk w menu projektu. Sprawdź konsolę przeglądarki.
3. Plugin nie wchodzi do `npm run build` ani `npm run typecheck` narzędzia, a Vite przy ładowaniu tylko usuwa typy: błąd typu nie zatrzyma pluginu. Pisz ostrożnie i zawężaj `unknown` (`value` renderera nie ma typu).
