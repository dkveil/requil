# Requil: agent instructions

A local tool for mapping products. Project files are for agents, the UI is for people. The tool knows no domain: entity kinds, views and texts come from the project data.

## Start here

- Contract: `../docs/specs/requil-spec.md` (and the documents next to it: `format.md`, `switches.md`, `details.md`, `agent-index.md`, `ui-theme.md`, `views/*.md`). A change in behavior means a change to the document in the same step.
- Skills (Agent Skills format; any other agent reads `SKILL.md` directly):
  - `.claude/skills/requil-dev`: changes to the tool code, layers, conventions, recipes, test gate.
  - `../skills/requil-read`, `../skills/requil-edit`: reading and changing project entities.
  - `../skills/requil-plan`: planning a concept into stages, areas of a tree, the stage brief.
  - `../skills/requil-new-project`, `../skills/requil-views`, `../skills/requil-plugin`, `../skills/requil-map-code`: new projects, views and switches, plugins, mapping code.
- Projects live outside this directory: tracked examples in `../examples/` (registry `../examples/registry.yaml`), local projects in the git-ignored `../projects/` (registry `../projects/registry.local.yaml`), or the registry in the `REQUIL_REGISTRY` variable. Templates: `../templates/projects/<id>/`, `../templates/cards/<id>/` and packs `../templates/packs/<id>/` (`../docs/specs/packs.md`).

## Commands

```
npm run dev                                  # the app, http://127.0.0.1:4310/?project=<id>
node bin/requil.mjs check <project dir>      # validates a project, refreshes INDEX.md, FORMAT.md, index/
node bin/requil.mjs                          # list of CLI commands (same as: npm run requil)
npm run typecheck && npm run build
npm run test:roundtrip && npm run test:engine && npm run test:core && npm run test:index && npm run test:editor && npm run test:views && npm run test:concepts
npm run test:templates                       # templates, packs and examples: template.yaml, contents, check, card sanitizer
npm run test:packs                           # pack planning and install, CLI and API
npm run test:cards && npm run test:tree-focus && npm run test:tab-groups   # Playwright: cards, tree focus, tabs, menu and themes
npm test                                     # every suite
```

## Hard rules

- Zero comments in code. Kebab-case files, named exports, arrow functions, `type`, no `enum` and no `any`, no `=== undefined`. External data goes through zod from `@shared/lib/zod-setup`. Import through the layer aliases (`@core`, `@server`, `@cli`, `@widgets`, `@features`, `@entities`, `@shared`).
- Reusable components live in `src/shared/components` and are reused, not copied: dialogs through `Dialog`, `DialogActions`, `DialogError`, `NameDialog`, menus through `PopoverMenu`, canvases through `Canvas`, overlay behavior through the hooks from `@shared/lib/overlay`. Before you write a new shell component, check whether one already exists; when you need the same layout a second time, move it to `shared` and use it in both places.
- `src/core` is pure functions with no React and no DOM. `src/` contains no words from any project domain.
- The look is `src/app/styles/base.css` plus the minimal layer `src/app/styles/theme-minimal.css` (rules under `[data-bp-theme=minimal]`, schemes through `data-bp-scheme`); both are ordinary code, keep their layering (`../docs/specs/ui-theme.md`). `../reference/` must not be touched, and the content of `projects/reference-project` must not change: it is the fixture of the round-trip and engine tests.
- No new dependencies and no `package.json` changes without the owner's consent. Git: commit straight to `main` often, without asking (conventional commit messages in English, no AI footers), no pull requests; push only when the owner asks.
- All code, UI text, documents, agent instructions and commit messages are in English. Documents contain no em dashes or en dashes. A project overrides view labels in its own YAML.
- Report the result of your work with numbers from the commands you ran.
