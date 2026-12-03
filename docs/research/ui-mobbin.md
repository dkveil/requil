# UI patterns from Mobbin for Requil

Date: 2026-12-03. Source: Mobbin (web platform), 16 queries, 128 screens reviewed. Point of reference: the screenshots in `docs/parity/tool/`, `docs/parity/minimal/`, `docs/parity/minimal-dark/` and `docs/specs/ui-theme.md`. We carry over patterns and principles, not brand looks, logos or content.

## 1. Summary: patterns worth carrying over

1. **Command palette with groups and a shortcut footer** (Vapi, StackAI, Juicebox). For us: one place from which you can jump to any entity, view, project and theme without hunting through tabs and the tree.
2. **Filters as "pills" with a value and a cross** (Twenty, Navattic, Airtable). For us: on the list you see at once which of the four filters are active, and one click removes them.
3. **Empty filter result with a "Clear filters" button** (Delphi, OpenSea, Grain). For us: "0 items" stops being a dead end.
4. **Details panel as a label / value grid** (Twenty, Origin, OpenAI Platform). For us: the entity fields in the list panel read like a card, not like a stream of headings.
5. **Relations grouped by direction with a counter** (Tana "Mentioned in", Unify "Linked records", Twenty relations). For us: the relations section says plainly "points to" and "referenced by", with a count and a kind next to each item.
6. **Feature toggles: title, description, state on the left, groups with a heading** (Braintrust, Retool, 15Five). For us: the features panel in the minimal theme reads faster, the state is visible at a glance.
7. **Compact group of canvas controls with a percentage readout** (WRITER, Asana, n8n). For us: the zoom bar looks like one control, the percentage does not jump when digits change.
8. **Statuses as a dot plus a label** (Gusto, Remote, Slite). For us: the state column on the list and the badges in the migration document can be scanned by color, without loud backgrounds.
9. **Counter bar at the top of a document** (Slite, Workable, Searchable). For us: the migration document and the findings list start with a numeric summary.
10. **Issue list grouped by level with counters in tabs** (Supabase Security Advisor, Semrush). For us: the load findings split into errors and warnings, each with a link to a file or an entity.
11. **Keyboard shortcuts dialog in columns with keys in frames** (Subframe, Fabric, Mercury). For us: the tool's shortcuts (canvas, panels, palette) are discoverable under `?`.
12. **Project creation: source options as cards with a description** (Frame.io, Motion, Maze). For us: "Empty / From a template / Copy" stops being three bare radios with no explanation.
13. **Table rows of fixed height, text cut with an ellipsis** (Attio, Twenty, Toggl Track). For us: the entity list does not wrap "System zewnętrzny" onto two lines and fits twice as many rows.
14. **Dark theme with surface layers instead of shadows** (Quo, Vapi, Neon). For us: it confirms the chosen direction of `minimal-dark`; we only refine the line contrast and the selection state.
15. **Tree with chevrons and indent lines** (hilos, Fibery). For us: the list outside the reference page (tree mode in the list view) gains a readable hierarchy.

## 2. Areas

### 2.1 Database schema visualizer (ERD on a canvas)

- [Supabase, Schema Visualizer](https://mobbin.com/screens/c85a4e1b-6afe-431f-843f-fa561d034234?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): dark dotted canvas, table cards with a title bar and a menu, a column row = key icon, name, type right-aligned in monospace. An icon legend (Primary key, Identity, Unique, Nullable) pinned to the bottom of the canvas, a minimap in the bottom right corner, an "Auto layout" button in the top right.
- [Vercel, Neon schema](https://mobbin.com/screens/817a3207-0185-423e-9313-37472ef382f9?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): a light version of the same: black card header bar, gray types, orthogonal edges end with a dot at the column.
- [Twenty, Data model](https://mobbin.com/screens/5cef3d3f-8af5-4353-9da9-e2d955a6ebb1?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): object cards with a record counter, long field lists collapsed to "7 fields" with a chevron; zoom +/-, fit, lock in a small group in the bottom left corner.

Principle: the column type and the key markers are the background layer (gray, mono, right-aligned), the name is the foreground; the marker legend lives on the canvas, not in the user's head.

For us (`model-default`, `model-feature-details`): the table cards already have this layout (name, type on the right, PK/FK/UQ badges), and the minimal theme removed the frames from the badges. What is missing is a badge legend and a "snapped to the edge" style for FK columns.

Decision: **we carry over** the consistency of the background layer (column types and descriptions in `--m-text-3`, mono as today) in bucket A. **We do not carry over** the legend or field collapsing: they would change the DOM of `#bp-viewport` and the card heights that the board layout measures.

### 2.2 Flow editor and node diagram with a side panel

- [Twenty, Workflow](https://mobbin.com/screens/539342b6-0804-4bdb-ac10-719181d348a3?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): nodes are small cards with a micro label of the kind ("Trigger", "Action") above the title; the selected node has a blue frame and background; a panel on the right with a header (icon, name, kind) and tabs.
- [Attio, Workflow runs](https://mobbin.com/screens/2f19fa4d-3b46-4a97-89f8-2b75fe045848?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): step status as a small pill above the card ("Triggered", "Completed"), connectors with dots at the ends, zoom as one pill at the bottom center.
- [Flodesk, Design workflow](https://mobbin.com/screens/daf1786d-d41f-4cfd-8cf4-4ee3b9c45519?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): branches marked with colored "Yes"/"No" pills on the line, the selected node with a dashed outline, a panel without ornaments.
- [Quo, Call flow](https://mobbin.com/screens/e444f1f6-e296-4b8f-a60b-f1618b0ee627?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp) (dark): transition labels as pills on the lines ("During hours", "Fallback"), step cards with a single background level.

Principle: a transition label reads as a pill on the line, not as loose text; the node kind is a micro heading in uppercase above the title; selection is an outline, not a shadow.

For us (`flows-compact-selected`): our nodes already have a micro heading ("EKRAN · NOWY PANEL"), selection as an outline with a gap, and the node panel has the same header layout. The transition labels ("Zapłać", "Zaznacz i zapłać") are bare text on the line, light gray in the minimal theme and hard to read at 67%.

Decision: **we carry over** transition labels as pills (background `--m-surface`, line `--m-line`, full radius) in bucket A, provided the labels are HTML elements and not SVG text (to be checked before implementation; in SVG `paint-order: stroke` with the background color as the stroke is enough). **We do not carry over** the dots at the ends of edges (a change to the SVG markers of the reference page).

### 2.3 Feature flag list with toggles and groups

- [Braintrust, Feature flags](https://mobbin.com/screens/12f141bb-d3ff-4d6f-b6cb-0df4cc845489?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): toggle on the left, next to it a bold title and one line of description in gray; a group has a heading with a description; no frames around rows, the rhythm comes from spacing.
- [Retool, Beta](https://mobbin.com/screens/0aa5dd2e-64ec-435a-a894-6899c8733680?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): the same layout, very dense (about 32 px per row), enabled toggles highlighted with color, disabled ones almost invisible.
- [15Five, Features](https://mobbin.com/screens/f9e5b8f3-f0c3-4337-b83f-a8f97470d4cf?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): groups with a heading and a "Status" column, a "Configure" action on the right in every row.
- [Buffer, Beta Features](https://mobbin.com/screens/4b741547-5691-479c-a314-e484131f7426?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): a group toggle above the list of item toggles.

Principle: the state is the first thing in the row (on the left), the title the second, the description the third; the details action is a text link on the right; groups are separated by a heading, not a frame.

For us (`model-feature-details`, the "Funkcje" panel): a row has a checkbox on the left, a title, the description "+4 kolumny", the badge "6 do ustalenia" and the link "Szczegóły" on the right, which is exactly this pattern. Groups are collapsible with a counter "3/7". The difference: the 13 px checkbox is tiny, and the group counters are gray like the descriptions.

Decision: **we carry over** in bucket A: the checkbox in `#bp-features` as a toggle (`appearance: none`, 26x15 px, thumb through `::before`, enabled color `--m-accent`), the counter of a group with more than 0 enabled in `--m-text` and heavier, the heading of an open group stuck (`position: sticky`) while scrolling. **We do not carry over** the group toggle (Buffer): it needs new DOM and changes the semantics of choices.

### 2.4 Record details side panel

- [Twenty, Tasks with a panel](https://mobbin.com/screens/ededb987-eca2-4c04-b352-545c2b874c02?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): panel header (icon, name, "Created about 2 hours ago"), tabs Home / Timeline / Files, collapsible sections "General" and "System", fields as a grid: icon and label in gray in the left column, value in the right one. A footer with "Options" and "Open" plus keyboard shortcuts.
- [Origin, Transaction](https://mobbin.com/screens/a6bd5cdc-2251-4231-9cd4-c459aa708dfa?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): fields in one card with dividers, label on the left, value on the right with a chevron when it leads further.
- [Unify, Person details](https://mobbin.com/screens/f7fd6d02-9f27-44eb-95d7-1bee6e223df0?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): up / down arrows in the panel header for moving through the list records without closing.
- [Airwallex, Invoice](https://mobbin.com/screens/29229f34-803e-4eb1-9f93-e385d9a42632?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): status as badges next to the title, a copy icon next to the identifier.

Principle: the panel is a record card: a header with the name and the kind, then a label / value grid, long texts below the grid; navigation through neighboring records without closing the panel.

For us: the features panel and the canvas details panel are in the reference page (we do not touch the DOM). The list panel (`product-model-list`, a part outside the reference page) lays out fields as an uppercase heading above the value ("NAME / organizations", "SUMMARY / ..."), which gives a long column with several fields; the identifier has no copy action.

Decision: **we carry over** to bucket C: a label / value grid in `features/list-view/components/details-fields.tsx` (short values in two columns, long ones and tables below at full width), a copy button for the identifier in the header, the shortcuts `J` / `K` (or arrows when focus is on the list) that go to the previous and next row. **We do not carry over** tabs in the panel: our panel has few sections, tabs would hide the relations.

### 2.5 Data table with filters, sorting and a panel

- [Twenty, Companies](https://mobbin.com/screens/b403408e-b983-4cd2-898c-708a2e962ad2?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): active filters as pills "Address: United States ×" above the table, "+ Add filter", sorting in a dropdown menu with a field search; rows of 32 px, counters "Count all 3" under the columns.
- [Navattic, Visitors](https://mobbin.com/screens/ec4931ac-c3ca-46cd-8d07-39ffd02e22a9?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): a filter bar with the pill "Events: Engaged ×", "+ Add filter", "Clear"; the footer "1-6 of 6".
- [Airtable, Projects](https://mobbin.com/screens/094fb0f9-a0ce-4c53-abc4-a9a25c2a4644?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): a multi-select filter with checkboxes and colored status pills in the option list itself.
- [Attio, Companies](https://mobbin.com/screens/3c2d207c-037e-495b-b6c8-50fe3045ed0c?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): a column header menu (sort ascending, descending, hide), single-line rows with an ellipsis.

Principle: an active filter should be visible as a state (different background, the value in the label, a cross), an inactive one should fade into the background; a row is one line of fixed height; the result counter lives next to the filters.

For us (`product-model-list`): four native `select` elements with the labels KIND / STATE / ETAP / KONCEPT and the counter "36 / 36 items". An active filter looks identical to an inactive one. The columns RODZAJ and STAN wrap "System zewnętrzny" onto two lines, so rows have different heights and the screen fits about 20 items. The state is bare text.

Decision: **we carry over** to bucket C: (a) a `select` with a value other than "All" gets an active class (background `--m-accent-bg` or a pastel, bold value) and next to it a "Clear filters" button when anything is active; (b) `white-space: nowrap` plus `text-overflow: ellipsis` with `title` for short columns (name, kind, state, stage), the description may wrap to two lines (`-webkit-line-clamp: 2`); (c) the state as a dot plus a label (see 2.12); (d) a sort indicator in the header, if `sort-rows.ts` is already wired to a header click. **We do not carry over** pills instead of `select` or a condition builder (Calendly): the four fixed filters from the view configuration are enough, and native `select` elements are keyboard accessible for free.

### 2.6 Command palette (Ctrl+K)

- [Vapi, Search pages](https://mobbin.com/screens/593d7acd-2e16-4365-bcd6-02ce52f48f3b?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp) (dark): the groups "Actions", "Recent", "All Pages"; a result = icon, name, a gray note with the section name ("Build"); the footer "↑↓ to navigate, ↵ to select" and the counter "14 results".
- [StackAI, Search](https://mobbin.com/screens/bbcc94bb-f535-4dca-8532-56b135fce5c3?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): a result in two lines (name and description), the kind ("Tab") right-aligned, a footer with the actions "Select / Open / Copy link".
- [Juicebox, Search](https://mobbin.com/screens/84169c57-5cd6-4495-bb71-93d37266f4c4?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): the active result with an accent bar on the left, group headings in uppercase, "Tab to jump sections".
- [Hex, Search](https://mobbin.com/screens/884a0de0-54eb-4fec-a6a1-6746a6fcc0ef?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): the matched fragment highlighted in the title, kind filters as pills under the field.
- [Mintlify, Search](https://mobbin.com/screens/7c7ad31f-9dfe-4be7-83d7-6002fe31d4d0?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): "ESC" as a key in the field, a result with a path breadcrumb under the name.

Principle: one field, results in groups by kind, a result has a name, a kind and a context (breadcrumb), the active row is distinct, the footer teaches the keys; Escape closes and returns focus.

For us: there is no global search. The tool already has the project index in the browser (`entities/project/model/load-actions.ts` builds `buildProjectIndex`) and the query `findEntities(index, text, kind)` in `core/index/queries/find-entities.ts` (used by the CLI `find`) as well as `fold-text.ts` for comparisons without Polish diacritics. Navigation to an entity is already done by `resolveGo` in `features/details/model/resolve-go.ts`.

Decision: **we carry over** as the main item of bucket B. Groups: entities (by kind from the project's kind definitions), views (tabs), projects from the registry, commands (theme, "Show findings", "New project", "Keyboard shortcuts"). The match highlighted, a result counter, a footer with keys. The element is mounted in `Workspace` next to `FindingsPanel`, outside `#bp-viewport` and the other compared containers, rendered only after Ctrl+K / Cmd+K or `/`.

### 2.7 Workspace / project switcher

- [Braintrust, Project menu](https://mobbin.com/screens/bfa1ccd9-b5d6-4159-a207-6db65cb7b350?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): a "Find project" field at the top of the list, the current project with a check mark, a submenu of actions (Edit, Pin, Copy project ID, Delete), "+ Create project" at the bottom below a line.
- [Obvious, Workspace menu](https://mobbin.com/screens/8769cfea-eb2d-4a66-b3da-c7efaeb78ead?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): an account menu with sections separated by lines, "Switch Workspace" as a submenu, "Keyboard Shortcuts" as a menu item.
- [[untitled], Projects](https://mobbin.com/screens/8bcc95c5-66df-47bc-9891-ade7e7898672?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): a window with a search field and "Create new project" as the first item of the list.

Principle: the project list has a filter when there are more than a few; the current one is marked with a check mark; creation goes at the end after a separator; shortcuts and settings are ordinary items of the same menu.

For us: the project menu has the projects, "New project" and the "Theme" section, with the keyboard handling from `ui-theme.md`. There is no filter field and no "Keyboard shortcuts" item.

Decision: **we carry over** to bucket B the items "Search... Ctrl+K" and "Keyboard shortcuts ?" in the project menu (with a key hint on the right) and a filter field shown only with more than 7 projects. The menu sits in the tab bar: we add the items inside the dropdown menu (`project-menu.tsx`), which the test does not read, and the project button stays unchanged.

### 2.8 Project creation modal with a template

- [Frame.io, Create New Project](https://mobbin.com/screens/bc873666-007d-4367-9bca-f9cba55064f2?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): a list of template cards (thumbnail, name, one sentence of description), the selected card with an accent outline; "Blank, Start from scratch" as the first card; a preview and settings on the right.
- [Motion, Create project](https://mobbin.com/screens/eea2e5b7-d3fa-40f6-8c43-858cb9e5f232?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): a template search field, a "Create project from scratch" button next to it, templates in groups with headings.
- [Maze, Create a new maze](https://mobbin.com/screens/583f1e14-e8df-40a3-bcca-9475b14246f4?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): "Start from scratch" as a wide row above the template grid, categories with counters in the left column.
- [Wrike, Create project](https://mobbin.com/screens/ea5fc0aa-217d-4e26-82db-5aae7b0836a7?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): the project name as the first field with focus, the choice of the default view as cards with an icon and one sentence.

Principle: every source option says in one sentence what will be created; the choice of the source and its parameter (which template, which project) are close to each other; the primary button describes the result.

For us (`product-model-new-project`): the fields Name and Directory id (the identifier is derived from the name, `use-new-project-form.ts`), the group "Contents" with three radios without descriptions, the source list appears after a mode is chosen, the buttons Cancel / Create.

Decision: **we carry over** to bucket B: radios as cards (the whole row clickable, a title plus one sentence: "Empty: starter files only, no kinds or views", "From a template: kinds, views and sample entities from the chosen template", "Copy: kinds and views of another project, without entities"), the source field inside the selected card, the identifier as a preview "directory: `projects/<id>`" with a "Change" button instead of a second empty field at the start. **We do not carry over** a gallery with thumbnails: there are only a few templates, and the images would have to be maintained.

### 2.9 Dark mode in canvas tools and data panels

- [Quo, Call flow](https://mobbin.com/screens/e444f1f6-e296-4b8f-a60b-f1618b0ee627?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): three surface levels (background, panel, card), lines barely lighter than the panel, the accent only on transition labels.
- [Vapi, Chat Details](https://mobbin.com/screens/99887a60-dc99-45e3-bfca-ff6788010578?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): a panel with a stack of tiles with a 1 px border, identifiers in mono, a status highlighted with a thin colored frame ("Streaming").
- [Neon, Tables](https://mobbin.com/screens/34783332-c355-4ce4-9047-69af04f9124f?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp) and [Supabase, Schema Visualizer](https://mobbin.com/screens/c85a4e1b-6afe-431f-843f-fa561d034234?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): column types in the dark theme are dimmed, names are bright; the selected list item has a clearly lighter background, not only a frame.
- [Toggl Track, Projects](https://mobbin.com/screens/f3a21e0d-2958-4cab-80cc-c80522e7c65a?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): a table in the dark theme without zebra stripes, 1 px dividers, an uppercase header in a smaller size.

Principle: depth comes from background levels, not from shadows; one accent; selection is a lighter surface plus an outline, because in dark an outline alone gets lost.

For us (`minimal-dark/*`): the tokens already go this way (background `#121211`, panel `#1b1b19`, selection `#2f2e2b`). In the `flows-full-branch` screenshot at 15% the nodes blend into the background, because the border `#2e2d2a` is almost equal to the panel. The selected tree row ("Logowanie") is readable.

Decision: **we carry over** to bucket A: the border of cards and nodes in dark one step lighter (`--m-line` toward `#3a3935`) while keeping 1 px, and the selected node additionally gets the background `--m-surface-selected`. This requires a contrast check (the line carries no text, the requirement is 3:1 for graphical elements against the canvas background).

### 2.10 Canvas controls (zoom, fit, minimap, legend)

- [WRITER, Blueprints](https://mobbin.com/screens/38c59932-46a7-49a6-a7a2-d9ae9759fb65?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): the minimap and the zoom bar in one tile in the bottom left corner: grid, minus, "63%", plus, undo, fit; icons, not words.
- [Asana, Strategy map](https://mobbin.com/screens/964142d0-5d67-4ff1-a9dd-3dca5288099f?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): a group of icons in the bottom right corner in one border with dividers.
- [n8n, Editor](https://mobbin.com/screens/5b9c4929-8739-45e6-9e90-71a37264845f?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): square icon buttons with separate frames, the main action as a large button in the center.
- [Luma, settings menu](https://mobbin.com/screens/0364836a-c410-4447-9cd2-450d4063fe31?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): "Show Minimap" and "Keyboard Shortcuts" as toggles in the menu.

Principle: canvas controls are one compact group with dividers; the percentage readout has a fixed width; the minimap is optional and enabled from the menu.

For us: the bar "- 100% + Reset Fit Arrange" in the bottom left corner, text buttons; in minimal, one card with a thin line.

Decision: **we carry over** to bucket A: `font-variant-numeric: tabular-nums` and a minimum width for the percentage, thin dividers between the buttons (`border-left: 1px solid var(--m-line-soft)`), an even button height. **We do not do** icons instead of words (a change of texts, and the texts are compared 1:1). Minimap: see section 4.

### 2.11 Relations and back-references

- [Tana, document with a Backlinks panel](https://mobbin.com/screens/667840c0-0cf6-4ee7-92b7-af4f52f1c979?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): a collapsible "Backlinks" section, a "Mentioned in" item with the document name, a date and an icon; the empty state of changes as an icon and one sentence.
- [Notion, page settings](https://mobbin.com/screens/5e7e723d-8a09-4a0b-ac77-58cd66bce4e5?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): "Backlinks: Show on hover", that is back-references as a counter next to the title, expanded on demand.
- [Unify, Linked records](https://mobbin.com/screens/f7fd6d02-9f27-44eb-95d7-1bee6e223df0?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): relations as a small table (record, type, source), the empty state "No linked records to show" with an explanation of where relations come from.
- [Twenty, record with relations](https://mobbin.com/screens/ededb987-eca2-4c04-b352-545c2b874c02?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): a "Relations" field with a record chip and a pencil.

Principle: the direction (outgoing / incoming) is the group heading, every item has a kind, the group has a counter; with many items we show a few and "show all"; the empty state says where relations come from.

For us: the list panel has "REFERENCED BY 2" with tiles and the kind on the right (`product-model-list`); the architecture canvas panel has "RELATIONS: Points to / Referenced by" with groups by kind and a counter (`product-model-relations`). This is already the pattern. Weaker spots: the relation label "reference" stands next to the group name in the same gray, the tiles in the classic theme have frames like form fields, and with dozens of references the list has no limit.

Decision: **we carry over** to bucket C (`features/details/components/relations-block.tsx`, `relations-group.tsx`, `features/list-view/hooks/use-list-relations.ts`): one section name for both panels ("Relations" with the subsections "Points to" and "Referenced by"), a limit of 5 items per group with a "Show all (n)" button, an arrow "→" on hovering an item, the empty state "Nothing points here. Relations come from the reference fields in entity files.". In the classic theme, tiles without form frames (background `#f6f6f6`, like the "go to" buttons of the reference page).

### 2.12 Document page with tables and status badges

- [Slite, Knowledge Management](https://mobbin.com/screens/02f1e2bb-d14e-4568-9863-40a08a42c598?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): a row of counter tiles above the table ("0 My outdated docs"), the status in the table as an outlined pill with an icon ("Verified", "Not verified").
- [Gusto, Documents](https://mobbin.com/screens/2a4319d4-c9f9-40df-84ee-3a9023c180bd?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): the status as a colored dot plus a word, the date below in gray.
- [Remote, Templates](https://mobbin.com/screens/40eba2e1-b5b9-411c-89e6-ee3907c646e4?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): the kind as a small uppercase pill in a pastel, the state as a dot "Live".
- [Workable, document with progress](https://mobbin.com/screens/f75adf90-0afa-4ba5-bded-69b762d28fbd?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): four counter tiles (progress, pending, completed, total) above the list.

Principle: kind = pill (a category), state = dot plus a word (a life cycle); summary counters above the content; running text has a limited line width.

For us (`migration-top`): a title, a description, source chips, the card "Kolejność migracji" with a numbered list; every item has a title, a description and a row "Sprawdzenie: ..." in a smaller size. The rows stretch across the full 1100 px width (about 180 characters), and "Sprawdzenie" is only smaller, not set apart.

Decision: **we carry over** to bucket A (under `#bp-migration-layer`, CSS only): `max-width: 72ch` for paragraphs and step descriptions while leaving tables at full width, the "Sprawdzenie" row as a quote with a 2 px left line in `--m-line-strong` and an indent, list numbers in `tabular-nums` in the color `--m-text-3`, status badges in the dot plus word style where the reference page already has a separate status class. **We do not carry over** counter tiles into the migration document (new DOM in a compared container). Dot plus word also goes into the state column of the list (bucket C).

### 2.13 Empty states and validation errors

- [Supabase, Security Advisor](https://mobbin.com/screens/e3ac7f2c-bdd0-42a4-ac13-76fb893fd06d?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): the tabs "Errors 2 / Warnings 7 / Info 8" with a colored flag, a table: issue kind, object, description; a "Rerun linter" button and the link "How are these suggestions generated?".
- [Semrush, Site Audit Issues](https://mobbin.com/screens/0f5eb2f2-aa33-4170-998c-0754c86f0b82?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): the groups Errors / Warnings / Notices with a colored line above the group and a counter, every item is a link to the place and "How to fix".
- [Copy.ai, Workflow with an error](https://mobbin.com/screens/9b4cd410-9651-469d-8983-92019219bd75?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): a node with an error has a red frame and a dot, the panel starts with a red card listing what is missing.
- [Delphi, empty Audience](https://mobbin.com/screens/14f1556c-eba4-427e-aa8d-8bb7c20008c8?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp), [OpenSea, No results](https://mobbin.com/screens/45a834a8-d95b-43fe-8420-7f0660bb528b?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp), [Grain, No data](https://mobbin.com/screens/2566e9b2-62bf-458b-b492-b925b45a6c23?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): an icon, one sentence on what happened, one on what to do, a "Clear filters" button.

Principle: we group issues by level with a counter, each one leads to a place (file, path, entity); an empty result names the cause and gives an action that undoes it.

For us: `widgets/workspace/findings-panel.tsx` shows a flat list: the level as a word, the message, the file and the path; the empty state "No errors or warnings.". The entity list at zero results: to be checked whether there is a message with an action.

Decision: **we carry over** to bucket B: findings in two groups (Errors n, Warnings n) with a colored level marker, the file and the path in mono with a button that copies the path (an agent or a person pastes it into an editor), an item with an entity as a link through `resolveGo`, an empty state with a check mark icon and the sentence "The project loaded with no findings. Run the full validation with `node bin/requil.mjs check <directory>`.". To bucket C: the empty result of the list filters "No items match the selected filters." with a "Clear filters" button. **We do not carry over** red frames on canvas nodes (a DOM change in compared views).

### 2.14 Tree / outline with expanding and a branch filter

- [hilos, Docs](https://mobbin.com/screens/1f2a4f64-13aa-46b5-8769-53a7159c18b5?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): a chevron next to folders, an indent of 12 px per level, kind icons, the counter "Docs 6" next to the title.
- [Fibery, Workspace tree](https://mobbin.com/screens/e8c02f4c-3991-4a96-aaaf-38ed64b1a891?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): a dense tree with chevrons and colored type icons, next to it the "Recent items" results with the breadcrumb "Product Design > Clients".
- [Productboard, Initiatives](https://mobbin.com/screens/ad3122b5-8ffb-4926-95ba-8a08255c325b?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): groups with the counter "(2)", a collapse chevron, "Create initiative" at the end.

Principle: the hierarchy is carried by a chevron and a fixed indent, not only by spacing; a search result shows the path in the tree as a breadcrumb.

For us (`flows-compact-selected`, "Mapa ekranów"): a tree with indents of 10 px per level, without chevrons and lines; the selected branch on a gray background. This is the container `#bp-flow-index` (compared), so the DOM stays.

Decision: **we carry over** to bucket A subtle indent lines, provided the level can be read from a class or an inline style (for example `background-image: linear-gradient` in the color `--m-line-soft` across the indent width); if not, we drop it. The branch filter is covered by the command palette (bucket B): a screen result has a branch breadcrumb and after selection marks it on the map. In the tree view outside the reference page (`product-model-tree`, bucket C), a chevron and a child counter next to the node.

## 3. Implementation plan

Estimate: S up to 30 min, M 30-90 min, L over 90 min. The risk concerns 1:1 conformance with the reference page (`npm run test:parity`) and the overlap check (`--only=overlaps --theme=minimal|minimal-dark`).

### Bucket A: minimal theme only, pure CSS in `requil/src/app/styles/theme-minimal.css`

Everything under `:root[data-bp-theme=minimal]`, the classic theme untouched, so the risk for classic parity is zero. The risk for the overlap check is listed with each item.

| # | Change | Work | Risk | Place |
| --- | --- | --- | --- | --- |
| A1 | A toggle instead of a checkbox in the features panel (`appearance: none`, thumb `::before`, state `:checked`, `:focus-visible`, dark variant) | S | low: the features panel is an overlay, not measured by the layout; check that the row does not grow | `#bp-features input[type=checkbox]` |
| A2 | The counter of a feature group with enabled items stronger, the heading of an open group sticky | S | low | group headings in `#bp-features` |
| A3 | Zoom bar: `tabular-nums`, fixed width of the percentage, dividers between the buttons, equal heights | S | none | canvas controls bar |
| A4 | Migration document: `max-width: 72ch` for text, "Sprawdzenie" as a quote with a left line, numbers in `tabular-nums` | S | low: the document is not a measured layout; the page height may grow, the `migration-*` screenshots need a refresh | `#bp-migration-layer` |
| A5 | Dark: a lighter border of cards and nodes, the selected node with the background `--m-surface-selected` | S | low: 1 px unchanged, only the color | the `[data-bp-scheme=dark]` block |
| A6 | Transition labels on the paths as pills or a `paint-order` stroke in SVG | M | medium: a pill with padding may enlarge the label box; check `overlaps` | edge labels of the flow tree |
| A7 | Indent lines in "Mapa ekranów" | M | low, but it depends on whether the level is in the DOM; without that the item is dropped | `#bp-flow-index` |
| A8 | Status badges as a dot plus a word where the reference page has a status class | S | low | status classes in the reference page |

### Bucket B: shell elements shared by all themes, without DOM changes in compared views

Everything is mounted in `widgets/workspace/workspace.tsx` next to `FindingsPanel` or in the project dropdown menu, outside `#bp-viewport`, `#bp-tabs [data-tab]`, `#bp-features`, `#bp-details`, `#bp-flow-index`, `#bp-node-detail`, `#bp-migration-layer`, `#bp-bar`, and rendered only after it is invoked. Styles go in a new CSS file of the feature, with a variant for the minimal tokens and for the palette of the reference page in classic (as in `ui-theme.md`, "Parts outside the reference page").

| # | Change | Work | Risk | Place |
| --- | --- | --- | --- | --- |
| B1 | Command palette Ctrl+K / Cmd+K / `/`: the groups entities (by kind), views, projects, commands; match highlighting; arrows, Enter, Escape, focus trap; navigation through `resolveGo` and a tab change | L (core part M: entities and views; projects and commands S) | low: nothing renders until it is invoked; the `/` shortcut must not fire in text fields | new `features/command-palette/` (hook `use-command-palette.ts`, a result model on top of `findEntities` and `foldText`), mounted in `Workspace` |
| B2 | Keyboard shortcuts dialog under `?` and from the project menu: the columns General / Canvas / Panels, keys in `kbd` frames | S | none | new component in `widgets/workspace/`, shortcut data as a constant |
| B3 | Project menu: the items "Search... Ctrl+K" and "Keyboard shortcuts ?" with a key hint, a filter field with more than 7 projects | S | low: the menu is not compared, the project button unchanged | `features/project-switcher/components/project-menu.tsx` |
| B4 | "New project" dialog: modes as cards with one sentence of description, the source inside the selected card, the identifier as a preview with "Change" | M | none (the dialog is outside the reference page); keep the keyboard handling and the focus trap from `ui-theme.md` | `new-project-dialog.tsx`, `project-source-field.tsx` |
| B5 | Findings: the groups Errors / Warnings with counters, the file and the path in mono with copying, a link to the entity, a better empty state | M | none | `widgets/workspace/findings-panel.tsx` |

### Bucket C: parts outside the reference page (list, editor, relations), both themes

| # | Change | Work | Risk | Place |
| --- | --- | --- | --- | --- |
| C1 | The active list filter highlighted, a "Clear filters" button, an empty filter result with the same action | S | none | `list-toolbar.tsx`, `list-select.tsx`, `list-table.tsx`, `list-view.css` |
| C2 | Single-line list rows for short columns (`nowrap`, ellipsis, `title`), the description up to two lines | S | low: the `product-model-list` screenshots need a refresh | `list-view.css` |
| C3 | The state as a dot plus a word in the table and in the panel | S | none | `field-value.tsx` or `display-value.ts` plus CSS |
| C4 | List details panel: a label / value grid for short fields, copying the identifier, going to the previous / next row | M | low: the panel has a limit of 48% of the width at 1000x700, the grid must collapse to one column below about 360 px | `details-fields.tsx`, `list-details.tsx`, `use-list-details.ts` |
| C5 | Relations: a shared section name, a limit of 5 with "Show all (n)", an arrow on hover, an empty state with an explanation | M | medium for the canvas panel, if `relations-block.tsx` renders in `#bp-details` that is compared with the reference page; then limit it to the list and the views outside the reference page | `features/details/components/relations-*.tsx`, `details-relations.css`, `use-list-relations.ts` |
| C6 | Tree view outside the reference page: a chevron and a child counter next to the node | S | none | `features/tree-view/` |
| C7 | A sort indicator in the list column header | S | none, if sorting already works on click | `list-table.tsx`, `sort-rows.ts` |

## 4. What we deliberately do not do

- **DOM changes in compared containers** (`#bp-viewport`, `#bp-features`, `#bp-details`, `#bp-flow-index`, `#bp-node-detail`, `#bp-migration-layer`, `#bp-bar`, tabs): a badge legend on the canvas, collapsing card fields, red error frames on nodes, counter tiles in the migration document, icons instead of words in the zoom bar. Each of them breaks 1:1 or the texts compared with the reference page.
- **Minimaps**: it requires a second render of the canvas or a canvas element, a new element on the canvas and performance management with more than 100 nodes. A high cost (L), a small gain while "Fit" works. Come back when a project with 100+ cards appears.
- **Brand looks**: gradients, empty state illustrations, colored type icons (Fibery, Expensify), purple primary buttons. The minimal theme has one accent reserved for elements brought in by a switch, and it stays that way.
- **Tabs in details panels** (Twenty, Unify): our panels are short, tabs would hide the relations and "Do ustalenia".
- **A filter builder with conditions** (Calendly, Hex) and pills instead of `select`: the four fixed filters from the view configuration are enough, native `select` gives accessibility.
- **A template gallery with thumbnails** (Coda, Canva, Dovetail): there are only a few templates, the thumbnails would have to be generated and maintained.
- **AI assistant panels on the canvas** (Miro, Higgsfield, AirOps): the agent works on the project files, not in the UI.
- **Web fonts**: system fonts stay (`ui-theme.md`).

## 5. Mobbin access notices

Each of the 15 `search_screens` calls in `deep` mode returned an `ai_usage_notice` field with the same content (only the `credits_used` counter changed: from 860 to 935). The call in `standard` mode (shortcuts dialog) returned no notice. The content verbatim:

---

**Your Mobbin AI usage is high this month**

Usage is unlimited during beta. If your usage stays at this level, you may need to purchase more credits once limits take effect. [View usage and plan options](https://mobbin.com/settings/billing-and-usage?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp)

---

No call was rejected (no limit, plan or credit errors).

## 6. What was implemented (stage 2, 2026-12-03)

The scope was approved by the coordinator. Deferred without changes: A6, A7, C5, C6, the minimap.

| Item | Pattern from Mobbin | Implementation |
| --- | --- | --- |
| A1, A2 | Braintrust, Retool (toggle on the left, groups with a heading) | the checkboxes of the features panel look like a toggle; the heading of an open group is sticky; the counter of a group with an enabled switch is bold (`theme-minimal.css`) |
| A3 | WRITER, Asana (compact group of controls) | a percentage of fixed width, a divider before "Reset" |
| A4 | Slite, Gusto (readable document) | step text up to 72 characters, "Sprawdzenie" as an indent with a line |
| A5 | Quo, Neon (layers in dark) | `--m-line` `#383733`, the selected node with a background |
| A8, C3 | Gusto, Remote (dot plus word) | migration badges, the state column and the state in the list details |
| C1 | Twenty, Navattic, Delphi (visible filter, clearing) | a highlighted active filter, "Clear filters" in the bar and in the empty result |
| C2 | Attio, Twenty (single-line row) | short columns in one line with `title`, wide ones up to two lines |
| C7 | Attio (header menu) | "↕" on hovering a header without sorting (the direction arrow was already there) |
| C4 | Twenty, Origin, Unify | a label / value grid for short fields, "Copy address" (`kind/id`), arrows and `J` / `K` to neighboring items |
| B1 | Vapi, StackAI, Juicebox, Hex | the palette `Ctrl+K` / `/`: entities from the index, views, projects, commands; groups with counters, match highlighting, a footer with keys |
| B2 | Subframe, Fabric, Mercury | the shortcuts dialog under `?` |
| B3 | Braintrust, Obvious | "Search…" and "Keyboard shortcuts" in the project menu, a filter with at least 8 projects |
| B5 | Supabase Advisor, Semrush | findings with error and warning counters, groups, "Copy path", "Show kind/id" |
| B4 | Frame.io, Maze | new project modes as cards with a description, the source choice inside the card |

Description of the behavior: `docs/specs/ui-theme.md` (the sections "What changes compared to classic", "Parts outside the reference page", "Shell: command palette and shortcuts"). Screenshots: `docs/parity/{tool,minimal,minimal-dark}/product-model-{palette,shortcuts,findings,list-empty}.png`.
