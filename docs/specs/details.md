# Panels: switches and details (`details.yaml`)

The shell has two panels shared by all views:

- the switches panel (`#bp-features-toggle`, `#bp-features`): groups, rows of switches and choices, cost, open questions, balance, copying of the choices. It shows only when the project has `switches.yaml` (engine on). The panel model, costs, counters and open questions are computed by the engine (`docs/specs/switches.md`).
- the details panel (`#bp-details`): the details of any entity of any project and the list of open questions.

The file `details.yaml` in the project directory is optional. Without it the panels work with neutral texts, and entity details have the default layout from the kind definition. All texts that the user sees come from this file or from `switches.yaml` (`open.labels`).

## Top-level keys

| Key | Meaning |
| --- | --- |
| `close` | `title` and `label` (aria) of the button that closes the details. |
| `hidden` | Labels of a target that is not in the view right now: `on` (switch enabled), `off` (disabled). |
| `scalarsTitle` | Heading of the `scalars` block in the default layout. |
| `links` | A map `target kind -> link`: how to lead to an entity in a view (below). |
| `switches` | Texts of the switches panel (below). |
| `openQuestions` | Texts and classes of the open questions panel (below). |
| `kinds` | A map `kind -> details layout` (below). |
| `relations` | Texts of the relations section and of wikilinks (below). |

## Links to an entity in a view

```yaml
links:
  table: { view: model, attribute: data-go-table, label: mapa bazy, hidden: { on: po włączeniu, off: po włączeniu } }
  step: { view: flows, attribute: data-go-node, label: ścieżki }
```

- `view`: the id of the view that shows entities of this kind. A click on the link calls `navigate({ view, kind, id })` from the store, and the view centers and highlights the entity.
- `attribute`: the name of the `data-*` attribute on the button (default `data-go`). The attribute value is the DOM identifier of the entity, given by the view.
- `label`: the text of the `<i>` tag (default: the kind name).
- `hidden`: labels for a target outside the view, when they differ from the global ones.

Whether the target is visible right now and what DOM identifier it has, the panel asks the view through `getViewCapabilities(type)` (`isEntityShown`, `domId`). When the view has not registered capabilities, the panel computes visibility from the data: the entity is in the effective state, its presence condition is met, and when the kind has a `children` field of the same kind, every ancestor from the root is present too. The DOM identifier is then the `id`.

A visible target gives `<button class="go" data-...>text<i>label</i></button>`, an invisible one `<li class="muted">text<i>label from hidden</i></li>`, a line without a target a plain `<li>`.

## Switches panel (`switches`)

| Key | Default | Meaning |
| --- | --- | --- |
| `title` | Switches | The opening button and the panel heading. |
| `close` | Collapse / Collapse panel | `title` and `label` of the collapse button. |
| `details` | Details | The details button in a row. |
| `detailsLabel` | `Details: {name}` | The aria label of the details button (a template, `{name}`). |
| `openTotal` | Open questions: | The open questions button in the summary. |
| `balance` | Balance: | The balance label. |
| `copy`, `copied` | Copy choices, Copied | The copy button and the text after copying. |
| `copyKey` | switches | The key of the object copied to the clipboard: `{"<copyKey>": {id: bool}}`. |
| `map` | English texts | The texts of the map panel (the concepts panel that replaces the switches panel in a project with concepts), below. |

The open questions badge next to a row is the template `open.labels.badge` from `switches.yaml` (`{count}`). The panel state (open, expanded groups) is in `ui/state.json` (`panelOpen`, `openGroups`). Hovering over a row sets `hoveredSwitch` in the store, and the views highlight the elements brought in by that switch. Picking a choice option moves the open details of a switch that belongs to the choice to the picked option.

### Map panel texts (`switches.map`)

Every text that the map panel owns comes from `switches.map`, each key optional with an English default (`requil/src/core/views/map-panel-labels.ts`). Placeholders in braces are filled in; counts are written as fractions or after a colon, so a translation needs no plural forms.

| Key | Default | Where |
| --- | --- | --- |
| `title`, `collapse` | `Map`, `Collapse the map panel` | The panel heading and the closed panel button, the collapse button. |
| `currentState`, `nothingBuilt`, `builtCount`, `only` | `Current state`, `nothing built yet`, `{count} built`, `Only` | The current state row. |
| `onlyHint`, `onlyBuiltHint`, `showAllHint`, `nothingBuiltHint` | | The tooltips of `Only`. |
| `status.draft`, `status.accepted`, `status.in-progress`, `status.done` | `draft`, `accepted`, `in progress`, `done` | The status word in the concept head and the status items of the concept menu. |
| `on`, `built`, `done` | `On`, `Built`, `Done` | The words before the counts: `On 5/7` (switched on features), `Built 0/40` (built planned steps), `Done` when every planned step is built. |
| `onHint`, `builtHint`, `doneHint` | `Switched on: {on} of {total} features`, `Built: {built} of {total} planned steps in the tree views`, `Done: all {total} planned steps are built` | The tooltips of the counts. |
| `groupHint`, `groupCountHint` | `{group}: {on} of {total} switched on`, `{group}: {count}` | The tooltip and accessible name of a group count. |
| `mapAfter`, `mapAfterHint`, `allStages` | `Map after stage`, a sentence, `All stages` | The stage select of a concept; its options read `1. <stage name>`. |
| `afterStage`, `offMap` | `after stage {position}`, `Not on the map after stage {position}` | The chip in the concept head and the tooltip of a stage that the chosen stage takes off the map. |
| `notPlanned` | `Not planned` | The part of a concept with its features in no stage; also the "no stage" option of the stage plan dialog and the last section of the `stages` view. |
| `showConcept`, `conceptActions`, `stageActions` | `Show concept {concept} on the map`, `Actions for concept {concept}`, `Actions for stage {stage}` | Accessible names of the concept switch and the menu buttons. |
| `copyBrief`, `preparing`, `copied`, `wholeConcept`, `ticked` | | The brief item of the concept and stage menus and its hints. |
| `split`, `splitHint`, `nothingTicked`, `allTicked`, `planStages`, `planStagesHint`, `stagesPlanned`, `rename`, `statusHeading`, `deleteConcept`, `deleteConfirm` | | The concept menu. |
| `stageBriefHint`, `builtPrompt`, `builtPromptHint`, `copyAddress` | | The stage menu. |
| `highlight`, `lit`, `clear`, `unlight` | `Highlight in the whole app`, `Highlighted`, `Clear highlight`, `Stop highlighting {stage}` | The stage highlight toggles (map panel, tree legend, `stages` view, command palette), the label of the top bar chips, the clear action and the remove button of a chip ([concepts.md](concepts.md), "Highlighting stages across the app"). |
| `notInConcept`, `newConcept`, `newConceptBlocked` | `Not in a concept`, `New concept from ticked…`, a sentence | The section of the switches outside every concept. |

## Open questions (`openQuestions`)

The title, the subtitle (`{total}`, `{groups}`) and the heading of the decisions without relations come from `open.labels` in `switches.yaml` (`title`, `summary`, `foundation`); `openQuestions` can override them with the same keys. In addition:

- `close`: `title` and `label` of the close button (when different from the global ones).
- `link`: the tag next to a decision without relations.
- `groupClass`, `foundationClass`: classes of the group buttons and decision buttons (without the `bp-` prefix).

## Details layout of a kind (`kinds`)

```yaml
kinds:
  decision:
    title: "{name}"
    subtitle: "Do ustalenia · decyduje: {owner}"
    blocks:
      - { type: text, text: "{question}", className: lead }
      - { type: list, field: context, title: Kontekst, hideEmpty: true }
```

`title` and `subtitle` are templates (`docs/specs/switches.md`, the section on templates) evaluated on the entity. Variables: `{$id}`, `{$kind}` (the kind name), `{$cost}` (the cost of the switch from the engine). `close` overrides the close button. `blocks` is the list of blocks in order:

| `type` | Keys | Result |
| --- | --- | --- |
| `text` | `text` (template), `title`, `tag` (`p` or `div`), `className`, `hideEmpty` | An optional `<h3>`, then a paragraph. |
| `list` | `field`, `title`, `className`, `item` (`bold`, `text`: templates on the item), `hideEmpty` | An optional `<h3>`, then a `<ul>`. Without `item` the items are texts, with `item` `<li><b>..</b>..</li>`. |
| `impact` | `groups` (optionally a list of ids) | The impact groups of the switch from the engine, with the lines as links. Only for the kind of the switches. |
| `sections` | | The non-empty descriptive sections from the kind definition, in their order. |
| `scalars` | `title`, `exclude` | The simple fields of the entity outside the sections. |
| `backrefs` | `kind`, `field`, `title`, `className`, `blocks` (only `text` and `list`) | The entities of the kind `kind` whose field `field` points to this entity, as cards. |
| `links` | `title`, `sources` | Buttons to the entities from reference fields. A source: `field`, `kind`, `mode` (`details` opens the details, `go` leads to the view through `links`), `text` (a template on the target entity), `className`. |
| `relations` | `title`, `limit` (default 12), `mentions` (default `true`) | Relations from the project index (below). |

Classes (`className`) are given without the `bp-` prefix, the panel adds it. The structure of the panel (`header`, `div.body`, `ul.links`, `button.go`, `li.muted`) is fixed.

When `kinds` does not describe a kind, the default layout applies: the title from `name`, `title` or `id`, the subtitle with the kind name, a lead paragraph from the `summary` template of the kind, the impact (for switches), the simple fields, the sections and the relations (`relations`). A layout described in `kinds` gets relations only when it has a `relations` block, except the layout of the switch kind: the details of a feature always end with the relations (the default block is appended when the layout has none), so a feature shows the decisions, stages and notes that point at it.

Paragraphs and list items are rendered as Markdown (`MarkdownText`, [page.md](page.md)): a text with line breaks becomes a Markdown block, a single line keeps the old DOM unless it holds inline Markdown. The header of the details of an entity has an "Open page" icon button (`.bp-details-page`) that opens the entity page ([page.md](page.md)).

## Relations (the `relations` block)

The source is the project index from `@core/index` (`buildProjectIndex`, the same one as in the CLI), computed once per project load and kept in the store (`projectIndex`, the hook `useProjectIndex()`). Concepts and stages are ends of relations too (groups "Concepts" and "Stages"); a click on one reveals it in the concepts panel. The block shows the edges of the entity in three parts: outgoing references, incoming references and mentions (`mention`, a weaker group, from both directions). In every part the groups are by relation and by the kind of the other end, with a counter; a group shows up to `limit` entities and the `more` text for the rest. Every entity is a link that opens its details; an entity of a project from `uses` is plain text. The target of a list item (`kind/id#list.key`) has the item key in an `<i>` tag. On an entity the relations do not depend on the switch state.

Texts (`relations` in `details.yaml`):

| Key | Default |
| --- | --- |
| `title` | Relations |
| `outgoing` | Points to |
| `incoming` | Referenced by |
| `mentions` | Mentions |
| `more` | `and {count} more` (template) |
| `broken` | no such entity (the hint on a broken wikilink) |
| `rels` | a map `relation -> label`; by default `ref` reference, `child` hierarchy, `key` map key, `item` list item, `embed` embed, `when` condition, `unless` excluding condition, `link` link |

The details in the `list` view show the same block (instead of the former list of back references); a click leads to the entity through `navigate`.

## Wikilinks in texts

The texts of paragraphs and lists of the details panel, the field texts and the details subtitle in the `list` view, and the texts of the page recognize `[[kind/id]]`, `[[@feature/id]]`, `[[@concept/id]]`, `[[@stage/concept/stage]]` and `[[target|text]]` with a label (`parseWikilinks`, resolved by `resolveIndexLink` from `@core/index`; the forms are in [format.md](format.md)). A link to an existing target is a `.bp-wikilink` button (`WikiLink`) with the label, or the title of the target when there is no label; a link to a project from `uses` is the text `.bp-wikilink-foreign`, a broken link is the text `.bp-wikilink-broken` with the `broken` hint. Text without `[[` renders with no change in the DOM.

Where a link leads: a feature opens its details (and the switches panel), a concept or a stage is revealed in the concepts panel (opened when closed, the concept expanded, the stage scrolled into view and flashed through `revealConcept` in the store), any other entity opens its details in the panel, leads to it in the `list` view, or opens its page on a page (`openWikiTarget` in `@features/details`). Hovering over a link shows a preview with the kind, the title and the summary ([page.md](page.md)).

## Who opens the details

The details target is in the store (`details`): `{ kind, id }` or `{ special: 'open-questions' }`. The switches panel opens the details of switches and of the open questions. Every view can show the details of any entity:

- `showDetails({ kind, id })` or the hook `useShowDetails()` from `@features/details`: opens the details and, when the target belongs to the switches panel, opens the panel too;
- or directly from the store: `openDetails({ kind, id })` (and `setUi({ panelOpen: true })` for switches, decisions and open questions).
- a board (`graph`) with the view option `onCardClick: details`: a click on a card (without a drag, the canvas threshold `CLICK_THRESHOLD_PX`, not on a button in the card) opens the details of the entity. Off by default; on in the boards of the project and the template `product-model`.

Navigation without an explicit `view` (`navigate({ kind, id })`) picks the first view whose capabilities (`showsKind`) say that it shows this kind: `graph` (the kind is in `nodes`), `list` (the kind is in `kinds`), `doc` (the kind of the source and the kinds of the lists from the `items` of the source). A view without `showsKind` is matched as before, by the occurrence of the kind name in the configuration. The matching is registered by `@features/details` through `setViewKindMatcher`.

The details of switches, of entities of the decision kind and of the open questions are visible only when the switches panel is open. The details of the other entities are always visible when the target is set. In the `data-details` attribute a switch has just the `id`, other entities `<kind>:<id>`.
