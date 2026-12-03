# Table (`table`, 3)

A database table.

File: `entities/table/<id>.md`. Id: the file name, repeated in the `id` field.
Summary in the index (summary): `{name}: {summary}` or `{name}`.

## Fields

- `name`: string; required
- `summary`: text
- `feature`: ref -> feature. Feature this table belongs to.
- `fields`: list: object; item key: name. Columns in display order.
- `fields[].name`: string; required
- `fields[].type`: string
- `fields[].pk`: boolean
- `fields[].fk`: ref -> table. Table this foreign key points at.
- `fields[].note`: string
- `notes`: list: string

## Content sections

- `## Notes` -> `notes` (“- ” items)

## Example (`entities/table/sessions.md`)

````markdown
---
id: sessions
name: sessions
summary: Server-side sessions.
state: built
evidence:
  - { file: api/db/migrations/002_sessions.sql }
feature: sign-in
fields:
  - { name: id, type: uuid, pk: true }
  - { name: user_id, type: uuid, fk: users }
  - { name: expires_at, type: timestamptz }
---
````
