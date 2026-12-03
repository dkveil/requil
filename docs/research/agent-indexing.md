# Index for agents: research and recommendations

Status: research, 2026-12-02. Applies to the agent layer from section 9 of the spec (`docs/specs/requil-spec.md`) and to the future MCP server on top of the same core. This document does not change any code. The measurements cover the project `projects/reference-project/` as of 2026-12-02.

Labels: **[source]** is a fact from the given source, **[measurement]** is a number computed on our files, **[conclusion]** is my interpretation. I count tokens as characters / 3.5 (an approximation for Polish text with YAML; a real tokenizer will give different numbers, and Polish diacritics usually raise the cost, so the numbers are more of a lower bound).

## 1. Summary

1. **Orientation today costs 1/3 of the whole corpus.** [measurement] `INDEX.md` (8.3k tokens) + `FORMAT.md` (9.5k) is 17.8k tokens, and all 234 entity files are 51.7k. Consequence: the entry file must be a map of about 1k tokens, and the details (entity listing, kind format) should be read selectively.
2. **Questions about relations are expensive or unreliable today.** [measurement] "Who points to `account`" is 95 grep lines (3.0k tokens) mixed with prose, or 46 files (20.8k). Consequence: a generated edge list `index/edges.tsv`, in which one grep gives 41 relevant lines (about 640 tokens).
3. **The impact of a switch is practically unavailable to an agent today.** [measurement] The core computes it in `switchImpact` (169 tokens for `self-signup`), but an agent without the UI has to assemble it on its own from about 18 files and `switches.yaml` (about 4.9k tokens) and will not reproduce how a condition is inherited by a subtree. Consequence: the `requil impact` command and a generated `index/impact.tsv`.
4. **Hierarchy requires walking file by file today.** [measurement] The branch to `bulk-summary` has 7 levels: 6 consecutive greps or 13.7k tokens of all steps. Consequence: `index/tree.tsv` with an ancestors column (1 grep, 28 tokens).
5. **A Markdown table in the listing wastes tokens.** [measurement] The links `[id](entities/...)` are 31% of `INDEX.md`, the `state` column is empty in 234 of 234 rows. TSV with the same content has 5.3k tokens instead of 8.0k. Consequence: machine listings as TSV, Markdown only for the map that is read whole.
6. **Format measurements do not give a single winner.** [source] In tests of looking up a field in a long table, CSV and a Markdown table lose to "key: value" formats, and for nested data YAML beats JSON and XML; the differences depend on the model. Consequence: TSV where the agent searches with grep for a fixed identifier (the row is self-describing), YAML or "key: value" where the agent reads a record (entity card).
7. **The industry pattern is a small map + search on demand, not vector RAG.** [source] Anthropic describes "just-in-time" with lightweight identifiers and the Claude Code hybrid (CLAUDE.md up front, glob/grep along the way); Agent Skills load metadata, then content, then additional files. Consequence: three levels: `INDEX.md` -> `index/*.tsv` and grep -> the entity file or a card from the CLI.
8. **Relations are computed, not written by hand.** [source] Backstage keeps relations as a read-only field that source files should not contain. Consequence: we compute back references into `index/` and never append them to entity files (the spec separates content from generated files).
9. **The address must include the kind.** [measurement] 10 ids repeat across kinds (`auth` is a choice, a lane and a system). Consequence: the only address in the index and in commands is `kind/id`, optionally `#path`, and across projects `alias:kind/id`.
10. **Some references are not typed today.** [measurement] 20 transitions in the step tree point to an anchor with a plain string (`ref: landing`), 95 migration entries point to `table.column` with a string. Consequence: these references will be missing from the graph until the kind declares them as references (I propose the `ref` type with an anchor and `item`).
11. **Unlinked mentions are noisy.** [measurement] The prose has 272 mentions of other entities' ids in 81 entities, but 69% are ids that are ordinary words (`panel` 52 times, `plan` 13, `legacy` 12). Consequence: mentions only for compound ids (with `-`, `_`, `.`) or aliases, as a separate, marked relation `mention`; wikilinks `[[kind/id]]` as an option, not a migration.
12. **Summaries are ambiguous or empty.** [measurement] 20 entities have an empty summary (the `ref-*` transitions), and the summary of a step is the bare title without the lane and the node kind. Consequence: summary rules and a summary lint, templates with variants (templates already support this).
13. **Freshness has to be checked by machine.** [conclusion] Index files duplicate data, so they must carry a hash of the sources and a gate in `check`. Consequence: a line `source: sha256:...` in `INDEX.md`, `requil index --verify` with exit code 1, run in CI and by the server after a write.
14. **Command output must have limits from day one.** [source] Claude Code warns at an MCP result above 10k tokens and truncates at 25k by default; Anthropic recommends a concise and a detailed mode, pagination and sensible default limits. Consequence: `--limit` (default 30), `--budget` in characters, a footer "shown N of M", a `--brief` mode.
15. **A small corpus changes the priorities.** [source + measurement] Anthropic writes that a knowledge base below 200k tokens can simply be put into the prompt; our project has 52k. Consequence: the index is meant to lower the cost of recurring questions and to prepare for scale, not to replace reading files; the path "read the entity file" must always exist.

## 2. Measurements of the current state (`reference-project`)

The measurement scripts ran on a copy of the files and changed nothing in the project. Bytes are the file size on disk, tokens are characters / 3.5.

### 2.1 Files for agents and the entity total

| File | Bytes | Tokens | Notes |
| --- | --- | --- | --- |
| `INDEX.md` | 29 507 | 8 292 | 304 lines, 234 table rows; links 2.6k tokens (31%); `state` column empty everywhere; 20 empty descriptions |
| `FORMAT.md` | 33 813 | 9 505 | the `migration` section is 14.6k characters (44%), mostly the example |
| `switches.yaml` | 3 105 | 872 | needed to understand the overlays |
| 234 entity files | 184 912 | 51 726 | 181 040 characters |
| orientation today (`INDEX.md` + `FORMAT.md`) | 63 320 | 17 797 | 34% of the whole entity corpus |

The second project, `product-model`: 36 entities, 8 264 bytes; `INDEX.md` 1.4k tokens, `FORMAT.md` 2.5k.

### 2.2 Entity files per kind

| Kind | Count | Total bytes | Median tokens | Maximum tokens (file) |
| --- | --- | --- | --- | --- |
| choice | 4 | 143 | 10 | 12 (`office-access`) |
| contract | 25 | 7 120 | 80 | 103 (`post-users-send-emails-users-refresh-cache`) |
| decision | 16 | 12 646 | 207 | 273 (`transition-source`) |
| default-change | 2 | 189 | 27 | 39 (`rev-3`) |
| external | 1 | 354 | 100 | 100 (`backoffice-app-js`) |
| feature | 39 | 49 870 | 298 | 1 155 (`self-signup`) |
| lane | 10 | 710 | 20 | 23 (`legacy`) |
| migration | 1 | 13 316 | 3 748 | 3 748 (`plan`) |
| migration-table | 24 | 41 322 | 287 | 3 047 (`legacy-accountants`) |
| note | 1 | 1 300 | 359 | 359 (`rules`) |
| step | 90 | 48 898 | 139 | 627 (`start`) |
| system | 11 | 612 | 12 | 24 (`ar`) |
| table | 10 | 8 432 | 218 | 436 (`workspace_client`) |

### 2.3 Graph and prose

| Measure | Value |
| --- | --- |
| edges from typed fields (ref, children, map keys, embed, item, conditions) | 783 (ref 475, child 134, when 102, unless 15, key 28, embed 15, item 14) |
| ids repeated in several kinds | 10 (among them `auth`, `materials`, `start-screen`, `legacy`, `mail`, `pay`) |
| untyped references | 20 transitions `ref: <anchor>`, 95 `table.column` targets in the migration |
| id mentions in prose | 272 in 81 entities; 189 (69%) are word ids, 83 are compound ids |

### 2.4 Cost of three questions with today's method

| Question | Cheapest path today | Reliable path today | Problem |
| --- | --- | --- | --- |
| (a) which entities reference the `account` table | `grep -w account` in `entities/`: 95 lines, 3.0k tokens, 1 call | 46 files, 20.8k tokens, plus `FORMAT.md` (9.5k) to know which fields are references | of the 95 lines 41 are typed references; the rest is prose and strings; map keys (`  account:`) have no context in the line |
| (b) what the `self-signup` feature changes | `grep self-signup`: 7 files, 2.5k tokens | about 18 files and 4.9k tokens: the feature file 1 155, `switches.yaml` 872, the `signup-form` subtree (9 steps) 993, the tables `account`, `workspace`, `account_consent` 693, 4 decisions 947, `listing-after-verification` 204 | grep will not find the 8 steps that inherit the condition from their parent; the overlay rules have to be reconstructed from `switches.yaml`; the engine result (169 tokens) is available only in the UI |
| (c) the branch from the root to `bulk-summary` | 6 consecutive greps for `- <id>` + 7 files, 1.3k tokens, 13 calls | all 90 steps, 13.7k tokens | `INDEX.md` does not show the hierarchy; the parent is recorded only on the parent (`kids`) |

The path: `login-form > login-verify > login-2fa > login-gate > panel-shell > clients-list > bulk-summary`.

## 3. Review of patterns

### 3.1 Maps for agents: llms.txt, AGENTS.md, CLAUDE.md

- **What it is.** [source] `llms.txt` (Jeremy Howard, 3 September 2024) is a Markdown file with a required H1, an optional summary in a blockquote and H2 sections with lists of links with a short description; it can live at any path and covers the pages under it ([llmstxt.org](https://llmstxt.org/)). The specification itself does not define `llms-full.txt`; Mintlify claims this variant (the whole documentation in one file) as its own, in cooperation with Anthropic ([Mintlify](https://www.mintlify.com/blog/the-value-of-llms-txt-hype-or-real)). I did not confirm that `llms-full.txt` entered the official proposal.
- [source] `AGENTS.md` is a "README for agents", plain Markdown with no required fields; the nearest file in the directory tree wins; the site reports more than 60k projects and stewardship by the Agentic AI Foundation under the Linux Foundation ([agents.md](https://agents.md/)).
- [source] Claude Code loads `CLAUDE.md` from parent directories at startup and from subdirectories on demand; it recommends under 200 lines per file, because longer files "consume more context and reduce adherence"; `@path` imports do not lower the cost, because they load together with the file ([Claude Code memory](https://code.claude.com/docs/en/memory)).
- **We take.** [conclusion] `INDEX.md` as a map in the style of `llms.txt`: a title, one sentence about the project, a list of kinds with the count and a link to the listing section, recipes for typical questions. Target: under 200 lines and about 1k tokens. Links only at the kind level, not the entity level.
- **We do not take.** An equivalent of `llms-full.txt` (everything in one file): we have `export`, and a full dump is 52k tokens, which is exactly what the index is meant to avoid. We also do not generate an `AGENTS.md` per kind directory: kinds are described by `FORMAT.md`, and scattered instruction files are hard to keep consistent.

### 3.2 Progressive disclosure and context engineering (Anthropic)

- [source] Agent Skills: at startup the agent knows only the `name` and `description` of each skill, it reads `SKILL.md` when the skill seems needed, and the additional files only when they are needed; scripts can run without being loaded into the context; a `SKILL.md` that is too large should be split into files ([Anthropic, 2025-10-16](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills)).
- [source] Context engineering: "context rot" and the "attention budget"; the agent keeps lightweight identifiers (file paths, saved queries, links) and fetches data along the way; Claude Code combines `CLAUDE.md` loaded up front with glob/grep on demand; the folder hierarchy and naming conventions are a signal; subagents return a digest of about 1-2k tokens; tools should return token-efficient information ([Anthropic, 2025-09-29](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)).
- [source] Chroma (18 models): performance drops as the input grows, even on simple tasks, a single distractor already hurts, and in LongMemEval a focused input (about 300 tokens) gave significantly better results than the full one (about 113k) ([Chroma, 2025-07-14](https://www.trychroma.com/research/context-rot)). Earlier, "Lost in the Middle" showed that information in the middle of a long context is used worse than at the beginning and at the end ([Liu et al., TACL 2023](https://arxiv.org/abs/2307.03172)).
- **We take.** [conclusion] Three levels: (1) `INDEX.md`, always read, (2) `index/*.tsv` searched with grep and `format/<kind>.md` read when editing that kind, (3) the entity file or a card from the CLI. The names of files and columns say on their own what they contain. Distractors are a real cost, so grep over prose (today's method) costs not only tokens but also carries the risk of a wrong answer.
- **We do not take.** Compaction and agent notes: that is a matter for the harness, not for the tool.

### 3.3 Code maps: Aider, ctags, LSIF/SCIP

- [source] Aider sends a "repository map" with every request: a list of files with their key symbols and signatures, selected by a graph ranking algorithm (files are nodes, dependencies are edges) so that it fits in the `--map-tokens` budget (1k tokens by default), expanded when there are no files in the conversation ([Aider repo map](https://aider.chat/docs/repomap.html)); the symbols are extracted by tree-sitter, earlier by ctags ([Aider, 2023-10-22](https://aider.chat/2023/10/22/repomap.html)).
- [source] The ctags `tags` file: one line per symbol, fields separated by exactly one tab (name, file, address, extension fields `key:value`), the file sorted by name so that binary search works ([tags(5)](https://docs.ctags.io/en/latest/man/tags.5.html)).
- [source] SCIP replaced LSIF, among other reasons, because it uses readable symbol identifiers instead of opaque numbers, has a Protobuf schema and is smaller (LSIF is on average 4x larger after gzip compression); the global LSIF numbers made incremental indexing harder ([Sourcegraph, 2022-06-08](https://sourcegraph.com/blog/announcing-scip)).
- **We take.** [conclusion] The format "one line, tabs, sorted, stable identifier first" (ctags) for `index/*.tsv`. Readable addresses `kind/id` instead of numbers (the SCIP lesson; Anthropic recommends the same: return meaningful identifiers instead of UUIDs, [Anthropic, 2025-09-11](https://www.anthropic.com/engineering/writing-tools-for-agents)). A token budget as a command parameter (Aider).
- **We do not take.** PageRank ranking in the starting map: with 234 entities and 13 kinds the map of kinds fits in the budget without ranking. Ranking (for example the number of incoming references) can serve to sort `find` results once projects grow.

### 3.4 Grep instead of vector RAG (Claude Code, Cursor)

- [source, indirect] Boris Cherny said on the Latent Space podcast (May 2025) that Claude Code started with a local vector index and moved to glob and grep, because it "just worked better" (according to the reports this was internal impressions rather than hard benchmarks) and because it avoids the indexing step and the security risks, at the cost of latency and tokens ([The Pragmatic Engineer](https://newsletter.pragmaticengineer.com/p/building-claude-code-with-boris-cherny), [OfficeChai](https://officechai.com/ai/claude-researcher-explains-how-agentic-search-performed-better-than-rag-for-code-generation/)). I did not get to the transcript, so the quotes are second-hand.
- [source] Cursor reports on average 12.5% higher answer accuracy with semantic search (6.5-23.5% depending on the model) and writes that the best results come from combining grep and semantic search ([Cursor, 2025-11-06](https://cursor.com/blog/semsearch)).
- [source] Anthropic: with a knowledge base below 200k tokens you can skip RAG and put everything into the prompt; context added to a chunk before indexing reduced failed retrievals by 35-49% (67% with reranking) ([Contextual Retrieval, 2024-09-19](https://www.anthropic.com/news/contextual-retrieval)).
- **We take.** [conclusion] Grep and deterministic commands as the base. Our questions are about exact identifiers and relations, not about semantic similarity; we get the graph for free from the kind definitions. From Contextual Retrieval we take one thing: the summary in the listing should be understandable without opening the file (see 3.9).
- **We do not take.** Embeddings and a vector database: a new dependency, new state to maintain, a non-deterministic result, and the corpus is small. We leave a door open: `find` may get ranking one day, but its input will remain the same files.

### 3.5 GraphRAG and lighter variants

- [source] Microsoft's GraphRAG extracts entities, relations and claims from text, groups the graph hierarchically with the Leiden algorithm and generates community summaries bottom-up; global search uses the community summaries, local search spreads from an entity to its neighbors ([GraphRAG](https://microsoft.github.io/graphrag/)). LazyGraphRAG uses noun phrase extraction instead of LLM summaries and defers the use of the model until query time; the indexing cost equals that of vector RAG and is 0.1% of the cost of full GraphRAG ([Microsoft Research, 2024-11-25](https://www.microsoft.com/en-us/research/blog/lazygraphrag-setting-a-new-standard-for-quality-and-cost/)).
- **We take.** [conclusion] The idea of "local search" (from an entity to its neighbors) as the entity card. Instead of communities computed by an algorithm we have groups that are explicit in the data: the kind, the `group` field of a feature, choices, views. `INDEX.md` can have one sentence per group.
- **We do not take.** Entity extraction by an LLM and model-generated summaries: our graph is already explicit, and generated summaries would be non-deterministic (a diff on every run) and could hallucinate.

### 3.6 Linked notes: Obsidian, Dataview, Bases, MOC, Foam, Dendron, Zettelkasten

- [source] Obsidian distinguishes "linked mentions" (notes with an internal link to the note) and "unlinked mentions" (every unlinked occurrence of the note's name) ([Obsidian Backlinks](https://obsidian.md/help/plugins/backlinks)). Bases are database views over note properties stored in a `.base` file ([Obsidian Bases](https://obsidian.md/help/bases)). Dataview is a "live index and query engine" over frontmatter with its own query language, DQL ([Dataview](https://blacksmithgu.github.io/obsidian-dataview/)).
- [source] A MOC (Map of Content) is a hub note that collects links to the notes on one topic ([Obsidian forum, 2020](https://forum.obsidian.md/t/a-case-for-mocs/2418)); the term was popularized by Nick Milo, but I did not fetch his own text.
- [source] Foam turns `[[wikilinks]]` into standard Markdown reference definitions appended at the end of the file, so that other tools understand them; an issue in the repository describes these lines being added and removed on save, which means noise in diffs ([Foam docs](https://github.com/foambubble/foam/blob/master/docs/user/features/link-reference-definitions.md), [Foam issue 1339](https://www.github.com/foambubble/foam/issues/1339)). Dendron builds the hierarchy from file names with dots (`project.tasks.task1`) ([Dendron wiki](https://wiki.dendron.so/notes/f3a41725-c5e5-4851-a6ed-5f541054d409)); I did not check this in the official documentation.
- **We take.** [conclusion] The `[[...]]` syntax for links in prose (known to agents and people), the split into linked and unlinked mentions, the MOC idea as `INDEX.md` with groups.
- **We do not take.** A query language in the style of DQL (forbidden by the spec). Appending anything generated to content files (the Foam lesson). Hierarchy in file names (Dendron): the step hierarchy lives in `kids` and gets rebuilt at times; renaming the file when a node is moved would change the id.

### 3.7 Catalogs and model as code: Backstage, Structurizr/C4, docs-as-code

- [source] Backstage: a reference has the form `[<kind>:][<namespace>/]<name>`, and outside YAML files (in protocols and in storage) always the full form ([Entity References](https://backstage.io/docs/features/software-catalog/references)). Relations are directional and come in pairs (`dependsOn`/`dependencyOf`, `partOf`/`hasPart`), computed from the `spec` fields ([Well-known relations](https://backstage.io/docs/features/software-catalog/well-known-relations)); the `relations` field is read-only, and descriptor files "should not contain it" ([Descriptor format](https://backstage.io/docs/features/software-catalog/descriptor-format)).
- [source] The Structurizr DSL separates the `model` block (elements and `->` relations) from the `views` block ([Structurizr DSL](https://docs.structurizr.com/dsl/language)).
- **We take.** [conclusion] An address with the kind, always full in the index (`kind/id`). Relations computed by the tool, written only to generated files. Relation names in pairs on cards: "points to" and "is referenced by", "parent" and "children", "enabled by" and "enables".
- **We do not take.** Namespaces: the project is the namespace, and references across projects already have an alias (`prod:account`).

### 3.8 Formats and tokens

- [source] ImprovingAgents, a table of 1000 records, 1000 questions about a single field, GPT-4.1-nano: Markdown-KV 60.7% (52 104 tokens), XML 56.0%, YAML 54.7% (55 395), JSON 52.3% (66 396), Markdown table 51.9% (25 140), JSONL 45.0%, CSV 44.3% (19 524). The authors note that the headers were not repeated and that smaller tables or repeated headers should help CSV and Markdown tables ([ImprovingAgents, 2025-09-30](https://www.improvingagents.com/blog/best-input-data-format-for-llms)).
- [source] The same author, nested data (6-7 levels): for GPT-5 Nano YAML 62.1%, Markdown 54.3%, JSON 50.3%, XML 44.4%; YAML used 27% fewer tokens than JSON; similar for Gemini 2.5 Flash Lite; for Llama 3.2 3B the differences are not significant ([ImprovingAgents, 2025-10-14](https://www.improvingagents.com/blog/best-nested-data-format)).
- [source] TOON (CSV-style tables with declared fields and YAML-style indentation): on flat data 58.7% fewer tokens than JSON and 5.9% more than CSV; in the authors' test 72.2% accuracy at 2 474 tokens on average, JSON 71.4% at 4 308; the authors write that for deeply nested or non-uniform data compact JSON often wins, and for purely tabular data CSV is smaller ([TOON](https://github.com/toon-format/toon)). This is a benchmark by the authors of the format.
- [source] Microsoft (GPT-3.5 and GPT-4, "Table Meets LLM", WSDM 2024): HTML better than delimiter-separated formats (CSV, TSV) by 6.76% ([Microsoft Research, 2024-03-07](https://www.microsoft.com/en-us/research/blog/improving-llm-understanding-of-structured-data-and-exploring-advanced-prompting-methods/)). A study of prompt formats (Markdown, JSON, YAML, text) showed differences of up to 40% for GPT-3.5 and greater robustness of GPT-4 ([arXiv 2411.10541](https://arxiv.org/abs/2411.10541)).
- [source] Graphs as text: the choice of graph encoding changes the result on graph tasks by 4.8-61.8%; the "incident" encoding (as I understand it: a list of neighbors at every node) did best on most tasks ([Fatemi et al., ICLR 2024](https://arxiv.org/abs/2310.04560), [Google Research blog](https://research.google/blog/talk-like-a-graph-encoding-graphs-for-large-language-models/)). I did not check the definition of "incident" in the text of the paper.
- [measurement] The same list of 783 edges in four notations: TSV 12.5k tokens, Markdown table 14.8k, YAML 19.0k, JSONL 20.4k. The listing of 234 entities: Markdown table with links 8.0k, TSV 5.3k.
- **When a Markdown table hurts.** [conclusion] When (1) it is long and the model has to associate a cell with a header far above (the results above), (2) the cells are empty or repetitive (our `state` column, links that duplicate the id), (3) the agent reads it with grep anyway: a line with `|` and a link is longer and adds nothing. A Markdown table is good for people and for short summaries that are read whole.
- **We take.** [conclusion] TSV for the files the agent searches with grep; every row starts with an address, and the values are self-describing (address, relation, address), so the columns do not have to be matched with a header. "Key: value" (YAML or a Markdown list) for the entity card, that is, a record read whole. An "incident" style encoding in cards: at the entity, a list of neighbors grouped by relation.
- **We do not take.** TOON: a new notation to teach to agents and people, and for our flat lists TSV is smaller according to TOON itself. JSON as the format of the index files (the most expensive in the measurement); JSON stays as an output option of the commands (`--json`) for programs and for MCP `structuredContent`.
- **Confidence.** Medium. The tests concern looking up a single field in large synthetic tables, small models, and do not cover Claude (except TOON with Haiku 4.5). The results contradict each other across sources. The token counts in our measurements are the characters / 3.5 approximation, which understates the cost of JSON punctuation.

### 3.9 Identifiers and summaries

- [source] Anthropic recommends returning meaningful identifiers instead of UUIDs and high-signal responses ([Writing tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents)); `name` and `description` decide whether the agent reaches for a skill ([Agent Skills](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills)); context added to a chunk (50-100 tokens) improves retrieval ([Contextual Retrieval](https://www.anthropic.com/news/contextual-retrieval)).
- [measurement] The average summary in `INDEX.md` has 53 characters, the longest 232 (`legacy-accountants`), 20 are empty. Contract ids are cut to 48 characters (`post-plan-orders-quote-plan-orders-create-plan-o`), so they cannot be guessed; they have to be found.
- **Rules (conclusion):**
  1. Address: `kind/id`; list item: `kind/id#list.key`, where the key is the natural key of the item (for example `table/account#fields.email`), not the position number (`fields.2` shifts after an insert). Across projects: `alias:kind/id`. It is an address, not a query: no filters, conditions or wildcards.
  2. Stable ids: changing an id changes the address; `check` may one day support a `formerly` field (the old id) and warn about dead references in history, but that is out of scope.
  3. Summary: one sentence, 40-140 characters, starts with the key noun, understandable without opening the file, contains distinguishing context (for a step: the lane and the node kind). Lint: empty, longer than 160 characters, repeated within the kind.
  4. Templates with variants (they already exist): for a step for example `["{title} ({kind}, {lane.name})", "Przejście do {ref}"]`, so that the `ref-*` transitions have a description.
  5. An optional common field `aliases` (a list of short names, synonyms, English names), searched by `find` and used to detect mentions.

### 3.10 Links in prose

- **State.** Sections are raw strings with no Markdown interpretation (`format.md`), and the `schema` export must match the reference page byte for byte (`test:roundtrip`).
- **Recommendation (conclusion).** Allow `[[kind/id]]` and `[[kind/id|text]]` in sections and in `text` fields, but do not rewrite the existing prose of `reference-project`. Adding the brackets would change the text in the JSON export and break the round-trip test; stripping the brackets on export would break `disassemble`. This is a decision for the user (see the risks).
- **Validation.** `check` treats a wikilink like a `ref` field: a non-existent address is an error with a hint of the nearest ids; a link without a kind (`[[account]]`) is a warning when the id exists in several kinds (10 such ids today). Links go to `index/edges.tsv` as the relation `link` with the section path.
- **Unlinked mentions.** Generate the `mention` relation only for compound ids (containing `-`, `_` or `.`) and aliases, never for word ids (`panel`, `plan`, `legacy`, `mail`). A kind can turn detection off (`mentions: false` for lanes and systems). A `mention` is never a lint error; `check --suggest-links` can print candidates for conversion to a wikilink. [measurement] With this rule about 83 of the 272 mentions remain.

### 3.11 Freshness and trust

- [measurement] `INDEX.md` and `FORMAT.md` are already deterministic and have no dates (`format.md`), which gives a clean diff. What is missing is a signal that the file has fallen behind the entities.
- **Recommendation (conclusion).** In `INDEX.md` a line `Source: sha256:<12 characters> of entities/, kinds/, project.yaml, switches.yaml. Entities: 234.` The hash is computed from sorted pairs (path, content), without the modification time (deterministic). `requil index --verify` recomputes the hash and exits with code 1 when the index is stale; `check` runs the same thing. CI runs `check --no-write`. The UI server refreshes the index after every content write (the spec already describes watching the directory).
- **Rule for the agent (for `INDEX.md`).** After editing entities run `requil index` before giving an answer based on the index. When the CLI is unavailable, treat the index as a hint: confirm the answer in the entity file and check `git status` for `entities/`.

### 3.12 Query commands and output limits

- [source] Anthropic: a `response_format` parameter with the values `concise` and `detailed` (72 instead of 206 tokens in the example), pagination, filtering and truncation with sensible defaults, tools tailored to the task (`search_contacts` instead of `list_contacts`), prefixes in tool names, error messages that suggest the correct usage ([Writing tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents)).
- [source] Claude Code: a warning at an MCP result above 10k tokens, a default maximum of 25k (`MAX_MCP_OUTPUT_TOKENS`), a result longer than 50k characters goes to a file; the server can raise the threshold through `_meta["anthropic/maxResultSizeChars"]` ([Claude Code MCP](https://code.claude.com/docs/en/mcp)).
- [source] MCP 2025-06-18: a tool result can have `structuredContent` conforming to `outputSchema` (with a text copy) and a `resource_link` to a file; `tools/list` has cursor pagination ([MCP Tools](https://modelcontextprotocol.io/specification/2025-06-18/server/tools)).
- **Recommendation.** Section 4.2.

## 4. Recommended design

### 4.1 Generated files

All deterministic, sorted, without dates, written by `check` and `index`, verified by `index --verify`. The sizes for `reference-project` were computed on prototypes in a working directory (not in the project).

| File | Format | Content | Size |
| --- | --- | --- | --- |
| `INDEX.md` (rebuilt) | Markdown, `llms.txt` style, under 200 lines | project name and description, the `Source: sha256` line, a table of kinds (kind, name, count, kind description), feature groups and choices in one sentence each, 6-8 recipes "question -> grep or command", a description of the `index/` files | about 1k tokens (estimate) |
| `index/entities.tsv` | TSV: `address`, `summary`, optionally `condition` (`+feature/x`, `-feature/y`) | one row per entity, including `embed` entities (with the owner's address) | 5.2-5.3k tokens, not meant to be read whole |
| `index/edges.tsv` | TSV: `from`, `path`, `rel`, `to` | all edges from typed fields and conditions; relations: `ref`, `child`, `key`, `embed`, `item`, `when`, `unless`, later `goto` (anchors), `link` (wikilinks), `mention` | 783 rows, 12.5k tokens; a single grep query is usually 50-900 tokens |
| `index/tree.tsv` | TSV: `address`, `depth`, `ancestors` (`a > b > c`) | every node of the `children` fields | 140 rows, 2.9k tokens |
| `index/impact.tsv` | TSV: `switch`, `group`, `target`, `text` | the `switchImpact` result for every switch, in the order of the `_order.yaml` file | 170 rows, 5.3k tokens |
| `FORMAT.md` (slimmed down) | Markdown | common rules: entity file, common fields, conditions, addresses, wikilinks, a list of kinds with links | about 1.5k tokens (estimate) |
| `format/<kind>.md` | Markdown | today's section of the kind; the example is chosen as the shortest complete entity or trimmed to about 60 lines | today from 0.3k to 4.2k tokens per kind; after trimming the examples, `migration` about 1k (estimate) |

Rationale for the split: each file answers one class of questions with one grep ("who points to X": `grep -P '\ttable/account$' index/edges.tsv`; "what does X depend on": `grep '^step/login-gate\t' index/edges.tsv`; "where in the tree": `grep '^step/bulk-summary\t' index/tree.tsv`; "what does the switch change": `grep '^feature/self-signup\t' index/impact.tsv`). The first column is always the address, so the pattern `^address\t` is unambiguous.

Rejected graph variants:

| Variant | Pros | Cons | Decision |
| --- | --- | --- | --- |
| edge list in one file | one grep in both directions, local diff (a line per edge), content is not touched | duplicated data, needs a freshness gate | yes |
| back references appended to entity files | the answer is there when reading the entity | every change of one reference changes two files, conflicts in parallel work, breaks the separation of content and generated files, the round-trip test, the same mistake as in Foam | no |
| card on demand from the CLI | always fresh, rich (neighbor summaries, conditions, open questions), budget | requires running Node and Vite (seconds), unavailable when only reading the repository | yes, as a complement |
| a file `index/backlinks/<kind>/<id>.md` per entity | reading without grep | 234 files of noise in the diff, the same information as `edges.tsv` | no |

### 4.2 Commands

Fixed commands with flags, without expressions, conditions or a query syntax. The same code in `src/core` will serve the MCP server (tools with the same names and the prefix `requil_`, with the read-only annotation, with a `resource_link` to the entity file).

| Command | Result | Default limits |
| --- | --- | --- |
| `requil find <project> <text> [--kind k]` | rows `address  summary` for the entities whose id, name, summary or alias contains the text (case-insensitive and ignoring Polish diacritics) | `--limit 30`, sorting: exact id, id prefix, number of incoming references |
| `requil show <project> <address> [--sections a,b] [--brief]` | the entity (frontmatter and sections); `--brief` only the fields, without prose | `--budget 12000` characters |
| `requil card <project> <address>` | a "key: value" card: summary, presence condition (also inherited from an ancestor), ancestors, children, outgoing and incoming references grouped by relation and kind with the neighbor's summary, open questions, decisions | `--limit 20` neighbors per group, `--budget 6000` characters |
| `requil refs <project> <address> [--in] [--out] [--rel r]` | edge lines | `--limit 50` |
| `requil path <project> <address>` / `requil subtree <project> <address> [--depth n]` | ancestors with titles / indented subtree | `--depth 3` |
| `requil impact <project> <switch> [--cost]` | impact groups with targets, optionally the cost and the required switches | no limit (the engine result is short), `--budget 6000` |
| `requil index <project> [--verify]` | writes or verifies the index files | code 1 when stale |

Output rules (conclusion based on 3.12):

- Concise by default, TSV or "key: value"; `--full` for the full content; `--json` for programs (in MCP as `structuredContent`).
- Every truncation ends with a footer `shown 30 of 41; next: --offset 30` or `truncated to 6000 characters; use --budget`.
- The error for an unknown address gives the 3 nearest addresses and reminds of the `kind/id` format.
- The default budgets stay below 10k tokens (the Claude Code warning threshold); the longest default response is about 3.5k tokens (`show` with 12k characters).

### 4.3 Changes to the entity and kind format

1. A common field `aliases` (a list of strings), optional.
2. Wikilinks `[[kind/id]]` in sections and in `text` fields, validated by `check`; no migration of the existing texts of `reference-project`.
3. Anchors as references: today `ref: landing` in a step is a string. Proposal: a field `ref` of type `ref` with the option `anchor: anchor` (the value points to the entity with the given `anchor`), so that transitions land in the graph as `goto` and in the lint.
4. Migration column targets: `target: account.email` as a `ref` with `item` (an already existing mechanism, `format.md`) instead of a string. This needs a decision, because the field also has variants such as `a | b` and comments in parentheses (`account.password_hash (wariant auth-local)`); without changing the data this can be detected as a `mention`.
5. Summary templates with variants for `step` and a summary lint (empty, too long, repeated).
6. A natural key of the list item in the kind definition (for example `key: name` for `fields`), used in `#list.key` addresses and in the `path` of an edge.

### 4.4 Cost of the three questions after the change

| Question | Today (cheapest / reliable) | After the change, files only | After the change, CLI |
| --- | --- | --- | --- |
| (a) who points to `table/account` | 3.0k tokens with noise / 20.8k + 9.5k `FORMAT.md` | 1 grep in `index/edges.tsv`: 41 lines from 33 entities, about 640 tokens; no prose, with the source field (`writes.0.table`, `fields.4.fk`) | `refs --in`: about 880 tokens with the summaries of the sources |
| (b) what `feature/self-signup` changes | 2.5k incomplete / about 4.9k in 18 files + interpreting the overlays | grep in `index/impact.tsv` (about 210 tokens) + grep for `\tfeature/self-signup$` in `edges.tsv` (about 130 tokens: 4 decisions, `listing-after-verification`, `signup-form`); about 340 in total | `impact` 169 tokens + `card` about 400; about 570 in total, 2 calls |
| (c) the branch to `step/bulk-summary` | 1.3k in 13 calls / 13.7k | 1 grep in `index/tree.tsv`: 1 line, 28 tokens | `path`: 7 lines with titles, about 100 tokens |

Entry cost: today 17.8k tokens (`INDEX.md` + `FORMAT.md`), after the change about 1k (`INDEX.md`), plus `format/<kind>.md` only when editing that kind.

## 5. What not to do, and risks

Do not do:

- **Vector RAG or embeddings.** See 3.4: a small corpus, questions about exact ids and relations, the cost of maintaining the index, new dependencies.
- **A query language.** The spec rules it out. Commands have a fixed meaning and flags; the address `kind/id#list.key` gets no filters, wildcards or operators. If the need arises to "find all steps of lane X that write to table Y", the answer is a grep over the TSV or a new named command, not a syntax.
- **LLM-generated summaries in the index.** Non-deterministic, noise in diffs, risk of errors. Summaries are written by the author of the entity or by the kind's template.
- **Appending generated data to entity files** (back references, link definitions as in Foam).
- **Markdown tables for machine listings** and columns that are empty across the whole kind.
- **One big file with the whole project** as the default input (`export` already exists for other purposes).

Risks:

- **A stale index gives a confident, wrong answer.** Measures: the hash of the sources, `--verify` in `check` and in CI, refreshing by the server, the rule in `INDEX.md`. The risk remains when an agent edits files and does not run the CLI.
- **The graph is only as good as the typing of the fields.** Today the transitions through anchors (20) and the migration targets (95) are outside the graph. The index can give a false "nothing points to X". The card and `refs` should then add the number of mentions in prose as a warning.
- **Wikilinks and the round-trip test.** Introducing them into `reference-project` changes the export. To be decided: leave the prose of the reference page without links, or accept that once reproducing the reference page is finished the test compares against a new reference.
- **Conditions inherited from an ancestor.** `index/entities.tsv` will show the condition recorded on the entity; the 8 steps of the `signup-form` subtree do not have it in their file. `card` has to compute the effective condition, and the TSV column has to say whether the condition is the entity's own or inherited (for example `+feature/self-signup^`).
- **Impact depends on the state.** `switchImpact` computes the impact of a single switch; `requires` and choices can enable others. `index/impact.tsv` describes a switch in isolation, and `impact --cost` should show the cascade of requirements.
- **Token approximation.** The numbers in this document are characters / 3.5; the proportions between the variants are more trustworthy than the absolute values.
- **The results of format studies are unstable.** The TSV decision rests more on the size measurement and on the way of use (grep by address) than on an accuracy ranking.

## 6. Sources

All accessed 2026-12-02.

1. llms.txt, the proposal: https://llmstxt.org/
2. Mintlify, The value of llms.txt: https://www.mintlify.com/blog/the-value-of-llms-txt-hype-or-real
3. AGENTS.md: https://agents.md/
4. Claude Code, memory (CLAUDE.md): https://code.claude.com/docs/en/memory
5. Claude Code, MCP (output limits): https://code.claude.com/docs/en/mcp
6. Anthropic, Effective context engineering for AI agents (2025-09-29): https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
7. Anthropic, Writing effective tools for agents (2025-09-11): https://www.anthropic.com/engineering/writing-tools-for-agents
8. Anthropic, Equipping agents for the real world with Agent Skills (2025-10-16): https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills
9. Anthropic, Contextual Retrieval (2024-09-19): https://www.anthropic.com/news/contextual-retrieval
10. Aider, Repository map: https://aider.chat/docs/repomap.html
11. Aider, Building a better repository map with tree sitter (2023-10-22): https://aider.chat/2023/10/22/repomap.html
12. Universal Ctags, tags(5): https://docs.ctags.io/en/latest/man/tags.5.html
13. Sourcegraph, Announcing SCIP (2022-06-08): https://sourcegraph.com/blog/announcing-scip
14. SCIP, the repository: https://github.com/sourcegraph/scip
15. The Pragmatic Engineer, Building Claude Code with Boris Cherny: https://newsletter.pragmaticengineer.com/p/building-claude-code-with-boris-cherny
16. OfficeChai, a report of the remarks on agentic search: https://officechai.com/ai/claude-researcher-explains-how-agentic-search-performed-better-than-rag-for-code-generation/
17. Cursor, Improving agent with semantic search (2025-11-06): https://cursor.com/blog/semsearch
18. Microsoft, GraphRAG: https://microsoft.github.io/graphrag/
19. Microsoft Research, LazyGraphRAG (2024-11-25): https://www.microsoft.com/en-us/research/blog/lazygraphrag-setting-a-new-standard-for-quality-and-cost/
20. Obsidian, Backlinks: https://obsidian.md/help/plugins/backlinks
21. Obsidian, Bases: https://obsidian.md/help/bases
22. Dataview: https://blacksmithgu.github.io/obsidian-dataview/
23. Obsidian Forum, A case for MOCs (2020): https://forum.obsidian.md/t/a-case-for-mocs/2418
24. Foam, link reference definitions: https://github.com/foambubble/foam/blob/master/docs/user/features/link-reference-definitions.md
25. Foam, issue 1339: https://www.github.com/foambubble/foam/issues/1339
26. Dendron wiki, hierarchies: https://wiki.dendron.so/notes/f3a41725-c5e5-4851-a6ed-5f541054d409
27. Backstage, Entity References: https://backstage.io/docs/features/software-catalog/references
28. Backstage, Well-known relations: https://backstage.io/docs/features/software-catalog/well-known-relations
29. Backstage, Descriptor format: https://backstage.io/docs/features/software-catalog/descriptor-format
30. Structurizr DSL: https://docs.structurizr.com/dsl/language
31. ImprovingAgents, Best input data format for LLMs (2025-09-30): https://www.improvingagents.com/blog/best-input-data-format-for-llms
32. ImprovingAgents, Best nested data format (2025-10-14): https://www.improvingagents.com/blog/best-nested-data-format
33. TOON: https://github.com/toon-format/toon
34. Microsoft Research, Improving LLM understanding of structured data (2024-03-07): https://www.microsoft.com/en-us/research/blog/improving-llm-understanding-of-structured-data-and-exploring-advanced-prompting-methods/
35. Microsoft and MIT, Does Prompt Formatting Have Any Impact on LLM Performance? (arXiv 2411.10541): https://arxiv.org/abs/2411.10541
36. Fatemi et al., Talk like a Graph (arXiv 2310.04560): https://arxiv.org/abs/2310.04560
37. Google Research, Talk like a graph (blog): https://research.google/blog/talk-like-a-graph-encoding-graphs-for-large-language-models/
38. Liu et al., Lost in the Middle (arXiv 2307.03172): https://arxiv.org/abs/2307.03172
39. Chroma, Context Rot (2025-07-14): https://www.trychroma.com/research/context-rot
40. MCP, specification 2025-06-18, Tools: https://modelcontextprotocol.io/specification/2025-06-18/server/tools

Not confirmed on the web: the formal status of `llms-full.txt` in the `llms.txt` proposal; the verbatim statements of Boris Cherny (I know them from reports); the definition of the "incident" encoding from the text of the paper by Fatemi et al.; the definition of MOC in Nick Milo's words; the description of Dendron in the official documentation; the authors of arXiv 2411.10541 (I give only the affiliations according to the search engine); the cooperation of Mintlify with Anthropic on `llms-full.txt` (I know it from search results, I did not fetch the Mintlify page in full); the exact per-encoding tables in "Talk like a Graph" and "Table Meets LLM" (I know the aggregate numbers from the blogs).
