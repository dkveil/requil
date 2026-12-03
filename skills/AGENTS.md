# Skills

User-facing agent skills for working with Requil projects: `requil-read`, `requil-edit`, `requil-new-project`, `requil-views`, `requil-plugin`, `requil-map-code`. The skill for contributors who change the tool, `requil-dev`, is not here; it lives in `requil/.claude/skills/requil-dev/`.

## A skill folder

```
skills/<id>/
  SKILL.md        required
  reference/      optional: details read only when needed
  examples/       optional: verified examples
```

`SKILL.md` starts with frontmatter:

```yaml
---
name: requil-read
description: What the skill does and exactly when to use it, with the phrases a user would say.
---
```

`name` equals the folder name. The `description` is what an agent matches against, so make it precise: the task, the trigger phrases, what it excludes.

## Writing rules

- Imperative and concrete. Say which command to run, not what to consider.
- Give commands the agent can run as written, in the order to run them. Put long material in `reference/` and link it from `SKILL.md`.
- Take the tool path from the project's `INDEX.md` (the "Recipes" heading), never from the skill's own location, because an installed skill can live anywhere.
- English only, no em dashes or en dashes, no comments in code samples.
- Use the vocabulary of `CONTEXT.md`.

## Install

Users copy or link the skill folders into `~/.claude/skills/` (global) or into a project's `.claude/skills/`. A link works on Linux, macOS and Git Bash; on Windows without administrator rights use a junction: `mklink /J %USERPROFILE%\.claude\skills\requil-read <repo>\skills\requil-read`. Any other agent reads `SKILL.md` directly.

## Check a skill

Run every command in its `SKILL.md`, `reference/` and `examples/` against `examples/demo`. Each must work as written and give the output the text claims. Check that `name` equals the folder and that the files contain no em dashes or en dashes.
