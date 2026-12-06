---
name: requil-plugin
description: Writes a Requil project plugin (plugins/<name>/ listed in project.yaml) with a card renderer, a custom view type using ViewContext, rules checked by check and the importer interface, decides whether a plugin or a core change is needed, and tests it through check and the app. Use when YAML configuration is not enough, for example "write a plugin", "write a Requil plugin", "custom mockup renderer", "custom renderer", "custom view", "add a lint rule to the project", "project lint rule", "importer from code".
---

# requil-plugin: the project's own code

`requil` = `sh <skill>/scripts/requil.sh`, where `<skill>` is the folder of this `SKILL.md`: the launcher finds the tool and runs `node <tool>/bin/requil.mjs` with the same arguments; `sh <skill>/scripts/requil.sh doctor .` prints the tool directory (`<tool>`) and what is missing (exit code 3 of the launcher means no tool was found). Contract (the final truth): `<tool>/src/core/model/plugin.types.ts`; description: chapter 8 of `docs/specs/requil-spec.md` and the "Plugins" section in `<tool>/README.md`. The contract changes: read `plugin.types.ts` (77 lines) before you write.

## Plugin or core?

- Plugin: something specific to one project (a mockup of this app's screen, a consistency rule of this domain, an importer from this repository). It cannot be expressed in the view YAML.
- Core (skill `requil-dev`): something every project would need (a new block type, a new view option, a new command). The core must not know a domain.
- First check whether configuration is enough (skill `requil-views`): templates, `record`/`list` cards, `doc` blocks, `details.yaml`.

## Structure

```
<project>/
  project.yaml            plugins: [plugins/<name>]
  plugins/<name>/
    index.tsx             export const plugin = { id, renderers?, views?, rules?, importers? }
    rules.ts              optional: export const rules, importers (no React)
    <name>.css            optional, import './<name>.css' in index.tsx
```

- Keep rules and importers in `rules.ts` and re-export them in `plugin` in `index.tsx` (as in the example). The CLI (`check`) loads `rules.ts` (or `rules.js`) from the plugin directory first, and `index.*` only when it is missing; the app loads `index.*`. The re-export gives the same rules in both places.
- `index.tsx` (or `.ts`, `.jsx`, `.js`) is loaded by the browser. It may import `react` and types with `import type { ... } from '@core/model'`. Do not import tool code other than types.
- An entry in `plugins` can also point directly to the module file.
- Name the plugin's CSS classes with your own prefix (for example `starter-...`), not `bp-` (that is the core's namespace).
- Write plugin code like the tool code: arrow functions, `type`, no `any`, no comments, one component per file in a larger plugin.

## Parts

| Part | Type | Where it is used |
| --- | --- | --- |
| `renderers: { name: Component }` | `RendererProps`: `value`, `entity?`, `bundle`, `isOn`, `options?` | a `graph` card `{ type: plugin, renderer: name, options }`, a mockup in `tree` (`screen.renderer`) |
| `views: { type: Component }` | `ViewProps`: `view` (the view YAML), `context` | `views/<id>.yaml` with `type: type` |
| `rules: Rule[]` | `{ id, check: ({ bundle }) => Finding[] }` | `requil check .` (findings with your codes) |
| `importers: Importer[]` | `{ id, title, describe, run }` | only an interface for now, nothing runs it |

The view `context`: `bundle`, `engine` (for example `engine.effective(switchState, 'screen')` gives the entities with overlays applied), `switchState`, `isOn(object)` (the `when`/`unless` conditions), `viewState`/`setViewState` (state in `ui/state.json`), `navigate({ view?, kind, id })`, `showDetails({ kind, id })`, `renderers`, `findRenderer(name)`.

A working example (renderer, view, rule, CSS): `examples/plugins/starter-rules/` with the views `examples/views/screens.yaml` (a type from the plugin) and `examples/views/cards.yaml` (a `plugin` card). To try it: copy `../requil-new-project/examples/starter/` to a temporary directory, add `plugins/starter-rules/`, both views, the screen without a section `examples/entities/screen/invoice-export.md` (and its id in `_order.yaml`), and in `project.yaml` set `plugins: [plugins/starter-rules]` and `views: [catalog, screens, cards]`. `requil check .` gives exit code 0 and `warning entities/screen/invoice-export.md: screen without a "Purpose" section. [screen-purpose]`. A shipped one with a view type and a rule: `templates/packs/release-notes/plugins/release-timeline/`.

## Rules

```ts
import type { Finding, Rule } from '@core/model';

export const rules: Rule[] = [
  {
    id: 'screen-purpose',
    check: ({ bundle }) =>
      (bundle.entities.screen ?? [])
        .filter((entity) => !entity.data.purpose)
        .map((entity): Finding => ({ level: 'warning', code: 'screen-purpose', message: 'screen without a "Purpose" section.', file: entity.file, kind: 'screen', id: entity.id })),
  },
];
```

- `bundle.entities[kind]` is the entities from the files (without overlays); `entity.data` is the data, `entity.file` the relative path.
- `level: 'error'` gives exit code 1 in `check`. The finding code should say what is wrong (kebab-case).
- A rule must be a pure function: no file writes and no network.
- An exception in a rule does not stop `check`: it gives the `plugin-rule-error` error with the rule id. Findings that do not match the schema (a `level` other than `error`/`warning`, a missing `code` or `message`) give `plugin-rule-invalid`.

## Importer (interface only)

`Importer.run(context)` receives `sourceRoot`, `options`, `readFile`, `glob`, `bundle` and returns `{ entities, missing, findings }`; every entity has `state: built` and a non-empty `evidence`. The entry in `project.yaml`: `importers: [{ plugin, id, sourceRoot, options }]`. Today nothing runs importers: map code by hand (skill `requil-map-code`), and write an importer only when asked, with a result that matches `ImportResultSchema` (`src/shared/plugins/import-result.schema.ts`).

## Testing

1. `requil check .`: loads the plugin (errors `plugin-not-found`, `plugin-load`, `plugin-invalid`) and runs the rules (`plugin-rule-error`, `plugin-rule-invalid`). Expect exit code 0 and rule findings where they should be. Also check the negative case (break one entity on a copy of the project).
2. The app: run `npm run dev` in the tool, open `http://127.0.0.1:4310/?project=<id>` (the project must be in the registry; another registry: the `REQUIL_REGISTRY` variable). A plugin load error goes to the findings list in the project menu. Check the browser console.
3. A plugin is not part of the tool's `npm run build` or `npm run typecheck`, and Vite only strips the types on load: a type error will not stop the plugin. Write carefully and narrow `unknown` (the renderer's `value` has no type).
