# Requil project: agent instructions

This directory holds the data of a Requil project. The tool is the `requil` directory that contains `bin/requil.mjs`; in the default layout (a project in `projects/` or `examples/` of the Requil repository) it is at `../../requil`. If it is not there, ask the user for the path. `requil` = `node <tool>/bin/requil.mjs`, run from this directory with `.` as the project.

- This project was created from a template: adjust `project.yaml` (`id` equal to the directory name, `name`, `description`) and the kinds in `kinds/` to the product before you add entities (skill `requil-new-project`).
- You may extend this file with rules specific to this project (for example what not to change, who decides).

## Rules

- `INDEX.md` also gives the tool path (the `requil` shorthand) in its "Recipes" heading. The app for people: run `npm run dev` in the tool directory, then open `http://127.0.0.1:4310/?project=<id>` (the project must be in the registry); `INDEX.md` lists the views.
- Read `INDEX.md` first (project map and recipes), then run one `requil` command or one grep in `index/*.tsv`, and open the entity file last. Do not read TSV files whole.
- Edit only content: `entities/`, `kinds/`, `views/`, `project.yaml`, `switches.yaml`, `details.yaml`, `exports/`. Do not edit `INDEX.md`, `FORMAT.md`, `index/` (generated) or `ui/` (app state).
- Before your first edit, read `FORMAT.md` and `index/format/<kind>.md`. Change only what was asked.
- After every edit run `requil check .`: expect exit code 0, then read the warnings that concern your files. `check` refreshes the index (also after a change to this file).

## Documentation

Documents (decisions, milestones, notes) are entities of the kinds `decision`, `milestone` and `note`, in the tab group `Docs`, and link to features, concepts and stages. Questions about them: `requil list . decision --where status=open`, `requil refs . <address> --in --kind decision`, `requil changes .` (skill `requil-read`). A project without these kinds: `requil pack add . docs --samples` (a real map: without `--samples`). Writing them: skill `requil-docs`.

## Skills

`skills/requil-*/SKILL.md` in the Requil repository (`<tool>/../skills/`), or the copies the user installed in `.claude/skills/` or `.agents/skills/` (`requil skills install --project .`, see what is there with `requil skills list` and `requil skills status --project .`): `requil-read` (fast answers from the index), `requil-docs` (decisions, milestones, notes), `requil-edit` (changing entities), `requil-plan` (stages of a concept), `requil-new-project` (kinds), `requil-views` (views, details, switches), `requil-plugin`, `requil-map-code`. An agent without skill support reads `SKILL.md` directly.
