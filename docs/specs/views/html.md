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

The "+" button in the tab bar opens the menu of types: Board (`graph`), Tree (`tree`), List (`list`), Document (`doc`), HTML page (`html`). After a type is picked, the dialog asks for the name and, depending on the type, for the entity kinds or the source entity. The server writes `views/<id>.yaml` with a starter configuration (`src/core/views/starter-view.ts`) and adds the view to `views` in `project.yaml`:

- `graph`: a `list` card for every picked kind, the kind color, edges from lists of objects with a `ref` field to the picked kinds, the layout `mode: kinds`.
- `tree`: a hierarchy along `ref` fields with `parent: true`; the type is unavailable when no kind has such a field.
- `list`: the columns name, kind, state, summary.
- `doc`: a heading, a description and a section for every list of texts of the source entity; the type is unavailable in a project without entities.
- `html`: a starter page with instructions in a comment.

A right click on a tab (also Shift+F10 and the menu key; F2 renames) opens the menu: Rename, Duplicate, Move left, Move right, Copy file path, Delete (with confirmation by a second click). Renaming writes the `name` key through the Document API of the `yaml` library, so the comments and the key order in the view file stay. A duplicate copies the view file, the HTML page and the saved board layout.

API: `POST /api/projects/<id>/views` (a new view), `PUT /api/projects/<id>/views` (order), `PATCH`, `POST` (duplicate) and `DELETE` on `/api/projects/<id>/views/<view>`.
