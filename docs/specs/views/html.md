# The `html` view (free-form page)

A tab with arbitrary HTML content. It is for documentation and pages that cannot be assembled from data: an agent writes an HTML file, the app shows it. Code: `requil/src/features/html-view/`.

## Files

```yaml
# views/notes.yaml
id: notes
name: Notes
type: html
```

The content lives next to it, in `views/notes.html` (or in the file named by the `file` key, a path relative to the project directory). The loader attaches it to the view definition as the `html` field; the rule works for every view type, so a plugin can use it too.

## Behavior

- The page runs in an `iframe` with `sandbox="allow-scripts"`: the scripts and styles of the page work, but the page has no access to the app or to its origin.
- The app adds a base stylesheet (font, margins, tables) and the theme colors as CSS variables: `--bp-bg`, `--bp-surface`, `--bp-text`, `--bp-muted`, `--bp-line`, `--bp-accent`. A page without its own styles looks like the rest of the app, in the dark theme too.
- A link to an entity: `<a data-entity="kind/id">text</a>`. A click leads to the first view that shows this kind (the same `navigate` as in the other views).
- An empty or missing HTML file gives a message with the name of the file to fill in.

## Tabs: adding and the menu

The "+" button in the tab bar opens the menu of types: Board (`graph`), Tree (`tree`), List (`list`), Document (`doc`), HTML page (`html`). After a type is picked, the dialog asks for the name, depending on the type for the entity kinds or the source entity, and for an optional group (an existing group from the list or a new name; it becomes `tabGroup` in the new file, right after `type`). The server writes `views/<id>.yaml` with a starter configuration (`src/core/views/starter-view.ts`) and adds the view to `views` in `project.yaml`:

- `graph`: a `list` card for every picked kind, the kind color, edges from lists of objects with a `ref` field to the picked kinds, the layout `mode: kinds`.
- `tree`: a hierarchy along `ref` fields with `parent: true`; the type is unavailable when no kind has such a field.
- `list`: the columns name, kind, state, summary.
- `doc`: a heading, a description and a section for every list of texts of the source entity; the type is unavailable in a project without entities.
- `html`: a starter page with instructions in a comment.

A right click on a tab (also Shift+F10 and the menu key; F2 renames) opens the menu: Rename, Duplicate, Move to group, Move left, Move right, Copy file path, Delete (with confirmation by a second click). "Move to group" unfolds in place (click, Enter or the right arrow) and lists the other existing groups, "New group…" (a name dialog) and, for a grouped view, "Remove from group". Renaming and the group change edit only the `name` and `tabGroup` lines of the view file (located through the Document API of the `yaml` library), so every other byte, the comments and the key order stay; a new `tabGroup` line goes right after `type`. A duplicate copies the view file, the HTML page and the saved board layout.

## Tab groups

Views with the same `tabGroup` (a view file field, see [format.md](../format.md)) share one tab in the bar. The tab order still follows `views` in `project.yaml`; a group tab stands where its first member is and lists its members in that order. Without any `tabGroup` in the project the bar is exactly as before.

- The group tab shows a folder icon, the group name and a chevron. A click (or the down arrow) opens a menu with its views: the name and the view type as a quiet hint; the arrows, Home, End and Enter work as in every menu. When the active view is in the group, the group tab is the selected tab and reads `Group: View name`.
- A right click on a view in that menu opens the same view menu as a tab. A right click on the group tab (also Shift+F10 and the menu key; F2 renames) offers "Rename group…" (renames `tabGroup` in every member) and "Ungroup" (removes the field from every member).
- The command palette lists the views in bar order, with the group name as the description.

API: `POST /api/projects/<id>/views` (a new view, optional `tabGroup`), `PUT /api/projects/<id>/views` (order), `PATCH /api/projects/<id>/views` with `{ tabGroup, to }` (rename a group, or ungroup with `to: null`: every member is read and edited in memory first and written only when all edits succeeded; 404 for an unknown group), `PATCH` with `{ name?, tabGroup? }` (`tabGroup: null` removes the field), `POST` (duplicate) and `DELETE` on `/api/projects/<id>/views/<view>`. An invalid group name is refused with 400 and nothing is written. Every successful write refreshes the agent index.
