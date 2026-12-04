# Contributing

## Run

```
cd requil
npm install
npm run dev
```

The app opens at http://127.0.0.1:4310. Other commands, all from `requil/`:

```
npm run typecheck && npm run build
node bin/requil.mjs                          # list of CLI commands
node bin/requil.mjs check ../examples/demo   # validate a project
npm run test:templates                       # validate every template
```

Tests are separate scripts (`test:core`, `test:index`, `test:editor`, `test:views`, `test:concepts`, `test:repo`, `test:cards`, `test:mapping`, `test:packs`, `test:skills`, `test:engine`, `test:roundtrip` and others in `requil/package.json`); `npm test` runs them all. Run the ones that cover your change, not the whole suite.

## I want to add or change

| I want to add | Touch | Read | Run |
| --- | --- | --- | --- |
| A project template | `templates/projects/<id>/` | `templates/AGENTS.md` | `npm run test:templates` |
| A card template | `templates/cards/<id>/` | `templates/AGENTS.md` | `npm run test:templates` |
| A pack | `templates/packs/<id>/` | `templates/AGENTS.md`, `docs/specs/packs.md` | `npm run test:templates`, `npm run test:packs` |
| A skill | `skills/<id>/SKILL.md` | `skills/AGENTS.md` | run the commands in its examples; `node bin/requil.mjs skills install --project <temp dir> --dry-run` |
| A pack embedded in a project template | `templates/projects/<id>/` (the files an install writes) | `templates/AGENTS.md`, `docs/specs/packs.md` | `npm run test:templates` |
| An example project | `examples/<id>/`, `examples/registry.yaml` | `examples/AGENTS.md` | `node bin/requil.mjs check ../examples/<id>` |
| A view type | `requil/src/features/`, `requil/src/core/views/` | `requil/.claude/skills/requil-dev/SKILL.md`, `docs/specs/views/` | `npm run test:views` |
| A CLI command | `requil/src/cli/commands/`, `requil/src/cli/main.ts` | `requil/.claude/skills/requil-dev/SKILL.md` | `npm run test:core`, then the command by hand |
| A check rule | `requil/src/core/lint/` or `requil/src/core/views/` | `docs/specs/requil-spec.md` | `npm run test:core` |

A change in behavior also changes the matching document in `docs/specs/` in the same commit.

## Rules

- Everything is in English: code, UI text, CLI text, docs, skills, commits.
- No comments in code. Names and small functions carry the meaning.
- Reuse shared components and helpers from `requil/src/shared`; do not copy them. The code rules are in `requil/AGENTS.md`.
- Docs and skills contain no em dashes and no en dashes.
- Commits are conventional (`feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`) with an English subject. No AI footers or co-author lines.
- No new dependencies without the owner's consent.

## Never commit

- Anything under `projects/`: it is the git-ignored local workspace for private projects.
- Anything under `reference/` or `legacy/`.
- `ui/state.json` of any project.

## Tests without local fixtures

Some tests use private local material (the reference page for the round-trip and engine tests, and private projects). On a machine without it they skip and report that they skipped; they do not fail. Public tests use `examples/demo`.
