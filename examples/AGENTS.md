# Examples

Tracked example projects. They show what a project looks like, serve as the demo in the app and as the fixture of the public tests.

## Rules

- Neutral, invented data in English. No company names, no real product content, nothing copied from `projects/`.
- Each example passes `node bin/requil.mjs check ../examples/<id>` (run from `requil/`) with 0 errors and 0 warnings.
- Every example is a complete project: `project.yaml`, `kinds/`, `views/`, `entities/` and the project's `AGENTS.md` and `CLAUDE.md`.

## Generated files

Committed: `INDEX.md`, `FORMAT.md`, `index/`. Run `check` after every change so they stay current.

Not committed: `ui/state.json` (git-ignored).

## Add an example

1. Create `examples/<id>/` (copy a template with `node bin/requil.mjs new ../examples/<id> --id <id> --name <name> --template <template id>`).
2. Add entities, then run `check` until it reports nothing.
3. Add the project to `examples/registry.yaml`, following the entries already there.
4. Open it in the app (`npm run dev`) and look at every view.

Private projects do not go here; they stay in the git-ignored `projects/`.
