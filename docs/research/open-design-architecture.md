# open-design: repository architecture and what Requil can borrow

Studied: https://github.com/nexu-io/open-design, shallow clone of `main` at commit `de4359c6ee6b4f36f9585b7d6c146e26ccb7f2bf` (2026-12-03). Root `package.json` says version 0.27.4 while the top released entry in `CHANGELOG.md` is 0.9.0, so I could not verify how the two relate. I read manifests, READMEs, AGENTS.md files and a few templates; I did not read the daemon source, the CI workflows end to end or the web app. Links point at that commit.

## 1. What open-design looks like

Product: a local-first design workspace. A daemon spawns the user's code-agent CLI, skills and design systems are plain folders, results stream into a sandboxed preview. Most of the repository is content, not framework code (`CONTRIBUTING.md`: "most of the value lives in files").

```
open-design/
  AGENTS.md, CLAUDE.md            root guide; CLAUDE.md is the single line "@AGENTS.md"
  CONTEXT.md                      domain glossary ("Avoid:" synonyms per term)
  CONTRIBUTING.md, QUICKSTART.md, CHANGELOG.md, MAINTAINERS.md
  pnpm-workspace.yaml             packages/*, apps/*, tools/*, shells/*, e2e
  apps/{daemon,web,desktop,packaged,closure}   each with src/ and tests/ siblings
  packages/                       18 pure libraries (contracts, plugin-runtime, ...)
  tools/{dev,pack,release,serve}  dev and release control planes, one AGENTS.md each
  e2e/                            Playwright and cross-app tests, own AGENTS.md
  skills/<id>/SKILL.md            functional skills (171 folders)
  design-templates/<id>/          SKILL.md + example.html (116 folders)
  design-systems/<id>/            manifest.json, DESIGN.md, tokens.css (+ _schema/)
  craft/*.md                      brand-agnostic rule documents skills opt into
  plugins/{spec,_official,community,registry}
  docs/ specs/ scripts/ .github/ .claude/
```

**Per-layer agent instructions.** Root [`AGENTS.md`](https://github.com/nexu-io/open-design/blob/de4359c/AGENTS.md) is "the single source of truth", says "do not copy module details back into the root file" and defers to [`apps/AGENTS.md`](https://github.com/nexu-io/open-design/blob/de4359c/apps/AGENTS.md), `packages/`, `tools/`, `e2e/`, `.github/`, and also `skills/`, `design-templates/`, `plugins/`, `design-systems/_schema/`. Each folder explains its own contract and how to add an entry.

**Templates.** [`design-templates/AGENTS.md`](https://github.com/nexu-io/open-design/blob/de4359c/design-templates/AGENTS.md): a template is a folder with `SKILL.md` (frontmatter `name`, `description`, `triggers`, `od.mode`, `od.preview`, `od.design_system`, `od.craft.requires`, see [`dashboard/SKILL.md`](https://github.com/nexu-io/open-design/blob/de4359c/design-templates/dashboard/SKILL.md)) plus a baked `example.html` used as the preview. Extra samples go in `examples/<key>.html`. The daemon scans the folder lazily on each request, so adding a folder needs no rebuild. Skills versus templates were split on purpose ([`specs/current/skills-and-design-templates.md`](https://github.com/nexu-io/open-design/blob/de4359c/specs/current/skills-and-design-templates.md)): things that do work versus things that render a shape.

**Plugins.** [`plugins/spec/SPEC.md`](https://github.com/nexu-io/open-design/blob/de4359c/plugins/spec/SPEC.md): the minimum plugin is a folder with `SKILL.md`; an optional sidecar `open-design.json` adds marketplace data ([template](https://github.com/nexu-io/open-design/blob/de4359c/plugins/spec/templates/open-design.template.json): `specVersion`, `name`, `title`, `version`, `description`, `license`, `tags`, `compat.agentSkills`, `od.{kind,mode,scenario,preview,useCase,context,pipeline,inputs,capabilities}`). Optional folders: `README.md`, `preview/`, `examples/`, `assets/`, `references/`, `evals/evals.json`. Rule from [`plugins/AGENTS.md`](https://github.com/nexu-io/open-design/blob/de4359c/plugins/AGENTS.md): keep `SKILL.md` portable and put product metadata only in the sidecar. JSON Schemas live in `docs/schemas/`. A `plugins/registry/*/open-design-marketplace.json` lists plugins with `source: "github:org/repo@main/path"`; `plugins/_official` is the only subtree auto-registered.

**Design systems** are packages: [`manifest.json`](https://github.com/nexu-io/open-design/blob/de4359c/design-systems/apple/manifest.json) (`schemaVersion`, `id`, `name`, `category`, `description`, `source`, `files`, optional `preview`, `craft`), `DESIGN.md`, `tokens.css`. Derived files (`design-tokens.json`, `tailwind-v4.css`) are documented as caches, not sources of truth. [`design-systems/README.md`](https://github.com/nexu-io/open-design/blob/de4359c/design-systems/README.md) states the folder slug must equal `manifest.id`.

**Server and UI split.** `apps/daemon` (Express, SQLite, REST/SSE, `od` bin) versus `apps/web` (Next.js); the web app must not import daemon source; shared DTOs live in `packages/contracts`, which must stay pure TypeScript. Electron shells wrap both through a sidecar protocol.

**Entry points.** `od` CLI ([`apps/daemon/bin/od.mjs`](https://github.com/nexu-io/open-design/blob/de4359c/apps/daemon/bin/od.mjs)); `od mcp install <agent>` registers an MCP server; a Claude marketplace file `.claude-plugin/marketplace.json` exposes it as a plugin. I saw only `.mcp.json` under `plugins/open-design/`, so I could not verify the server code.

**Tooling and tests.** One lifecycle entry (`pnpm tools-dev`), no root `build` or `test` aliases, `pnpm guard` ([`scripts/guard.ts`](https://github.com/nexu-io/open-design/blob/de4359c/scripts/guard.ts)) as a repository linter that imports about 15 `scripts/check-*.ts` content validators (design-system manifests, preview contracts, craft references). Tests sit in `tests/` beside `src/`, never inside it. CI is a large two-layer GitHub Actions setup with scope detection (`.github/config/scopes.json`). Release: channels beta, prerelease, preview, stable, Keep a Changelog, workflows `cut-release.yml` and `cut-patch-release.yml`.

**Contribution.** A table in `CONTRIBUTING.md` maps "what you want to add" to "which folder" and "ship size" (one folder, one file). An in-repo skill [`.claude/skills/od-contribute`](https://github.com/nexu-io/open-design/blob/de4359c/.claude/skills/od-contribute/SKILL.md) walks non-coders through a PR. `.claude/` holds only contributor skills; product skills live in `skills/`.

## 2. Worth borrowing

1. **Self-describing asset folders with a manifest and a contract per folder** (`design-systems/*/manifest.json`, `plugins/spec/templates/open-design.template.json`). Today a Requil template is identified only by `project.yaml` read in `src/server/registry/list-templates.ts`. A `template.yaml` adds version, tags, declared contents and compatibility without touching project data.
2. **A validator that checks every asset against its manifest** (`scripts/check-design-system-manifests.ts`, called from `guard.ts`). It makes a public template folder safe to accept from outside: declared files exist, id equals folder name, `check` passes.
3. **Folder-level `AGENTS.md` that says how to add one entry** (`design-templates/AGENTS.md`, `skills/AGENTS.md`). Requil's single `requil/AGENTS.md` covers tool code only; templates, skills and examples have no "how to add" page.
4. **Separate user-facing skills from contributor skills** (`skills/` versus `.claude/skills/od-contribute`). Requil's `requil-read`, `requil-edit` and others are product features for users of the tool, but live inside the tool's dev folder, which forces the install-by-copy story in `docs/agents/README.md`.
5. **Baked preview per template** (`example.html`, `od.preview`). Requil templates have no preview; a `preview.png` (or a rendered INDEX excerpt) lets the new-project dialog and a README gallery show what a template contains.
6. **`CLAUDE.md` is one line `@AGENTS.md`**: Requil already does this; keep it.
7. **Domain glossary `CONTEXT.md` with "Avoid:" synonyms.** Requil's vocabulary (project, kind, entity, card, view, switch, concept, template) is easy to blur; a short glossary helps contributors and agents.
8. **Table "I want to add X, so I touch folder Y"** in `CONTRIBUTING.md`, and `.github/pull_request_template.md` plus issue templates.
9. **Examples with evals** (`plugins/spec/examples/*/evals/evals.json`, [template](https://github.com/nexu-io/open-design/blob/de4359c/plugins/spec/templates/evals.template.json): prompt, expected output, assertions). Fits Requil skills: a prompt plus expected `check` result against `examples/demo`.
10. **Tests beside `src`, one lifecycle entry, no root aggregate scripts.** Requil already keeps `tests/` outside `src/`; the rule is worth writing down.

## 3. Not worth copying

- Monorepo tooling (pnpm workspaces, 18 packages, `tools/*` control planes, sidecar protocol): Requil is one package; npm in `requil/` is enough.
- A plugin marketplace, registry JSON, `capabilities`, `pipeline.stages`, `atoms`: they serve an agent-orchestrating product. Requil needs a catalog list at most, and only after publication.
- 150 design systems and 171 skills in the main repository: scale Requil does not have. Keep a small curated set.
- Bilingual mirrors (`*.zh-CN.md`) and the `docs/i18n` tree: Requil is English only.
- The CI scope planner, convergence workflows, release channels, Docker and packaged desktop builds: far beyond one local tool.
- A runtime scanner that picks up folders lazily from the daemon: Requil already lists templates at request time; no need for more.
- Stub skills pointing upstream and the `od.*` frontmatter extensions on `SKILL.md`: keep Requil skills plain Agent Skills format.

## 4. Proposed Requil layout

Assumption: "card templates" means reusable entity-kind packs (a `kinds/<kind>.yaml`, a summary template, optionally a view snippet and sample entities) that can be added to an existing project. Please confirm (question 2).

```
requil/                          repository root
  README.md  AGENTS.md  CLAUDE.md  CONTEXT.md  CONTRIBUTING.md  CHANGELOG.md  LICENSE
  app/                           the tool (today requil/): src/, bin/, tests/, package.json, vite config
    AGENTS.md                    tool code rules (today requil/AGENTS.md)
  templates/
    AGENTS.md                    how to add a template, validator command
    projects/<id>/               whole-project starters (today requil/templates/*)
      template.yaml  README.md  preview.png
      project.yaml  kinds/  views/  switches.yaml?  AGENTS.md  CLAUDE.md
    cards/<id>/                  kind packs
      template.yaml  README.md
      kinds/<kind>.yaml  views/<id>.yaml?  samples/<kind>/<id>.md?
  skills/                        user-facing agent skills (today requil/.claude/skills/requil-*, minus dev)
    AGENTS.md  requil-read/  requil-edit/  requil-new-project/  requil-views/  requil-plugin/  requil-map-code/
  .claude/skills/requil-dev/     contributor skill stays here
  examples/                      tracked example projects, each passes `check`
    registry.yaml  demo/  starter/
  projects/                      git-ignored local workspace: registry.local.yaml and private data
  docs/
    specs/  research/  agents/   as today
    schemas/                     JSON Schemas: template.v1.json (and project, kind)
  scripts/                       repo guard: validate-templates, validate-skills, validate-examples
  .github/                       pull_request_template.md, ISSUE_TEMPLATE/, one CI workflow
```

`template.yaml` proposed fields:

```yaml
schema: 1                    # manifest version, integer
id: product                  # must equal the folder name
type: project                # project | card
name: Product map
description: One sentence, 40 to 160 characters.
version: 0.1.0               # semver of the template itself
requil: ">=0.1.0"            # tool versions it works with
tags: [product, screens, plan]
license: MIT
contents:                    # verified by the validator against the real files
  kinds: [screen, endpoint, table, feature, stage]
  views: [board, plan, catalog]
  switches: false
  details: false
  plugins: []
  sample_entities: 0
preview: preview.png         # optional
uses: []                     # cards only: kinds it expects to exist (for example [area])
```

Name and description would move out of `project.yaml` for templates only; the validator checks that `contents` matches the folder.

## 5. Migration plan

Each step ships alone. Order by value and risk.

1. **Docs only, no moves.** Add `CONTEXT.md`, `CONTRIBUTING.md` (with the "what to add, where" table), `.github/` templates, `LICENSE`. Risk: none.
2. **Add `template.yaml` to the three existing templates** in `requil/templates/*` and extend `list-templates.ts` and `scaffold-project.ts` to read it (fall back to `project.yaml`). Add a validator script and a `test:templates` line to `package.json`. Breaks nothing; `index.ts` of `src/server/registry` is a shared file, so coordinate.
3. **Split `templates/` into `projects/` and `cards/`.** Change `resolveTemplatesRoot` in `src/server/registry/registry-location.ts` and `tests` that name template ids; update `requil-new-project/SKILL.md`, `requil/README.md`, `docs/agents/README.md` ("`templates/<id>/`" mentions). Card templates need a new "add kinds from a card" action: separate feature, do last.
4. **Promote tracked samples to `examples/`.** `projects/demo` and `projects/sandbox` are tracked; `projects/` also holds git-ignored private data. Move tracked ones to `examples/`, keep `projects/` ignored. Breaks: the default registry path `../projects/registry.yaml` (`DEFAULT_REGISTRY_RELATIVE_PATH`), `tests/index/index-test.ts` (`PROJECTS_ROOT`), `tests/parity/paths.mjs`, `.gitignore` entries, `projects/registry.yaml` itself. Fix with a registry lookup order: `REQUIL_REGISTRY`, then `projects/registry.local.yaml`, then `examples/registry.yaml`.
5. **Move user-facing skills to root `skills/`.** Breaks: skills say "tool is three levels above this skill" (`requil-new-project/SKILL.md`, `docs/agents/README.md`), `requil/AGENTS.md` skill list, `.claude/skills` discovery for agents working in `requil/` (needs a link or a documented install; Windows symlinks need rights). Update the "tool path" rule to read it from the project `AGENTS.md`.
6. **Rename `requil/` to `app/` and move `AGENTS.md`.** Highest risk: every `../docs/...` and `../projects/...` string in `requil/README.md`, `requil/AGENTS.md`, skills and project `AGENTS.md`; `resolveToolRoot` (`../../../`); tests using `import.meta.dirname` plus `../../../projects`; `INDEX.md` generated text containing the tool path (regenerate with `check`). Consider skipping this step: the name `requil/` inside the repo `requil/` is awkward but harmless.
7. **Add CI** (`npm ci`, `typecheck`, `build`, `test` minus parity, which needs private data) once the repository is public.

## 6. Open questions

1. Publish as one repository or split the tool from content (templates, skills)? Recommend one repository now; split only if external template contributions outgrow it.
2. What exactly is a "card template"? Recommend a kind pack (kind file plus optional view and samples) added to an existing project, as assumed above.
3. Keep the private-data tests (`test:roundtrip`, `test:parity`) in the public repository? Recommend moving them behind a documented local-only switch and giving the public tests `examples/demo` as the fixture.
4. Rename `requil/` to `app/` (step 6)? Recommend no for now; do steps 1 to 5 first and decide when the public README is written.
5. Should skills be installable as a package (for example `npx requil skills install`)? Recommend yes later, after step 5, as a CLI command copying `skills/*` to `~/.claude/skills`; no marketplace.
