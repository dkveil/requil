# Requil

A local tool for mapping a product: files for agents, a UI for people. A project is a folder of Markdown and YAML files that describe what the product is made of (screens, endpoints, tables, features, decisions) and how the parts relate. The UI renders those files as boards, trees, lists and documents; agents read and edit the same files through a token-cheap index and a CLI.

Status: early, private, not yet ready for outside use.

## Layout

- `requil/` is the tool (Vite, React, TypeScript): `src/`, `bin/`, `tests/`. See `requil/README.md` and `requil/AGENTS.md`. `requil/.claude/skills/requil-dev/` is the contributor skill.
- `templates/` holds project templates (`projects/<id>/`), HTML card templates (`cards/<id>/`) and kind packs that add kinds, views and plugins to an existing project (`packs/<id>/`), each with a `template.yaml`.
- `skills/` holds the user-facing agent skills: `requil-read`, `requil-edit`, `requil-new-project`, `requil-views`, `requil-plugin`, `requil-map-code`.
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

## Local-only material

The reference page, the local projects (`reference-project`, `reference-concepts`, `product-model`) and the comparison screenshots contain company data and are ignored by git. The byte-for-byte and 1:1 comparison tests need them, so those tests only run on a machine that has them.
