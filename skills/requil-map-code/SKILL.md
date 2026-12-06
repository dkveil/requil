---
name: requil-map-code
description: Keeps a Requil project in step with the code of the application it maps. Covers tracked repositories (repos in project.yaml, repos.local.yaml), the sync after changes land on the main branch (map-brief, classify changes, state built only with evidence, promotion of planned elements with plannedBy, divergence from the plan, status roll-up, mapped commit, check), the requil-sync hook for application repositories, and first-time mapping of a codebase in batches. Use for "map the code", "sync the map", "update the map after the merge", "mark the scope as built", "what is built", "add the repository to the map", "generate the sync skill for the app repo", "move the database schema into the map".
---

# requil-map-code: the map follows the code

`requil` = `sh <skill>/scripts/requil.sh`, where `<skill>` is the folder of this `SKILL.md`: the launcher finds the tool and runs `node <tool>/bin/requil.mjs` with the same arguments. Exit code 3 means no tool was found: run `sh <skill>/scripts/requil.sh doctor <project>`, which also lists the tracked repositories and whether their checkouts are found on this machine. Editing entities: skill `requil-edit`; reading: `requil-read`. This skill says when and how the map changes because the code changed.

The map can describe an application whose parts live in several repositories (for example a frontend and a backend). Mapping is an action of the person steering an agent, by default right after a merge to the main branch. It does not run in CI: CI has no access to the map.

## Tracked repositories

`project.yaml` of the map project:

```yaml
repos:
  - { id: web, role: frontend, path: ../web-app, url: git@example.com:team/web.git, branch: main, mapped: 3f2c9e1d0a7b }
  - { id: api, role: backend, url: git@example.com:team/api.git }
```

| Key | Meaning |
| --- | --- |
| `id` | short name used in evidence (`repo: web`) and in the commands; unique (`repo-duplicate`) |
| `role` | free text, for example `frontend` |
| `path` | where the repository is checked out on this machine, relative to the project directory or absolute; optional |
| `url` | the remote |
| `branch` | the main branch, `main` by default |
| `mapped` | the commit up to which the map is current |

Machines differ, so `repos.local.yaml` next to `project.yaml` (`{ api: { path: ../../api } }`) overrides `path`. Keep it out of git: add `repos.local.yaml` to the `.gitignore` of the repository that holds the map.

Evidence names the repository: `{ repo: web, file: src/cart/pay-button.tsx }`. With one tracked repository `repo` may be omitted. `check` reports an undeclared `repo` (`evidence-repo-unknown`, error) and, for repositories with a local checkout, a `file` that does not exist there (`evidence-file-missing`, warning); repositories without a checkout are summarized in one line.

## Sync after changes land on the main branch

1. **Read what changed.** `requil map-brief <project> --repo <id>` prints the repositories, the commits and changed files from `mapped` to the tip of the main branch, the planned scope (concepts `accepted` or `in-progress`, their stages and what each feature brings, with marks for what is already built) and these rules. Pull the main branch first. Read the diffs you need with git yourself.
2. **Classify every change** that matters for the map:
   - a planned element that now exists (it is in the planned scope of the brief),
   - a new element nobody planned,
   - a changed element (a renamed field, a moved route, another table),
   - a removed element.
   Refactors, tests and styling with no visible effect need nothing.
3. **Update entities.** `state: built` only together with `evidence` (`repo`, `file`, and `endpoint` or `commit` where useful). Never claim built without a file, endpoint or commit you have seen. An unplanned new element is added as built with evidence. A removed element: delete the entity or item and fix what `check` reports (`ref-missing`); when you are not sure it is gone, list it for the person with the evidence instead.
4. **Promote** an element that exists only through a feature (an overlay of the switch, or an item with `when`/`unless`): it becomes a baseline entity or item, leaves the feature, and keeps `plannedBy: <concept>/<stage or feature>` as the link back. Exact steps per case: [reference/promotion.md](reference/promotion.md).
5. **Divergence.** The map follows the code. A small difference (a name, an extra column, a route path): fix the entity and add a short free note such as `Built differently than planned in checkout/payment: ...`. A large difference that changes what later stages must do (a feature split, dropped, merged, a different data model): stop marking, list the affected features and stages, propose concrete edits to `stages` of the concept, and apply them only after the person agrees. See [reference/promotion.md](reference/promotion.md#divergence).
6. **Roll up.** Built steps show as built on the paths of a `tree` view (a check, and a stage whose steps are all built reads as built in the legend), so mark `state: built` on the steps themselves, not only on the feature. A feature whose planned elements are all built can be reported as built. A stage or a concept is done only when all its features are. Set `status: done` on a concept only when the person confirms. Never infer done from a branch name or a commit message alone.
7. **Finish.** Set `mapped` of the repository in `project.yaml` to the tip commit the brief printed, run `requil check <project>` (0 errors required, no new `state-without-evidence` or `evidence-file-missing`), and report the map changes as a short list of addresses (`screen/cart`, `table/order#columns.paid_at`, `checkout/payment`).

**Design links.** When the project keeps design links in `url` fields (the brief lists them under "Design links"), connecting the Figma MCP server is the recommended setup:

1. Connect the Figma MCP server if it is not connected. With it you can open the linked frame and compare the mockup with the code you map.
2. When you map a screen or route that has a design frame, write the frame URL into its field: `requil entity set <project> <kind/id> --set <field>=<frame URL>`. Never invent a URL.
3. When the server is not available, carry on without it and say in your report that the designs were not checked.

`map-brief --since <rev>` maps from another commit (for example when `mapped` is missing); without `mapped` and `--since` the brief shows the last 20 commits. The brief changes nothing.

## Marking a stage as built after merge

The app copies a ready prompt for this: "Copy prompt: mark as built after merge" in the stage menu of the concepts panel or the stage row of a tree legend. It lists the planned areas of the stage with every step (built ones marked `[built]`), the switches and the temporary areas, and repeats the procedure above in short: `map-brief`, look for every step that is not built in the code, `requil entity set <project> <kind/id> --set state=built --set "evidence={ repo: <id>, file: <path> }"` only for what you found, leave the rest untouched and list it with what you looked for, promotion and divergence as above, `check`, and two lists of addresses in the report. When the person pastes it, follow it; when they only say "mark stage X as built", run `requil concept <project> <concept> --stage <stage>` to see the stage and work the same way.

## Every application repository gets the hook

So that every agent working in the application keeps the map current, generate the skill folder once per repository and commit it there:

```sh
requil hook <project> --repo web --out-dir <web-app>/.claude/skills/requil-sync
```

It writes `SKILL.md` and `scripts/requil-sync.sh`. The script finds the map and the tool on any machine (the variables `REQUIL_MAP_DIR` and `REQUIL_TOOL_DIR`, then the untracked, git-ignored `.requil.local` in the root of the repository that holds the script, then the paths known at generation; the map's `INDEX.md` is only a hint, never run), and the `SKILL.md` uses its subcommands: `doctor`, `init`, `brief [--since <rev>]`, `check`, `requil <command> .` (runs in the map). On a machine where the application repository is checked out, the person runs `sh .claude/skills/requil-sync/scripts/requil-sync.sh doctor` there and follows what it prints: usually `init` and the two paths in `.requil.local`, and a line `web: { path: <checkout> }` in the map's `repos.local.yaml`.

One text instead of the folder, with the paths of this machine spelled out (placeholders when the repository has no local path): `requil hook <project> --repo web` prints the `SKILL.md`, `--out <file>` writes it, `--format agents` gives a section for the repository's `AGENTS.md`. `--out` and `--out-dir` refuse to overwrite existing files without `--force`. Regenerate the folder when the procedure changes; a moved map or tool needs no regeneration, only `.requil.local` or the variables.

## Documents follow the code too

When the project has documents (decisions, milestones, notes; skill `requil-docs`), step 6 of the sync also covers them: `requil list . milestone --where status=active` and `requil refs . <feature address> --in --kind milestone` show which milestones deliver what you just marked built. Set a milestone to `done` only when every point of its Done when list holds and you have seen the evidence; close a decision as `decided` only on an outcome the person gave. `requil changes . --since <mapped commit>` lists the entities that changed since the last sync. Procedure: `requil-docs`.

## Limits

- No time tracking, no assignees, no ticket states: this is not a ticket tracker. Tickets can be created from stages elsewhere; reference their ids in a note.
- Importers exist only as an interface (skill `requil-plugin`); nothing runs them. Map by hand with this procedure.
- `plannedBy` is checked against the concepts of the same project. In a production map without concepts its value is not checked.

## First-time mapping of a codebase

Where to take facts from, how to write an entity, how to mark uncertainty, batches with `check` after each, and the layout with a separate production map: [reference/first-mapping.md](reference/first-mapping.md). After the first mapping add the repository to `repos` with `mapped` set to the commit you mapped, and generate the hook.
