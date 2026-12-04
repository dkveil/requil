# Skills

User-facing agent skills for working with Requil projects: `requil-read` (fast answers from the index), `requil-docs` (decisions, milestones and notes), `requil-edit`, `requil-new-project`, `requil-views`, `requil-plugin`, `requil-map-code`. The skill for contributors who change the tool, `requil-dev`, is not here; it lives in `requil/.claude/skills/requil-dev/`.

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

## Check a skill

Run every command in its `SKILL.md`, `reference/` and `examples/` against `examples/demo`. Each must work as written and give the output the text claims. Check that `name` equals the folder, that the frontmatter parses as YAML (a plain `description` must not contain ` #` or `: `; reword it or put it in quotes) and that the files contain no em dashes or en dashes.

## Install

Run from `requil/`:

```
node bin/requil.mjs skills list
node bin/requil.mjs skills install --project <dir> --agent all --dry-run
node bin/requil.mjs skills install --project <dir> --agent all
node bin/requil.mjs skills install --user requil-read requil-edit
node bin/requil.mjs skills status --project <dir> --agent all
```

- Targets: Claude Code reads `<dir>/.claude/skills/<name>` and `~/.claude/skills/<name>`; Codex reads `<dir>/.agents/skills/<name>` (and the same folder in every parent up to the repository root) and `~/.agents/skills/<name>`. `--agent claude` is the default, `--agent codex` writes the `.agents` folder, `--agent all` writes both.
- `--user` installs into the home directory. Set `REQUIL_HOME` to use another directory as the home, for example a temporary folder in tests: `REQUIL_HOME=/tmp/home node bin/requil.mjs skills install --user`.
- `install` copies the folders; `--link` creates a link instead (a junction on Windows), so the installed skill follows the repository. Names after the options limit the run to those skills.
- Each target folder keeps `.requil-skills.json` with the content hashes of the last install. `status` compares every file of a skill and prints `up to date`, `behind` (an older install that was not edited since), `differs` (edited, or installed some other way) or `missing`.
- `install` creates missing skills, updates `behind` ones and keeps `up to date` ones. It refuses a skill that `differs`, writes nothing and exits with code 1; add `--force` to overwrite. `--dry-run` prints the plan and writes nothing.
- By hand: copy or link the skill folders into `~/.claude/skills/` (global) or into a project's `.claude/skills/`. A link works on Linux, macOS and Git Bash; on Windows without administrator rights use a junction: `mklink /J %USERPROFILE%\.claude\skills\requil-read <repo>\skills\requil-read`. Any other agent reads `SKILL.md` directly.
