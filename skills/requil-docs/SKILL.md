---
name: requil-docs
description: Writes and maintains the documentation of an application in a Requil project, the documents that sit next to the product map (decisions, milestones, notes) and link to its features, concepts and stages. Covers when to record a decision, a milestone or a note, how to link (reference fields versus wikilinks, the @feature, @concept and @stage targets, supersedes), how to create and change documents through the CLI so files stay valid, how to keep documents in step with code changes, how to read the findings of check, and how to add the docs pack to a project that lacks it. Use for "document this", "record a decision", "log a decision", "add a milestone", "plan a stage of work", "write a note", "keep the docs up to date", "update the documentation after the change", "link this to the feature", "add the documentation folder to the project".
---

# requil-docs: documentation of an application

`requil` = `sh <skill>/scripts/requil.sh`, where `<skill>` is the folder of this `SKILL.md`: the launcher finds the tool and runs `node <tool>/bin/requil.mjs` with the same arguments. Run it from the project directory with `.`. Exit code 3 means no tool was found: run `sh <skill>/scripts/requil.sh doctor .` and follow what it prints. Reading and searching documents: skill `requil-read`. Changing any entity: skill `requil-edit`. Keeping the map in step with code: skill `requil-map-code`. Examples below run on `examples/demo` (a copy, when you write).

## Does the project have the documentation folder?

`INDEX.md` has a `## Documents` section and the views `Milestones board`, `Notes`, `Map of links` (tab group `Docs`) when it does. Otherwise add the pack once:

```
requil pack add . docs --dry-run
requil pack add . docs --samples
```

- Read the dry run first: it prints `includes:`, `adds:`, `tab groups:` and the files. `docs` includes `decision-log`; an include the project already records is left as it is.
- `--samples` adds two milestones, two notes and the three decisions of `decision-log`: right for a first look, wrong for a real map (omit it, or delete the samples with `requil entity rm . <kind/id>`).
- A refusal lists conflicts (the project already has a kind or view with the same id) or missing kinds. Do not rename the user's kinds; read `requil pack show docs` and write the missing parts by hand with the kinds of this project.
- The `product` and `product-model` templates already ship it; `empty` does not.
- Afterwards `requil check .` must report 0 errors.

## What goes where

| Record | When | Kind and key fields |
| --- | --- | --- |
| A decision | A choice was made or asked for that shapes the product or the code, and someone will later ask why | `decision`: `title`, `status` (`open`, `decided`, `dropped`), `date`, `owner`, sections Context, Options, Outcome |
| A milestone | A stage of work you plan or run: a goal and a checkable end | `milestone`: `title`, `status` (`planned`, `active`, `done`), `start`, `due`, sections Goal, Done when |
| A note | Anything else worth keeping: meeting notes, research, an explanation, a checklist | `note`: `title`, `tags`, the whole Markdown body |

- Open the decision when the question appears (`status: open`, Context and Options filled, no Outcome). Close it when there is an outcome: `status: decided`, `date`, the Outcome section. `dropped` when it no longer matters; say why in the Outcome.
- Never invent an outcome, an owner or a date. When the person has not decided, the decision stays `open`.
- A change of mind is a new decision with `supersedes: <old decision id>`; set the old one to `dropped` (or leave it `decided` when it was true for a while) and keep its text.
- One document per decision or milestone. Split a note that covers two topics.
- Do not copy product facts into documents (what a screen contains, a table's columns): link to the entity. Facts live in the entities; documents hold reasons, plans and context.

Fields of the three kinds and their detail layouts: `reference/docs-kinds.md`. The exact fields of this project: `index/format/<kind>.md`.

## Link documents to the product

Two mechanisms, both end up as edges in the index and in the Relations block of the entity page.

| Use | For | Example | Edge |
| --- | --- | --- | --- |
| A reference field | The structured facts you will filter on: what a document is about or depends on | `features: [sign-in]`, `concept: lending`, `stage: lending/first-loans`, `decisions: [remember-me]`, `supersedes: reset-by-sms` | `ref` |
| A wikilink in text | Any mention in Context, Options, Outcome, Goal, Done when or a note body | `[[screen/login]]`, `[[table/sessions]]`, `[[@feature/sign-in]]` | `link` |

- Reference field values are bare ids: a switch id for `features`, `<concept>/<stage>` for `stage`, a decision id for `decisions` and `supersedes`. `check` reports a missing target as `ref-missing`.
- Wikilink forms: `[[kind/id]]`, `[[kind/id#list.key]]`, `[[@feature/<id>]]`, `[[@concept/<id>]]`, `[[@stage/<concept>/<stage>]]`, each optionally with `|text`. A missing target is `link-missing`. Link every address a reader needs; leave plain prose as prose.
- The `@` targets mean features (switches), concepts and stages whatever the project calls its kinds. In a project whose features and stages are ordinary entity kinds (the demo has `feature` and `stage`) the `features` and `stage` fields of the docs kinds have no targets: link those entities with wikilinks (`[[feature/sign-in]]`, `[[stage/recovery-stage]]`), and use `decisions` for decisions. `INDEX.md` says which it is ("Link targets beside entities" appears only in projects with switches or concepts).
- `requil refs . <address> --in` after writing shows who points at what you linked, so you can confirm the link landed.

## Create and change documents with the CLI

```
requil entity new . decision --set title="Keep sessions for 30 days" --set status=open --set owner="Product team"
requil entity new . milestone --set title="Remember me release" --set status=planned --set due=2026-12-18 --set decisions=remember-me --set goal="Ship [[decision/remember-me]] on [[screen/login]]." --set done="The checkbox keeps the session for 30 days,Sign out ends every session"
requil entity new . note --set title="Release checklist" --set tags=release,checklist --set content="Steps for [[milestone/remember-me-release]]."
```

- `entity new` writes the file the way the tool writes it (key order, sections, body), appends the id to `_order.yaml`, validates enums and references and prints `Created <kind>/<id>`. An invalid value prints the findings, exits with 1 and writes nothing. Without `--id` the id is a slug of the title; an existing id is refused.
- `--set` takes a bare id or comma-separated ids for reference lists, comma-separated texts for list fields (`done`, `options`, `tags`), and the section texts (`goal`, `context`, `outcome`) or the note body (`content`) as plain text.
- `entity new` does not check wikilinks inside text: `requil check .` afterwards reports `link-missing`.
- Change fields of an existing document with `requil entity set . <kind/id> --set key=value [--unset key]`, for example `requil entity set . decision/remember-me --set status=decided --set date=2026-03-01 --set outcome="A checkbox keeps the session for 30 days."`. It changes only those keys and sections (comments, key order, other sections and the body stay), validates like `entity new` and writes nothing on an error (exit code 1). For longer prose, edit the file with Edit, touching only the keys and sections you mean. Keep the key order of the kind (`status`, then `date` and `owner`), keep `## Context`, `## Options`, `## Outcome` (decision) and `## Goal`, `## Done when` (milestone) as headings, and put a note's Markdown after the closing `---` with one empty line. Placeholder keys such as `context:` in the front matter stay as they are.
- A status change on a board does the same one-line edit: moving a card changes only `status`.
- Remove a document with `requil entity rm . <kind/id>`; it refuses while others point at it and lists them. Fix those links first, or add `--force` when the person accepts broken links.
- Never edit `INDEX.md`, `FORMAT.md`, `index/` (generated) or `ui/`.

After every batch:

```
requil check .
requil refs . <address> --in
```

## Keep documents in step with the code

After code changes land (with `requil-map-code` and its `map-brief`):

1. `requil changes . --since <mapped commit or date>` lists the entities that changed; `requil list . milestone --where status=active --fields due` lists the work in flight.
2. For each feature you marked built: `requil refs . <feature address> --in --kind milestone` finds the milestones that deliver it, `requil refs . <feature address> --in --kind decision` the decisions that touch it. Re-read their Done when and Outcome.
3. A milestone whose Done when points all hold becomes `status: done`; one that has started becomes `active`. Do not set `done` on a guess: every point needs something you have seen (evidence on the entities it names, or the person's word).
4. A decision the code contradicts: add a new decision with `supersedes`, or report it to the person. Never rewrite the old Outcome to match the code.
5. A stage or feature that was renamed or removed: `requil refs . <address> --in` before the change lists the documents whose links break; fix them in the same batch, then `requil check .`.
6. A finished piece of work leaves a trace in a note when it explains something the entities do not (a migration, a rollout, a measurement).

## Read the findings of `check`

`requil check .` prints `ERROR <file>: <path>: <message>. [code]` or `warning ... [code]` and ends with `Errors: N, warnings: M.`; `--json` gives them on one line. Codes that appear while writing documents:

| Code | Fix |
| --- | --- |
| `link-missing` | a wikilink points at nothing: fix the id, the kind or the `@` target, or create the entity |
| `ref-missing` | a reference field value matches no entity: a typo, the wrong kind, or an `@stage` that is not `<concept>/<stage>` |
| `enum-value` | use one of the values the message lists (`open`, `decided`, `dropped`; `planned`, `active`, `done`) |
| `required` | add the missing field (`title`, `status`) |
| `order-missing` | add the id to `entities/<kind>/_order.yaml` (`entity new` does it for you) |
| `summary-short` | the summary is shorter than 20 characters: a decision without an Outcome, or a note without a body, summarizes as its bare title. Fill the section, or use a more descriptive title |
| `id-mismatch` | the `id` field must equal the file name |

All codes: `../requil-edit/reference/check-codes.md`. Fix every error; leave warnings that existed before your change.

## Worked example (on a copy of `examples/demo`)

The login screen has an open question, and the person has decided: keep the session for 30 days.

```
requil list . decision --where status=open
requil refs . decision/remember-me --in
requil show . decision/remember-me --sections "Context,Options"
```

The first command prints `decision/remember-me`, the second shows that `milestone/sign-in-release` (field `decisions`) and `note/kickoff` (a link) point at it, the third shows the question and the two options. Close the decision with Edit in `entities/decision/remember-me.md`: change `status: open` to `status: decided`, add the line `date: 2026-12-04` below it, and append the section:

```markdown
## Outcome

A remember me checkbox on [[screen/login]] keeps the session for 30 days; [[table/sessions]] stores the expiry.
```

Then plan the work:

```
requil entity new . milestone --set title="Remember me release" --set status=planned --set due=2026-12-18 --set decisions=remember-me --set goal="Ship [[decision/remember-me]] on [[screen/login]]." --set done="The checkbox keeps the session for 30 days,Sign out ends every session"
requil check .
requil refs . decision/remember-me --in
```

`check` ends with `Errors: 0, warnings: 0.` and the last command now lists `milestone/sign-in-release` and `milestone/remember-me-release` (field `decisions`), `milestone/remember-me-release` (a link in `goal`) and `note/kickoff`. `requil list . decision --where status=decided` includes `decision/remember-me` and its summary shows the Outcome.

## Rules

- Change only what was asked; do not reformat other documents.
- One fact per place: a decision's reason lives in the decision, the plan in the milestone, product facts in entities.
- Write in the language of the existing documents.
- Write the owner and the dates only when you were given them.
