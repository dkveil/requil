---
name: requil-dev
description: Develops the Requil tool itself (code in requil/src, tests in tests/). Covers layers and aliases, code conventions (zero comments, kebab-case, arrow functions, type, no any, a core with no domain knowledge), recipes for a new view type, a new details block type and a new CLI command, the look (base.css plus the minimal layer) and the test gate. Use for any change to the tool code, for example "add a view type", "add a CLI command", "fix a bug in the tool", "fix the Requil tool", "change the core".
---

# requil-dev: developing the tool

Tool directory: `requil/` (this skill lives in `.claude/skills/requil-dev/`). Run commands in it. Contract: `../docs/specs/requil-spec.md` and the documents next to it; a change in behavior requires a change to the document in the same step.

## Layers (`src/`, aliases in `tsconfig.json` and `vite.config.ts`)

| Layer | Alias | What | Not allowed |
| --- | --- | --- | --- |
| `core/` | `@core` | pure functions: format, bundle, lint, schemas, templates, switch engine, index, view schemas | React (except `import type` in `model/plugin.types.ts`), DOM, `node:*` |
| `server/` | `@server` | file system, registry, API for the app, writing the index | React |
| `cli/` | `@cli` | `main.ts`, `parse-args.ts`, `commands/<command>.ts` | core logic inside a command |
| `app/` | none (entry) | entry point, themes, test bridge | |
| `widgets/` | `@widgets` | the shell (`workspace`) | |
| `features/` | `@features` | views (`*-view`), details, switches, editor, project switcher | imports from other features except through the barrel |
| `entities/` | `@entities` | `project`: store, API, actions | |
| `shared/` | `@shared` | `lib/` (for example `zod-setup`), `components/canvas`, `plugins/` | imports from higher layers |

Imports go down the layers, between folders through the barrel `index.ts` (an explicit export list), relative only inside a folder.

## Conventions (enforced in review)

- Zero comments (no banners, no JSDoc, no descriptions). Exception: one "why" line next to a non-obvious workaround.
- Kebab-case files, named exports (no `export default`), arrow functions instead of `function`, `type` instead of `interface`, zero `enum`, zero `any` (`unknown` and narrowing).
- Never `x === undefined`: use truthiness or `== null`.
- External data (YAML, JSON, HTTP) goes through a zod schema `XSchema`, the type through `z.infer`, zod imported from `@shared/lib/zod-setup`.
- Guard clauses, `catch (error)`, `SCREAMING_SNAKE_CASE` constants with the unit (`DEFAULT_BUDGET_CHARS`).
- A file up to about 250 lines, one component per file, state and effects in `use-*.ts` hooks, props destructured in the signature.
- The core knows no domain: `src/` contains no words or constants from any project domain (names of kinds, fields, labels). Everything comes from the project YAML. A project overrides view labels in its own YAML.
- Reuse the components from `src/shared/components` (`Dialog`, `DialogActions`, `DialogError`, `NameDialog`, `PopoverMenu`, `Canvas`) and the hooks from `@shared/lib/overlay` (`useModalFocus`, `useDismiss`, `useMenuKeyboard`). Do not create a second copy of a dialog, a menu or their styles in a feature folder; the shared menu and dialog styles are in `src/app/styles/shell.css`.
- No new dependencies and no `package.json` changes without the owner's consent.
- All code, UI text, documents, agent instructions and commit messages are in English. Documents contain no em dashes or en dashes.

## Look and fixtures

- The look is `src/app/styles/base.css` (the base stylesheet) plus `src/app/styles/theme-minimal.css` (the minimal layer on top, all rules under `[data-bp-theme=minimal]`, the dark values under `[data-bp-scheme=dark]`). Both are ordinary code. Keep the layering: do not flatten selectors or move layer rules into the base. Feature styles live next to the feature, with their minimal rules under the same attribute. `index.html` sets `data-bp-theme="minimal"`; the color scheme is `light`, `dark` or `system` (`docs/specs/ui-theme.md`).
- Class and id names use the `bp-` prefix; `data-bp-*` attributes are free for the tool.
- The directories `reference/` and `legacy/` (paths from the repository root) are read-only.
- Do not change the content of `projects/reference-project/`: it is the fixture of the lossless round trip and the engine tests.

## Test gate (before handing over)

```
npm run typecheck        # tsc --noEmit
npm run build            # types and the Vite build
npm run test:roundtrip   # JSON from reference-project byte for byte = reference; parse -> serialize of every file
npm run test:engine      # switch engine against the reference code
npm run test:core        # the core on a sample project
npm run test:index       # index budgets, determinism, freshness
npm run test:editor      # editing through the server and patchEntity keeps comments and order
npm run test:views       # views on a minimal project and on product-model, plugin rules in the UI, boards without positions
npm run test:templates   # templates/ (projects, cards, packs) and examples/: template.yaml, declared contents, check on a copy, card sanitizer, pack install
npm run test:packs       # pack plan and install, conflicts, YAML merges, CLI exit codes, API routes
npm run test:cards       # HTML cards on the board in every color scheme, the card sanitizer
npm run test:tree-focus  # tree view focus, layer visibility, legend island, features button drag
npm run test:tab-groups  # tab groups, project menu, zoom bar, theme switch and ?theme= links
npm run test:docs-core   # links to features, concepts and stages, Markdown, the entity page
npm run test:docs-edit   # create and delete routes and CLI, the create form, link autocomplete, the status board
npm run check -- ../projects/reference-project   # 0 errors, 0 warnings
```

The suites that need local-only fixtures (`../projects/reference-project`, `../projects/product-model`, `../reference/`) print `SKIPPED: local fixture <path> is not present` and exit 0 when one is missing; `REQUIL_LOCAL_FIXTURES=<dir>` replaces the repository root for that lookup. Public fixtures are `../examples/demo` and `../examples/sandbox`; tests copy projects to a temporary directory. Shared helpers (paths, browser launch, a server on a copy of the projects) are in `tests/support/`; screenshots go to the git-ignored `tests/out/`.

Run the tests that concern your change while you work, and the whole gate before handing over. Report the result with numbers from the output, not with the word "works". A change to the index generator changes the `INDEX.md`/`index/` of the projects: refresh them with `npm run check -- ../projects/<id>` (and `../examples/<id>` for the tracked examples) and describe it in the report.

## Recipes

New view type, new details block, new CLI command, new kind field option, new lint rule: `reference/recipes.md`.

## Running TS code in Node

`node bin/run-ts.mjs <file.ts> [arguments]` loads the module through Vite SSR (aliases work) and calls the export `main(args): Promise<number>`. This is how the tests in `tests/*/run.mjs` work.

`bin/requil.mjs` runs a cached bundle of `src/cli/main.ts` from `node_modules/.cache/requil-cli/cli-<key>.mjs` (`bin/cli-cache.mjs`, built by `bin/build-cli.mjs`). The key is a hash of the content of every file under `src/` and `bin/` plus `package.json`, `package-lock.json` and `tsconfig.json`, so any edit rebuilds it on the next call (about 0.2 s). Project plugins still load through Vite, started only when a plugin is loaded. `REQUIL_CLI_CACHE=off` runs the CLI through Vite SSR as before.
