# Landscape: product maps, specs and code graphs for coding agents

Checked on 2026-12-03. Star counts and prices are as shown on the linked pages that day. "Unverified" marks a claim that could not be confirmed on a primary source.

## 1. Summary

Product Blueprint sits where three crowded categories meet and belongs fully to none of them:

- **Architecture maps** (Structurizr, LikeC4, IcePanel, groma.md) describe structure, not product scope.
- **Spec-driven development** (Spec Kit, OpenSpec, Kiro, BMAD) turns one change into requirements, a design and tasks. It has huge adoption but no persistent, visual model of the whole product, and its known weakness is spec drift.
- **Code knowledge graphs** (Graphify, Understand Anything, Serena, DeepWiki) show what exists, not what is planned or why.

The closest alternatives found:

1. **pdd-kit**: a git-tracked "product model" in Markdown with a visual report and map, ideate and verify skills.
2. **groma.md** (with Backlog.md): a C4 map as Markdown in git, a local web UI, deterministic code scanners and "drafts" for things not built yet.
3. **Ontology Atlas** and **MindPlan**: Markdown concept graphs in the repo with MCP servers; MindPlan adds lifecycle rules and a merge gate.
4. **OpenSpec**: the leading lightweight spec tool, now with a dashboard preview and cross-repo "stores".

Clearest differentiator: none of the tools found treats **scope as a switchable variable**. None lets a person toggle a feature and see what it adds or removes across tables, endpoints and screen flows, group features into concepts with a lifecycle and stages, and emit a deterministic brief for the selected scope. User-defined entity kinds with data-configured views and a token-cheap TSV index are secondary differentiators. The planned "built only with evidence in code" marking is partly matched by groma.md drafts and the pdd-kit verify step, so it is parity, not a moat.

## 2. Closest alternatives

| Tool | Data location | License | Agent support | Scope or feature modelling | Current state from code | Visual map |
| --- | --- | --- | --- | --- | --- | --- |
| Product Blueprint | Markdown and YAML in git | Planned open source | CLI, TSV index, skills, concept brief | Switches with dependencies, impact, cost; concepts and stages | Planned (agent skill after merges) | Boards, trees, lists, docs, local web UI |
| pdd-kit | Markdown beside the code | MIT | Skills (`/pdd-map`, `/pdd-ideate`, `/pdd-verify`) | Capabilities, journeys, business rules, "variations" | Yes ("map existing repo") | "Visual report" (depth unverified) |
| groma.md | `groma/` folder, Markdown (Open Knowledge Format) | MIT | CLI with agent instructions; no MCP mentioned | Drafts and flows only | Yes, deterministic scanners, 12 languages plus 13 experimental | C4 map on localhost, static export |
| Ontology Atlas | `atlas/` Markdown in repo | MIT | Built-in MCP server (read and write) | None | Declared `path` per concept, not derived | macOS app, several map layouts |
| MindPlan | `mindplan/` `.mdx` in git | MIT | MCP server, 43 tools; Claude Code plugin | Five fixed node types, lifecycle states, rules | Merge gate checks graph was updated | Generated Mermaid only |
| OpenSpec | `openspec/specs`, `openspec/changes` | MIT | Skills for 30+ assistants | Per change proposals, no product-wide switches | No | Dashboard (preview) |
| Spec Kit | `.specify/` in repo | MIT | Slash commands, many agents, extensions | Per feature specs | No | None |
| LikeC4 | `.c4` files in git | MIT | MCP server with graph queries | None (custom element kinds) | No | Generated diagrams, live preview |
| Understand Anything | `.ua/knowledge-graph.json` | MIT | Plugin for Claude Code and 17 other platforms | None | Yes, LLM pipeline incl. business domains and flows | Interactive dashboard |
| IcePanel | Cloud | Commercial, from $40 per editor per month | MCP server, read and write | Flows, tags, versions | Object links to resources, manual | Collaborative C4 editor |

## 3. Groups

Entries: what it is; data; license and price; agents; what it has that this product lacks (**+**); what this product has that it lacks (**-**).

### 3.1 Architecture and system mapping

- **Structurizr** ([docs](https://docs.structurizr.com/)): C4 "models as code" in a DSL. Files in git, local or self-hosted server; free and open source except the prebuilt `server` binaries, which need a license. Official MCP server for DSL validation, parsing and inspections ([AI page](https://docs.structurizr.com/ai)). The cloud service is end of life; the shutdown date of 2026-09-30 comes from a third-party source and is unverified. **+** mature notation, inspections. **-** product entities, scope, briefs.
- **LikeC4** ([GitHub](https://github.com/likec4/likec4), 6.3k stars, MIT): C4-inspired DSL with custom element kinds and any nesting depth. [MCP server](https://likec4.dev/tooling/mcp/) with about 20 tools including `find-relationship-paths`, `element-diff` and `removal-impact`. **+** rich graph queries over MCP. **-** non-architecture kinds, feature switching.
- **IcePanel** ([pricing](https://icepanel.io/pricing)): collaborative C4 modelling in the cloud. Free up to 100 objects, Growth $40 and Scale $80 per editor per month billed annually. MCP with read and write access; which plans include it is unverified. **+** real-time collaboration, flows. **-** files in git, local use, scope model.
- **Eraser** ([pricing](https://www.eraser.io/pricing)): AI diagrams and docs, diagram-as-code, "Eraserbot" codebase diagrams that update themselves. Cloud; Business $45 per member per month billed annually. Lists agent and MCP integrations. **+** generated diagrams from code. **-** typed entity model, local files.
- **Backstage** ([AI docs](https://backstage.io/docs/ai/)): service catalog from `catalog-info.yaml` files; an MCP Actions backend exposes Backstage functions as tools. Open source, heavy to run. **+** ownership and org-wide catalog. **-** product scope, lightweight setup.

### 3.2 Spec-driven and plan-driven development

- **GitHub Spec Kit** ([GitHub](https://github.com/github/spec-kit), 154k stars, MIT): CLI plus slash commands (`constitution`, `specify`, `plan`, `tasks`, `implement`, `converge`), with extensions, presets, workflows and bundles. **+** ecosystem and adoption. **-** persistent product model, UI.
- **OpenSpec** ([GitHub](https://github.com/Fission-AI/OpenSpec), 76.4k stars, MIT): propose, apply, archive; each change is a folder that is archived into living specs. Beta "stores" keep planning in a separate repo for cross-repo features. **+** change lifecycle with archive. **-** graph of entities, impact view.
- **Kiro** ([pricing](https://kiro.dev/pricing/)): AWS agent IDE, CLI and web with spec mode (`requirements.md`, `design.md`, `tasks.md`), hooks and steering. Free 50 credits, Pro $20 up to Power $200 per user per month. **+** execution built in, parallel task "waves". **-** tool-neutral files, product map.
- **BMAD Method** ([GitHub](https://github.com/bmad-code-org/BMAD-METHOD), 56.1k stars, MIT): role agents producing briefs, specs, architecture and a "ticket tree"; v7 current. **+** full process. **-** visual model, light weight.
- **Tessl** ([site](https://tessl.io)): now positioned as an "agent enablement platform" (skills registry, loops, context control plane); free tier with 1,000 credits. The status of its earlier spec-as-source framework is unverified.
- **Task Master** ([GitHub](https://github.com/eyaltoledano/claude-task-master), 28.6k stars, MIT with Commons Clause): parses a PRD into dependent tasks; MCP with 7 to 36 tools.
- **Backlog.md** ([GitHub](https://github.com/MrLesk/Backlog.md), 7.6k stars, MIT): tasks as Markdown files, CLI, MCP, local Kanban, milestones, decisions. **+** real task tracking. This product deliberately does not track tickets.
- **Planning layers**: Traycer (plans and verifies, does not write code), Augment Intent (macOS workspace around a living spec, beta), Zenflow (orchestrates agents that read specs first), BrainGrid (from $29 per seat). Prices from third-party pages, unverified.

### 3.3 Codebase maps and knowledge graphs

- **Graphify** ([GitHub](https://github.com/safishamsi/graphify), 157k stars): skill that turns a folder into `graph.json`, `graph.html` and `GRAPH_REPORT.md`; optional wiki; MCP; a hook nudges agents to query the graph before searching.
- **Understand Anything** ([GitHub](https://github.com/Egonex-AI/Understand-Anything), 95.3k stars, MIT): multi-agent pipeline to a knowledge graph with a dashboard, guided tours, a business domain and flow view and persona-adaptive detail.
- **Serena** ([GitHub](https://github.com/oraios/serena), 31.9k stars, GPL): symbol-level retrieval and editing over MCP via language servers.
- **Aider repo map** ([docs](https://aider.chat/docs/repomap.html)): graph-ranked signatures fitted to a token budget.
- **DeepWiki** ([MCP](https://cognition.ai/blog/deepwiki-mcp-server)): free wikis and MCP for public repos; private repos through a Devin account. **Google Code Wiki**: public preview launched November 2025; private repo support unverified.
- Also seen: Codebase-Memory ([paper](https://arxiv.org/abs/2603.27277)), Bitloops (Apache-2.0).

All of these are **+** automatic and current, and **-** silent on planned scope, cost, open questions and decisions.

### 3.4 Product scope and planning above trackers

- **Jira Product Discovery** ([pricing](https://www.atlassian.com/software/jira/product-discovery/pricing)): ideas, views and roadmaps; free for 3 creators, Standard $10.50 and Premium $26.25 per creator per month. Ideas link to Jira epics and show delivery progress.
- **Productboard** ([MCP](https://www.productboard.com/integrations/mcp-server/)): official MCP server on all plans; coding agents can read specs, ask questions and report progress back.
- **Miro** ([MCP article](https://miro.com/ai/mcp-for-product-managers/)): boards with PRDs and flows as context for Claude Code or Cursor; plan availability unverified.
- **StoriesOnBoard, Avion**: story maps with sync to Jira, Azure DevOps, Trello and GitHub Issues; prices only from aggregators, unverified.
- **Linear** ([coding sessions](https://linear.app/docs/coding-sessions)): delegating an issue to an agent returns a draft pull request.

**+** collaboration, customer input, two-way sync. **-** files in git, links from scope to tables, endpoints and screens, local use.

### 3.5 Local-first knowledge tools with graph views

- **Obsidian** ([skills](https://obsidian.md/help/skills)): Markdown vault, graph view, Bases and Canvas; official CLI (February 2026) and agent skills. An official MCP server is unverified. Free app, closed source. **+** editor and plugin ecosystem. **-** schema validation, typed references, switch engine.
- **Basic Memory** ([GitHub](https://github.com/basicmachines-co/basic-memory), AGPL): Markdown notes with typed relations, SQLite index, MCP, Obsidian compatible; optional paid cloud.
- **Markplane** (Apache-2.0): tasks, epics and plans in `.markplane/` with generated `.context/` summaries, MCP and a local web UI with a dependency graph.

### 3.6 Visual product map plus agent context (closest competition)

- **pdd-kit** ([site](https://pdd-kit.dev)): entities, interfaces, domains, capabilities, journeys, business rules and variations (flags, plan tiers, A/B tests); starts from an idea, a blueprint or an existing repo. The repository could not be opened, so storage layout and the viewer are unverified. **+** verify step against rules. **-** switch-driven impact, concepts, user-defined kinds.
- **groma.md** ([GitHub](https://github.com/MrLesk/groma.md), 534 stars, MIT): see table. Drafts show dashed until a scan matches code and a person accepts. Backlog.md tasks are pinned to components. A GitHub Action posts architecture diffs on pull requests. **-** non-C4 kinds, features, briefs.
- **Ontology Atlas** ([GitHub](https://github.com/wlsdks/ontology-atlas), 176 stars, MIT): macOS app (Windows beta) with MCP read and write tools; warns that a map line is "a declared relationship, not proof of runtime impact".
- **MindPlan** ([GitHub](https://github.com/nbiro/mindplan), 4 stars, MIT): rules reject illegal moves; a merge gate blocks pull requests whose code changed without a graph update.
- **Maproom** (local JSON mind map with MCP; license unverified) and **Productmap** ([GitHub](https://github.com/andrewchilds/Productmap), 4 stars, MIT; task cards on a canvas, each able to launch Claude Code).

Most of these are weeks or months old with small user bases. The idea is in the air, but nobody owns it.

## 4. What to borrow

1. **Dashed drafts accepted on evidence** (groma.md): show planned entities dashed until a scan finds code and a person confirms. This is the planned "built with evidence" rule with a ready interaction design.
2. **File to entity lookup** (groma.md `view <file>`): answer "which entity owns this file" for agents working in a tracked repo.
3. **Map diff on pull requests** (groma.md Action) and a **merge gate** (MindPlan): fail or comment when code changes without a map update.
4. **Removal impact as a dry run** and **relationship paths** (LikeC4 MCP): natural additions next to `impact` and `refs`.
5. **Change folders archived into the living model** (OpenSpec): a concept stage could close by archiving its delta, leaving history in git.
6. **Planning store in a separate repo** (OpenSpec stores): matches the plan to map frontend and backend repos separately.
7. **A verify skill against rules** (pdd-kit): check built code against the business rules of the selected scope.
8. **A hook that nudges agents to the index before grep** (Graphify) and a report with suggested questions.
9. **Guided tours and persona-adaptive detail** (Understand Anything) for onboarding people to a large map.
10. **Progress reported back by the agent** (Productboard MCP) and **idea to epic links** (Jira Product Discovery): keep the external issue id on the stage when exporting one way.
11. **Static read-only export** (Backlog.md, groma.md) for sharing a map without running the tool.

## 5. Risks and gaps

Where an incumbent could make this redundant:

- **Spec tools grow a model.** OpenSpec already previews a dashboard and cross-repo stores; Spec Kit has an extension catalog. A "product map" extension on top of 154k stars would reach users first.
- **Code graph tools add a planned layer.** Understand Anything already extracts business domains and flows; adding "planned versus built" is a small step for a project with 95k stars.
- **groma.md plus Backlog.md** share an author and already combine a map, drafts, tasks and code scanning. Adding custom kinds or feature grouping would close most of the gap.
- **Trackers absorb the brief.** Linear and Kiro take an issue or spec straight to a pull request; Productboard and Miro expose specs and boards over MCP. If teams keep scope there, a separate map must prove its value.
- **Own gaps.** No MCP server yet, single-user local use, and a hand-maintained map until code mapping ships.

Complaints this product could answer:

- **Spec drift and double review**: specs become "a second system of Markdown files", and reviewers check the spec, the code and the match ([O'Reilly](https://www.oreilly.com/radar/when-ai-writes-the-code-specifications-need-an-exit-strategy/), [DEV](https://dev.to/tmfrisinger/spec-driven-development-is-the-prose-spec-drift-trap-reborn-4p99)). A structured model with `check` and evidence marking is easier to keep honest than prose.
- **Documentation sprawl**: Thoughtworks flags agents generating volumes of conflicting Markdown ([Radar](https://www.thoughtworks.com/radar/techniques/ai-driven-documentation-sprawl)). One fact per entity and a generated index address this directly.
- **Stale diagrams read as truth by agents** ([ITNEXT](https://itnext.io/coding-agents-cant-see-your-architecture-diagrams-fix-that-e47ea2cfa763)): text files plus freshness checks help.
- **Cloud and per-seat pricing** (IcePanel, Eraser) and the Structurizr cloud shutdown push some teams toward local files.
- **Code graphs explain what, not why or what next.**

## 6. Positioning options

1. **For solo builders and small teams working with coding agents**: "The product map your agent reads before it codes: toggle the scope, see the impact, hand over the brief."
2. **For tech leads and architects who dislike spec sprawl**: "One structured model of the product in git instead of a pile of specs, with planned scope marked as built only when the code proves it."
3. **For product people working next to a tracker**: "Decide scope visually, then export stages to Jira or GitHub Projects; the map stays the source, the tracker stays the tracker."

## 7. "Senvo"

No developer tool, library or product management product named "Senvo" was found. Confidence that any candidate below is the intended one is low.

- **Exact spelling, wrong field**: [Senvo GmbH](https://www.senvo.ai/) is a Berlin company selling parcel audit software for logistics. "Senvo by Yulevo" on [AWS Marketplace](https://aws.amazon.com/marketplace/pp/prodview-ygpn4qxmcwkmk) is a security agent product. Neither relates to this product.
- **Phonetic candidates in the right field**:
  - **Thenvoi**, now doing business as [BAND](https://band.ai/): infrastructure for agents and humans to collaborate, with a desktop app for managing coding agents.
  - **Zenflow** by [Zencoder](https://zencoder.ai/zenflow): orchestration where agents read specs, PRDs or architecture docs before coding. A scope brief would be a natural input.
  - **Senso** ([senso.ai](https://www.senso.ai)): a "context layer for AI agents", aimed at brand and enterprise knowledge, not code.
  - **Synvo** (synvo.ai): multimodal memory for AI models.

Nothing here is confirmed. The owner should check the spelling or share a link.

## 8. Sources (all checked 2026-12-03)

- https://docs.structurizr.com/ and https://docs.structurizr.com/ai
- https://formulamonks.github.io/scaffoldizr/adrs/0003-unified-structurizr-docker (cloud shutdown date, third party)
- https://github.com/likec4/likec4 and https://likec4.dev/tooling/mcp/
- https://icepanel.io/pricing
- https://www.eraser.io/pricing
- https://backstage.io/docs/ai/
- https://github.com/github/spec-kit
- https://github.com/Fission-AI/OpenSpec
- https://kiro.dev/pricing/ and https://kiro.dev/docs/specs/
- https://github.com/bmad-code-org/BMAD-METHOD
- https://tessl.io
- https://github.com/eyaltoledano/claude-task-master
- https://github.com/MrLesk/Backlog.md
- https://www.augmentcode.com/tools/traycer-vs-intent and https://zencoder.ai/zenflow
- https://github.com/safishamsi/graphify
- https://github.com/Egonex-AI/Understand-Anything
- https://github.com/oraios/serena
- https://aider.chat/docs/repomap.html
- https://cognition.ai/blog/deepwiki-mcp-server
- https://developers.googleblog.com/introducing-code-wiki-accelerating-your-code-understanding/
- https://arxiv.org/abs/2603.27277
- https://cdn.jsdelivr.net/gh/bitloops/bitloops@main/README.md
- https://www.atlassian.com/software/jira/product-discovery/pricing
- https://www.productboard.com/integrations/mcp-server/ and https://support.productboard.com/hc/en-us/articles/52211546007443
- https://miro.com/ai/mcp-for-product-managers/
- https://www.capterra.com/p/138042/StoriesOnBoard/
- https://linear.app/docs/coding-sessions
- https://obsidian.md/help/skills and https://obsidian.md/changelog/2026-02-27-desktop-v1.12.4/
- https://github.com/basicmachines-co/basic-memory
- https://github.com/wighawag/markplane
- https://pdd-kit.dev
- https://github.com/MrLesk/groma.md
- https://github.com/wlsdks/ontology-atlas
- https://github.com/nbiro/mindplan
- https://mcpmarket.com/server/maproom
- https://github.com/andrewchilds/Productmap
- https://www.oreilly.com/radar/when-ai-writes-the-code-specifications-need-an-exit-strategy/
- https://dev.to/tmfrisinger/spec-driven-development-is-the-prose-spec-drift-trap-reborn-4p99
- https://www.thoughtworks.com/radar/techniques/ai-driven-documentation-sprawl
- https://itnext.io/coding-agents-cant-see-your-architecture-diagrams-fix-that-e47ea2cfa763
- https://www.senvo.ai/ and https://aws.amazon.com/marketplace/pp/prodview-ygpn4qxmcwkmk
- https://band.ai/ , https://www.senso.ai , https://synvo.ai
