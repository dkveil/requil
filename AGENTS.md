# Requil: repository map

Requil is a local tool that keeps a product map as Markdown and YAML project folders, shows it in a web UI and exposes it to agents through an index and a CLI. Read `CONTEXT.md` for the vocabulary.

## Folders

| Folder | What it is | Governing instructions |
| --- | --- | --- |
| `requil/` | The tool: `src/`, `bin/`, `tests/`, `package.json` | `requil/AGENTS.md` and `requil/.claude/skills/requil-dev/` |
| `templates/` | Project templates (`projects/`) and card templates (`cards/`) | `templates/AGENTS.md` |
| `skills/` | User-facing agent skills | `skills/AGENTS.md` |
| `examples/` | Tracked example projects and `registry.yaml` | `examples/AGENTS.md` |
| `projects/` | Git-ignored local workspace with private projects | none |
| `docs/` | `specs/`, `research/`, `agents/`, `schemas/` | `docs/specs/requil-spec.md` |

Run commands for the tool from `requil/`. How to add things: `CONTRIBUTING.md`.

## Rules

- Everything is in English: code, UI, docs, skills, commits. No em dashes or en dashes in docs.
- No comments in code. Conventional commits with an English subject, no AI footers.
- Push only when the owner asks.

## Never

- Touch or commit anything under `reference/` or `legacy/`.
- Commit private projects under `projects/` or any project's `ui/state.json`.
