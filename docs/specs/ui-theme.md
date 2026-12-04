# Look: the classic and the minimal theme

The tool has two themes, and the minimal theme has a light and a dark variant. All of them render the same DOM and the same texts, they differ only in the stylesheet.

- **classic** (default): the style of the reference page 1:1 (`src/app/styles/classic.css`, we do not change it). It is guarded by `npm run test:parity`.
- **minimal**: the overlay `src/app/styles/theme-minimal.css`. All rules are under the attribute `data-bp-theme="minimal"` on `<html>`, so none of them applies in the classic theme. The variant is picked by a second attribute, `data-bp-scheme="light"` or `"dark"`: the dark variant is only other values of the same tokens (the block `:root[data-bp-theme=minimal][data-bp-scheme=dark]`). The classic theme has no dark mode and does not get the `data-bp-scheme` attribute.

## Switching

- The project menu (the button with the project name in the tab bar), the "Theme" row: one segmented control (`role=radiogroup`, the left and right arrows move and pick) with `Classic`, a sun (minimal light), a moon (minimal dark) and a monitor (minimal, follow system), each with `title` and `aria-label`. The last one reads `prefers-color-scheme` and switches the variant on the fly when the system changes its mode.
- The choice is saved in the browser's `localStorage` (key `blueprint.theme`). It is a preference of the viewer, not project content: it does not go to `projects/*/ui/`.
- The URL parameter `?theme=minimal`, `?theme=minimal-dark`, `?theme=minimal-system` or `?theme=classic` takes precedence over the saved preference and is applied before the first render (`src/app/main.tsx`). A choice in the menu removes the parameter from the URL.
- Code: `src/shared/lib/theme/` (`resolveInitialTheme`, `applyTheme`, `setTheme`, the hook `useTheme`).
- Tests: `node tests/parity/run.mjs --theme=minimal|minimal-dark ...` and `node tests/parity/screenshots.mjs --theme=minimal|minimal-dark` open the tool with this parameter. The screenshots go to `docs/parity/minimal/` and `docs/parity/minimal-dark/`.

## Reference mode

The classic theme is also the reference mode: the 1:1 reproduction of the reference page that `tests/parity` compares (DOM content, geometry and clicks). Code asks for it with one hook, `useReferenceMode()` from `src/shared/lib/theme` (true when the theme is `classic`), never by comparing theme names.

- What the classic theme keeps: the DOM of the tree view, the screen map and the features panel exactly as on the reference page. A click in the screen map filters the diagram to the subtree (view state `focus`), the card mode offers `auto`, and the legends stay inside the screen map (the legend island appears only when the project has concepts).
- What the other themes change ([views/tree.md](views/tree.md), section "Outside reference mode"): a click in the screen map focuses the entry (smooth zoom to its subtree, the rest dimmed, view state `spotlight`) instead of filtering; every entry has an eye button that hides its subtree from the diagram (view state `hidden`); the `auto` card mode is not offered (a saved `auto` is read as `compact`); the legend is a collapsible island in the bottom right corner, and the features panel and the node panel above it end where the island begins.
- Both modes: the closed features button `#bp-features-toggle` is a drag handle that shares its position with the features panel (the panel opens where the button was dropped and the other way round, both kept inside the viewport); a plain click still opens the panel. Until it is dragged, the DOM and geometry are those of the reference page; in reference mode the button gets no `data-bp-drag-handle` attribute.

## Direction of the minimal theme

Less noise, the same information. Nothing is hidden, no text is changed, no images or fonts from the network (system fonts as in the classic theme).

### Tokens (CSS variables at the top of `theme-minimal.css`)

| Group | Tokens | Values |
| --- | --- | --- |
| Surfaces | `--m-bg`, `--m-surface`, `--m-surface-hover`, `--m-surface-selected` | warm white of the canvas `#f7f7f5`, panels `#fff`, hover `#f4f4f1`, selection `#ecebe7` |
| Lines | `--m-line`, `--m-line-soft`, `--m-line-strong` | borders `#e6e5e1`, dividers inside panels `#efeeeb`, hover `#cfcdc7` |
| Text | `--m-text`, `--m-text-2`, `--m-text-3` | `#1c1c1a` (17:1), `#45443f` (9.8:1), `#67665f` (5.8:1 on white, 5.0:1 on the selection): every level meets WCAG AA |
| Accent | `--m-accent`, `--m-accent-soft`, `--m-accent-bg`, `--m-accent-line` | one violet only for elements brought in by a switch: `#6d3fd6` (6.3:1), removed `#7e5fd0` (4.7:1), highlight background `#f4f1fd` |
| States and statuses | `--m-amber-*`, `--m-green-*`, `--m-blue-*`, `--m-red-*` | faded pastels with dark text (every pair at least 4.9:1): open questions and decisions, migration and the state "built", the state "planned", errors |
| Typography | `--m-fs-micro`, `--m-fs-meta`, `--m-fs-small`, `--m-fs-body`, `--m-fs-title`, `--m-fs-page` | one scale 10 / 11 / 12 / 13 / 15 / 20 px instead of the dozen or so sizes of the reference page (9, 9.5, 10, 10.5, 11, 11.5, 12, 12.5, 13, 14, 15, 16, 20) |
| Spacing and shape | `--m-space-1..4`, `--m-radius-sm`, `--m-radius`, `--m-radius-lg` | 4 / 8 / 12 / 16 px, radii 4 / 6 / 8 px |
| Focus | `--m-focus` | a 2 px dark outline on every clickable element (`:focus-visible`) |

The colors of apps and systems (`--app` from the project data) stay unchanged, because they carry information (bands, chips, headers of external cards, effects).

### What changes compared to classic

- Canvas: background `#f7f7f5`, grid dots barely visible; more distinct only while panning the canvas or dragging a card.
- Flat surfaces: no shadows under screens and main screens (a thinner top bar instead of the shadow), thinner node borders (1 px, main screen 1.5 px), node selection as an outline with a gap.
- Edges and connecting lines lighter (`--m-edge`), highlighted ones dark.
- The panels (features, details, screen map, node panel, findings, menu) have the same radii, lines and hierarchy: a 15 px title or a 13 px bold one, section headings 10 px in uppercase in the color `--m-text-3`, content 12-13 px.
- The navigation buttons in the panels ("to", "from", references, database changes) are flat tiles on the `--m-surface-hover` background instead of frames; the PK/FK/UQ badges have no frames, on a background.
- Every clickable element has a `:hover` state (background or line) and a `:focus-visible` state (2 px outline).
- Features panel: the checkboxes of the switches look like a toggle (track 26x15 px, knob `--m-switch-knob`, enabled in `--m-accent`); it is still an `input type=checkbox`, so the DOM and the keyboard are unchanged. The header of an open group sticks to the top while scrolling, and the counter of a group with at least one enabled switch is dark and bold. The panel never scrolls sideways: its header and summary stay in place, only the list scrolls vertically, and the options of a choice wrap when they do not fit. Group headers are quiet uppercase labels with the counter and the chevron on the right, without separator lines. Every row starts at the same left edge: the name on the left, the toggle at the right edge (in the column of the group chevrons), the cost and the open questions badge (an amber dot with muted text) on one line below. The options of a choice are plain text chips (the active one filled with `--m-surface-selected`). The details button is a chevron in that same right column (under the toggle in a switch row, in the top right corner of a choice row; beside the toggle only when a switch row has a single line) that shows on hover, on keyboard focus and while the details are open (its accessible name is unchanged). The hover highlight is an inset rounded row. The summary is flat text with a top hairline: open questions and the copy action on the first line, the balance below.
- Closed panel buttons (`#bp-features-toggle`, `#bp-sidebar-toggle`, the collapsed `#bp-flow-index-toggle`): one island look, 34 px high, the large radius, the panel shadow, the name in 13 px medium and the count as a quiet tabular number in `--m-text-3` (hidden when empty); the cursor is a pointer at rest and a grabbing hand only while dragging.
- Screen map rows (outside reference mode): inset rounded rows like the features panel, the focused entry filled with `--m-surface-selected`, its descendants in `--m-text`, the other entries in `--m-text-3`, hidden entries muted further. The eye button is a 14 px line icon (`Icon` from `src/shared/components`). The dimmed part of the diagram has the opacity `--m-dim-opacity` (0.28 light, 0.3 dark) with a 180 ms transition, slightly brighter on hover (`--m-dim-hover-opacity`).
- Zoom bar (outside reference mode in every theme, so in both minimal variants): icon buttons of 28 px instead of the texts `-`, `+`, `Reset`, `Fit` (minus, plus, a counter-clockwise arrow for "reset to 100% and origin", a frame for "fit"), with the same ids and `title` and an `aria-label`; the icons are `--m-text-3` and `--m-text` on hover. The percentage is 48 px wide in fixed-width digits, so the bar does not move while zooming; a thin divider stays between "+" and the reset button. In reference mode the bar keeps its texts.
- Menus: inset rounded rows (4 px around the list), leading icons in `--m-text-3` that turn `--m-text` on hover and focus.
- Migration document: paragraphs and step descriptions up to 72 characters wide, step numbers in `--m-text-3`, the "Sprawdzenie" row as an indent with a green line on the left. The status badges (`.bp-badge`) are a dot in the status color and a word, with no background.
- Dark mode: the lines (`--m-line`) one step lighter (`#383733`), so that cards and nodes do not get lost against the background; a selected node gets the `--m-surface-selected` background in addition to the outline.
- `prefers-reduced-motion: reduce` turns off transitions and animations (in both themes, `shell.css`).

### App colors (`--app`)

The classic stylesheet mixes the app color with white (`color-mix(... var(--app) 8%, #fff)`), which would give light blotches on a dark background. The minimal theme recomputes these mixes with tokens: the background and the lines are `--app` mixed with `--m-app-base` (white in light, the surface `#1b1b19` in dark), the text is `--app` mixed with `--m-app-ink` (black in light, white in dark, so dark app colors get lighter). The proportions are tokens too (`--m-app-bg-mix`, `--m-app-band-mix`, `--m-app-line-mix`, `--m-app-text-mix`, `--m-app-solid-mix`). This applies to the cards of external systems, nodes and steps outside our app, bands, app chips, effects, top bars and edges crossing between apps. The app dots have their color from the data in an inline style, so in the dark variant they get a thin light ring (`--m-dot-ring`), so that the color of "our" app (almost black) is visible.

### Dark mode

| Group | Dark values |
| --- | --- |
| Surfaces | background `#121211`, panels `#1b1b19`, hover `#242421`, selection `#2f2e2b` |
| Lines, grid, edges | `#383733` / `#252422` / `#4a4944`, grid dots `#2b2a27` (while panning `#4d4c46`), SVG edges `#77766e` |
| Text | `#ecebe6` (14.5:1), `#c8c7c0` (10:1), `#a09f97` (6.5:1 on a panel, 5.1:1 on the selection): AA at every level |
| Switch accent | `#b49cff` (7.5:1), removed `#a08ad8` (5.9:1), highlight background `#2a2440` |
| Open questions, decisions | background `#352a10`, text `#f2c96f` (the "Do ustalenia" cards, badges, the decision card) |
| Recommendation, "built", migration | background `#1b2f1f`, text `#97d6a1` |
| Errors | background `#3b1d1e`, text `#f4a7a7` |
| "menu" nodes | inverted: a light tile `#d9d8d1` with dark text, so that they stay distinguishable from ordinary screens |
| Primary buttons | light (`--m-text`) with dark text |

`color-scheme: dark` switches the native controls (checkboxes, dropdowns, scrollbars). The screen mockups from the project's plugin (`.bp-screen`) stay a light "paper", slightly dimmed with a filter (`--m-mockup-filter`); the plugin CSS in the project directory is not changed.

### Geometry

The layouts of the board and the tree measure the DOM. The theme changes card heights only downward or by fractions of a pixel (table cards: 11 px instead of 11.5 px at the same row height), which is why nothing starts to overlap. The check: `node tests/parity/run.mjs --only=overlaps --theme=minimal` and `--theme=minimal-dark` (0 overlaps). Dark mode changes no measure.

## Parts outside the reference page (both themes)

The list view, the edit form, the project switcher, the "New project" dialog, the findings list and the view error messages have no counterpart in the reference page. In the classic theme they use the palette and measures of the reference page, in the minimal one the theme tokens.

- Keyboard: the project menu opens with focus on the current project, the arrows, Home and End move through the items, Escape closes it and returns focus to the project button, Tab closes the menu. The "New project" dialog closes with Escape, keeps focus inside itself (Tab, Shift+Tab) and returns it to the project button. The findings list closes with Escape. The list rows are reachable with Tab, Enter and Space select.
- Empty and error states: empty list, no selection, no findings, load error, view configuration error (the heading in red when the message has the role `alert`).
- A 1000x700 window: the details panel of the list takes at most 48% of the width, the list toolbar wraps, the menu and the dialog fit with a 16 px margin.
- List: a filter with a value other than "All" is highlighted (label and field in the accent color); when any filter or search text is active, "Clear filters" appears in the bar, and an empty result has the same button under the message. Short columns fit on one line (ellipsis, full content in `title`), wide columns (`wide`) on up to two lines. The state column (the `common.state` field) and the state in the details header are a dot in the state color and a word. The header of a column without sorting shows "↕" on hover.
- List details: short values (up to 60 characters, no newlines, not `text`) in a label / value grid, long ones, lists and tables below it as before. Under the title: "Copy address" (copies `kind/id`) and arrows to the previous and next item of the visible list.
- New project: the modes "Empty", "From a template", "Copy kinds and views of another project", "From a repository" as cards with one sentence of description; the source picker (or the repository URL field) appears inside the selected card, and the repository mode hides the name and id fields.
- Repository ([repository.md](repository.md)): a "Repository" section in the project menu, a quiet badge on the project button and a notice at the bottom right, all rendered only for a project inside a git repository.
- Findings: the counters "Errors" and "Warnings" at the top, then groups by level. An item with a file has "Copy path", an item with `kind` and `id` has "Show kind/id" (a jump to the view with the entity). The empty state suggests the `check` command.

## Shell: command palette and shortcuts (both themes)

The new shell windows are mounted with a portal into `body`, outside the containers compared with the reference page, and do not exist in the DOM until the user invokes them. The state "which window is open" is kept by `src/features/shortcuts/model/shell-overlays.ts` (one window at a time: palette, shortcuts, findings, new project).

- **Palette** (`src/features/command-palette/`): `Ctrl+K` / `⌘K` (also from a text field; it toggles) or `/` outside a text field. Without a query it shows views, projects and commands; with a query it also shows entities from the project index (`findEntities`, up to 40 results) grouped by kind. Every group has a counter, and a result has a title with the match highlighted, a description and a note (kind, "matched: field", state). The arrows change the result, Enter opens it, Escape closes; focus returns to the element from before opening. Picking an entity calls `navigate` (the view that shows the kind; for a switch also the details panel).
- **Shortcuts** (`?` outside a text field, the project menu, the palette): a window with the list in columns; the list is in `src/features/shortcuts/constants/shortcut-groups.ts`.
- Global shortcuts do not work in text fields (except `Ctrl+K`), with a modal window or the project menu open, and they do not take the canvas keys (`+`, `=`, `-`, `0`). `J` / `K` work only in the list view.
- The project menu (about 300 px wide): the current project on top (name and its description on one muted, truncated line), the other projects as one line rows (the description in `title`) and "New project…"; with at least 8 projects a filter field appears above the other projects. Then the "Repository" section when there is one, a compact section with "Search…" (key hint), "Findings" (the count) and "Keyboard shortcuts" (key hint), each with a leading icon, and the "Theme" row.
