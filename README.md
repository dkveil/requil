# Requil

A local tool for mapping a product: files for agents, a UI for people. A project is a folder of Markdown and YAML files that describe what the product is made of (screens, endpoints, tables, features, decisions) and how the parts relate. The UI renders those files as boards, trees, lists and documents; agents read and edit the same files through a token-cheap index and a CLI.

Status: early, private, not yet ready for outside use.

## Layout

- `requil/` is the tool (Vite, React, TypeScript): `src/`, `bin/`, `tests/`. See `requil/README.md` and `requil/AGENTS.md`. `requil/.claude/skills/requil-dev/` is the contributor skill.
- `templates/` holds project templates (`projects/<id>/`), HTML card templates (`cards/<id>/`) and kind packs that add kinds, views and plugins to an existing project (`packs/<id>/`), each with a `template.yaml`.
- `skills/` holds the user-facing agent skills: `requil-read`, `requil-edit`, `requil-plan`, `requil-docs`, `requil-new-project`, `requil-views`, `requil-plugin`, `requil-map-code`. Install them into a project or your home with `node requil/bin/requil.mjs skills install --project <dir>` (or `--user`, `--agent claude|codex|all`). Every skill carries the launcher `scripts/requil.sh`, which runs the tool only from a trusted source (`REQUIL_TOOL_DIR`, the stamp `skills install` writes, the repository around the skill), never from a path in project content; on a new machine run `sh ~/.claude/skills/requil-read/scripts/requil.sh doctor <project dir>` first (`docs/agents/README.md`). An application repository whose code the map follows gets the `requil-sync` skill folder: `node requil/bin/requil.mjs hook <map project> --repo <id> --out-dir <app repo>/.claude/skills/requil-sync`, then `sh .claude/skills/requil-sync/scripts/requil-sync.sh doctor` in that repository (`docs/specs/mapping.md`).
- `examples/` holds tracked example projects (`demo`, `sandbox`) and `registry.yaml`.
- `projects/` is the git-ignored local workspace: `registry.local.yaml` and private projects. Projects created in the app go here.
- `docs/` holds `specs/`, `research/`, `agents/` and `schemas/`.

The app opens the projects listed in `examples/registry.yaml` and `projects/registry.local.yaml`. For contributors: `CONTRIBUTING.md`, `CONTEXT.md` (glossary) and `AGENTS.md`.

## Run

```
cd requil
npm install
npm run dev
```

Then open http://127.0.0.1:4310.

## Documentation in Requil

A project keeps the documentation of the application next to its map: decisions, milestones (stages of work as documents) and notes, each linked to the screens, features, concepts and stages it is about. The `docs` pack brings them (`node requil/bin/requil.mjs pack add <project dir> docs --samples`); the `product` and `product-model` templates already have it. In the app they form the `Docs` tab group: a milestones board, lists of milestones, decisions and notes, a decisions board and a map of links. Agents find them through `INDEX.md` (a Documents section and `index/docs.tsv`) and the CLI: `list <dir> decision --where status=open`, `refs <dir> <address> --in --kind decision`, `changes <dir>`. The skill `requil-docs` describes how to write and keep them.

## Local-only material

The reference page and the local projects (`reference-project`, `product-model` and others) contain company data and are ignored by git. The byte-for-byte round-trip and engine tests need them, so those tests only run on a machine that has them.
