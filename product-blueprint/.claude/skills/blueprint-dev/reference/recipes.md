# Przepisy rozwoju narzędzia

Ścieżki względne do `product-blueprint/`. Zanim zaczniesz, przeczytaj odpowiedni dokument w `../docs/specs/` i istniejący odpowiednik (wzór).

## Nowy typ widoku `<x>`

1. Schemat konfiguracji: `src/core/views/<x>-view.schema.ts` (zod, czysty moduł), funkcja `parse<X>ViewConfig(view) => { config, error }`; eksport w `src/core/views/index.ts`. Wzór: `list-view.schema.ts`.
2. Sprawdzenie w `check`: wpis w mapie `viewConfigChecks` w `src/core/views/view-config-checks.ts` (albo `registerViewConfigCheck` jak `tree` w `src/cli/commands/config-findings.ts`). Bez tego typ jest `view-type-unknown`.
3. Komponent: `src/features/<x>-view/` (`components/`, `hooks/use-<x>-view.ts`, `model/`, `index.ts`). Dostaje `ViewProps` (`view`, `context` z `@core/model`).
4. Rejestracja: `BUILT_IN_VIEWS` w `src/features/views/built-in-views.ts`.
5. Możliwości dla paneli: `registerViewCapabilities('<x>', { isEntityShown, domId })` z `@features/views`, żeby linki ze szczegółów i `navigate` działały.
6. Stan widoku przez `context.viewState`/`setViewState` (trafia do `ui/state.json` pod `views.<id>`).
7. Dokument `../docs/specs/views/<x>.md`, wpis w rozdziale 7 specu, przykład w projekcie spoza `accountant-panel` (np. `projects/product-model/views/`), test w `tests/views/`.

## Nowy blok szczegółów

1. Schemat bloku w `src/core/views/details-config.schema.ts` i dopisanie do `DetailsBlockSchema`.
2. Budowa modelu w `src/features/details/model/` (wzór: `build-reference-blocks.ts`), render w `components/details-block.tsx`.
3. Tabela bloków w `../docs/specs/details.md`.

## Nowa komenda CLI `<k>`

1. Logika zapytania w rdzeniu: `src/core/index/queries/<k>.ts` (czysta funkcja nad `ProjectIndex`), eksport w barrelu `@core/index`.
2. Komenda: `src/cli/commands/<k>.ts` z `export const run<K> = (parsed: ParsedArgs, runtime) => number | Promise<number>`; wejście przez `openQuery` i `resolveEntity` (`src/cli/query-context.ts`), wyjście przez `printList`/`printText` (`query-output.ts`, flagi `--limit`, `--offset`, `--budget`, `--json`).
3. Rejestracja w `COMMANDS` i linia w `USAGE` w `src/cli/main.ts`; flaga z wartością dopisana do `VALUE_FLAGS` w `parse-args.ts`.
4. Dokument: tabela komend w `../docs/specs/agent-index.md` rozdział 7 i lista w `format.md`; przepis w `INDEX.md` tylko przez generator (`src/core/agent-docs/build-index-doc.ts`).
5. Test w `tests/index/` (budżet znaków, kod wyjścia, nieznany adres).

## Nowa opcja pola rodzaju albo typ pola

1. `FieldDef` w `src/core/model/bundle.types.ts` i `FieldDefSchema` w `src/core/schema/field-def.schema.ts`.
2. Walidacja: `src/core/lint/validate-value.ts`, odwołania: `check-ref.ts`, krawędzie indeksu: `src/core/index/collect-edges.ts`, opis w `FORMAT`: `src/core/agent-docs/describe-field.ts`.
3. Formularz edycji: `src/features/entity-editor/`.
4. Dokument: rozdział 5 specu i `format.md`. Test: `tests/core/`.

## Nowa reguła lintu rdzenia

Tylko gdy wynika z definicji (nie z domeny): `src/core/lint/`, kod znaleziska kebab-case, poziom `error` tylko dla danych, które psują wczytanie albo odwołania. Reguły domenowe idą do pluginu projektu (skill `blueprint-plugin`).

## Zmiana formatu zapisu bytu

`src/core/format/serialize-entity-file.ts` i `parse-entity-file.ts`. `npm run test:roundtrip` musi dalej dawać zgodność co do bajta, a `test:editor` 15/15. Zmiana formatu wymaga zgody usera.
