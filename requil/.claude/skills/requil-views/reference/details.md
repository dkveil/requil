# `details.yaml` in short

Full description: `docs/specs/details.md`. Schema: `src/core/views/details-config.schema.ts` (the list of block types is in `DetailsBlockSchema`; when the document and the schema differ, the schema wins). A large example: `projects/reference-project/details.yaml`.

## Top-level keys

| Key | Meaning |
| --- | --- |
| `kinds` | `kind -> { title, subtitle, close, blocks }` |
| `links` | `kind -> { view, attribute (data-...), label, hidden }`: a button in the details panel leads to the entity in a view |
| `close`, `hidden`, `scalarsTitle` | panel texts |
| `switches`, `openQuestions` | texts of the switches panel and of the open questions |

`title`, `subtitle` and the block texts are templates evaluated on the entity. Variables: `{$id}`, `{$kind}`, `{$cost}` (the cost of a switch).

## Blocks (`kinds.<kind>.blocks`)

| `type` | Keys |
| --- | --- |
| `text` | `text`, `title`, `tag` (`p`/`div`), `className`, `hideEmpty` |
| `list` | `field`, `title`, `item: { bold, text }`, `className`, `hideEmpty` |
| `sections` | the prose sections from the kind definition |
| `scalars` | `title`, `exclude`: simple fields |
| `impact` | `groups`: the impact of a switch (only for the kind of the switches) |
| `backrefs` | `kind`, `field`, `title`, `blocks` (`text`, `list`): the entities that point to this entity |
| `links` | `title`, `sources: [{ field, kind, mode: details | go, text }]` |
| `relations` | `title`, `limit` (12), `mentions` (true): outgoing and incoming references from the index; the texts are in the top-level key `relations` |

Classes (`className`) without the `bp-` prefix. A kind without an entry in `kinds` gets the default layout.
