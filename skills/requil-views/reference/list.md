# The `list` view in short

Full description: `docs/specs/views/list.md`. Schema: `src/core/views/list-view.schema.ts`.

```yaml
id: catalog
name: Catalog
type: list
kinds: [module, service]
title: ["{name}", "{id}"]
subtitle: "{summary}"
columns:
  - { label: Name, template: ["{name}", "{id}"] }
  - { label: Kind, source: kind }
  - { label: Stage, field: stage }
filters:
  - { field: stage, label: Stage }
sort: { column: 0, dir: asc }
```

| Key | Meaning |
| --- | --- |
| `kinds` | required: the kinds in the table (row order: kinds, then `_order.yaml`) |
| `columns` | `label` and one source: `source: id | kind`, `field: <path>` (the label of an `enum`, the title of a `ref`), `template`; options `mono`, `wide` |
| `title`, `subtitle` | templates of the heading and of the paragraph in the details panel (also the labels of `ref` options in the form) |
| `filters` | `{ field, label }`; the options are the values that occur in the entities |
| `sort` | `{ column, dir: asc | desc }` |
| `stateFilter`, `editable`, `common`, `labels`, `detailsWidth` | the `state` filter, the edit button, names of the shared fields, texts, panel width |

The view shows the effective state (without the entities turned off by conditions) and an edit form for simple fields and sections. Working examples: `requil-new-project/examples/starter/views/catalog.yaml`, `templates/projects/product/views/catalog.yaml`.
