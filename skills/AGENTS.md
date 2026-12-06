# Skills

User-facing agent skills for working with Requil projects: `requil-read` (fast answers from the index), `requil-docs` (decisions, milestones and notes), `requil-edit`, `requil-plan` (stages of a concept), `requil-new-project`, `requil-views`, `requil-plugin`, `requil-map-code`. The skill for contributors who change the tool, `requil-dev`, is not here; it lives in `requil/.claude/skills/requil-dev/`.

## A skill folder

```
skills/<id>/
  SKILL.md            required
  scripts/requil.sh   required: the launcher, the same file in every skill
  reference/          optional: details read only when needed
  examples/           optional: verified examples
```

`SKILL.md` starts with frontmatter:

```yaml
---
name: requil-read
description: What the skill does and exactly when to use it, with the phrases a user would say.
---
```

`name` equals the folder name. The `description` is what an agent matches against, so make it precise: the task, the trigger phrases, what it excludes.

A skill folder is self-contained: copied or linked anywhere, it works. Add a script or another file only when it removes several manual steps or prevents a mistake agents really make, never as a wrapper that only renames a CLI command.

## The launcher

`scripts/requil.sh` finds the tool and runs `node <tool>/bin/requil.mjs "$@"`. It is POSIX `sh` (macOS, Linux, Git Bash on Windows) and needs only `node` and `git`. It runs only a tool from a trusted source, in this order, and the first source that is set decides:

1. the environment variable `REQUIL_TOOL_DIR` (a wrong value is an error);
2. the stamp `.requil-tool` in the skill folder: one line with the absolute path of the tool, written by `skills install` into every copied skill (not into a linked one). A stamp whose path is gone is an error that says to rerun `skills install`, not a step to the next source;
3. the skill folder itself when it sits in a Requil repository (`skills/<id>/` next to `requil/`), which covers linked installs and the repository. A folder inside a `.claude` or `.agents` skills directory never counts.

Project content never chooses the tool: a project folder is data and can come from anywhere. When no source resolves, the launcher fails closed with exit code 3. If the project's `INDEX.md` (the first directory argument that has one, or the current directory) names a tool in its "Recipes" heading, the error prints that path as a hint (`INDEX.md points at <path>; if you trust it, set REQUIL_TOOL_DIR=<path>`) and never runs it.

Exit codes: the tool's own code; `3` when no trusted tool was found (with a line saying what to set); `4` when `node` is not on the path.

`sh scripts/requil.sh doctor [project dir]` prints the tool directory and how it was found, the tool version and commit, the node version against the requirement (`engines.node` of the tool's `package.json`, else that of the Vite it builds with), whether the dependencies are installed, and for a project (the argument, or the current directory when it has `project.yaml`) its id, the `check --no-write` result line and the tracked repositories with their checkout found or missing. It resolves the tool the same way (a stale stamp or a tool only named by `INDEX.md` is a `problem:` line with the same hint). It ends with `OK: ready` (exit 0) or `FAILED: N problem(s)` (exit 1) after one `problem:` line per missing piece with the fix; wrong usage exits 2. It is the first thing to run on a new machine.

The copies are identical: edit `requil-read/scripts/requil.sh`, copy it over the others (`for d in */scripts; do [ "$d" = requil-read/scripts ] || cp requil-read/scripts/requil.sh "$d/"; done` in `skills/`), keep the executable bit (`git update-index --chmod=+x`). `npm run test:skills` fails when the copies differ.

## Writing rules

- Imperative and concrete. Say which command to run, not what to consider.
- Give commands the agent can run as written, in the order to run them. Put long material in `reference/` and link it from `SKILL.md`.
- Run the tool through the launcher. Every `SKILL.md` defines the shorthand once, at the top: `requil` = `sh <skill>/scripts/requil.sh`, where `<skill>` is the folder of that `SKILL.md`, and writes the commands as `requil <command> . ...`. Never write a tool path into a skill: an installed skill can live anywhere, and the launcher finds the tool. Where a skill needs the tool directory itself (templates, source files, `npm run dev`), it calls it `<tool>` and points at `doctor`, which prints it.
- English only, no em dashes or en dashes, no comments in code samples or scripts.
- Use the vocabulary of `CONTEXT.md`.

## Check a skill

Run every command in its `SKILL.md`, `reference/` and `examples/` against `examples/demo`, with `requil` replaced by `sh skills/<id>/scripts/requil.sh` (an absolute path when you run it from the project). Each must work as written and give the output the text claims. The tracked examples have no concept with stages: check `requil-plan` on a temporary project with `switches.yaml`, a concept with `stages` and a `tree` view (the fixtures in `requil/tests/concepts/` show the files). Check that `name` equals the folder, that the frontmatter parses as YAML (a plain `description` must not contain ` #` or `: `; reword it or put it in quotes) and that the files contain no em dashes or en dashes.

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
- `install` copies the folders and writes the stamp `.requil-tool` (the absolute path of the tool that ran the install) into each copy, also into the ones it keeps, so running it again from a moved tool refreshes the stamps. `--link` creates a link instead (a junction on Windows), so the installed skill follows the repository and the launcher finds the tool next to it; no stamp is written. Names after the options limit the run to those skills.
- Each target folder keeps `.requil-skills.json` with the content hashes of the last install. `status` compares every file of a skill except the stamp and prints `up to date`, `behind` (an older install that was not edited since), `differs` (edited, or installed some other way) or `missing`.
- `install` creates missing skills, updates `behind` ones and keeps `up to date` ones. It refuses a skill that `differs`, writes nothing and exits with code 1; add `--force` to overwrite. `--dry-run` prints the plan and writes nothing.
- By hand: copy or link the skill folders into `~/.claude/skills/` (global) or into a project's `.claude/skills/`. A link works on Linux, macOS and Git Bash; on Windows without administrator rights use a junction: `mklink /J %USERPROFILE%\.claude\skills\requil-read <repo>\skills\requil-read`. A copy made by hand has no stamp: set `REQUIL_TOOL_DIR`. Any other agent reads `SKILL.md` directly.
- After installing on a new machine: `sh ~/.claude/skills/requil-read/scripts/requil.sh doctor <project dir>`.
