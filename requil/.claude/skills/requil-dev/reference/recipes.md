# Recipes for developing the tool

Paths are relative to `requil/`. Before you start, read the matching document in `../docs/specs/` and the existing counterpart (the model to follow).

## New view type `<x>`

1. Configuration schema: `src/core/views/<x>-view.schema.ts` (zod, a pure module), function `parse<X>ViewConfig(view) => { config, error }`; export it in `src/core/views/index.ts`. Model: `list-view.schema.ts`.
2. Check in `check`: an entry in the `viewConfigChecks` map in `src/core/views/view-config-checks.ts` (or `registerViewConfigCheck`, like `tree` in `src/server/project-check/config-findings.ts`). Without it the type is `view-type-unknown`.
3. Component: `src/features/<x>-view/` (`components/`, `hooks/use-<x>-view.ts`, `model/`, `index.ts`). It receives `ViewProps` (`view`, `context` from `@core/model`).
4. Registration: `BUILT_IN_VIEWS` in `src/features/views/built-in-views.ts`.
5. Capabilities for the panels: `registerViewCapabilities('<x>', { isEntityShown, domId })` from `@features/views`, so that links from the details panel and `navigate` work.
6. View state through `context.viewState`/`setViewState` (it goes to `ui/state.json` under `views.<id>`).
7. Document `../docs/specs/views/<x>.md`, an entry in chapter 7 of the spec, an example in a project other than `reference-project` (for example `projects/product-model/views/`), a test in `tests/views/`.

## New details block

1. Block schema in `src/core/views/details-config.schema.ts`, added to `DetailsBlockSchema`.
2. Build the model in `src/features/details/model/` (model: `build-reference-blocks.ts`), render in `components/details-block.tsx`.
3. The block table in `../docs/specs/details.md`.

## New CLI command `<k>`

1. Query logic in the core: `src/core/index/queries/<k>.ts` (a pure function over `ProjectIndex`), exported in the barrel `@core/index`.
2. Command: `src/cli/commands/<k>.ts` with `export const run<K> = (parsed: ParsedArgs, runtime) => number | Promise<number>`; input through `openQuery` and `resolveEntity` (`src/cli/query-context.ts`), output through `printList`/`printText` (`query-output.ts`, flags `--limit`, `--offset`, `--budget`, `--json`).
3. Registration in `COMMANDS` and a line in `USAGE` in `src/cli/main.ts`; a flag that takes a value is added to `VALUE_FLAGS` in `parse-args.ts`.
4. Document: the command table in `../docs/specs/agent-index.md` chapter 7 and the list in `format.md`; a recipe in `INDEX.md` only through the generator (`src/core/agent-docs/build-index-doc.ts`).
5. Test in `tests/index/` (character budget, exit code, unknown address).

## New kind field option or field type

1. `FieldDef` in `src/core/model/bundle.types.ts` and `FieldDefSchema` in `src/core/schema/field-def.schema.ts`.
2. Validation: `src/core/lint/validate-value.ts`, references: `check-ref.ts`, index edges: `src/core/index/collect-edges.ts`, description in `FORMAT`: `src/core/agent-docs/describe-field.ts`.
3. Edit form: `src/features/entity-editor/`.
4. Document: chapter 5 of the spec and `format.md`. Test: `tests/core/`.

## New core lint rule

Only when it follows from the definitions (not from a domain): `src/core/lint/`, a kebab-case finding code, level `error` only for data that breaks loading or references. Domain rules go into a project plugin (skill `requil-plugin`).

## Changing the entity file format

`src/core/format/serialize-entity-file.ts` and `parse-entity-file.ts`. `npm run test:roundtrip` must still give a byte-for-byte match, and `test:editor` 15/15. A format change requires the owner's consent.
