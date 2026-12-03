# Endpoint (`endpoint`, 5)

A backend endpoint. The contract between a screen and the data behind it.

File: `entities/endpoint/<id>.md`. Id: the file name, repeated in the `id` field.
Summary in the index (summary): `{method} {path}: {summary}` or `{method} {path}`.

## Fields

- `method`: enum: GET, POST, PUT, PATCH, DELETE; required
- `path`: string; required
- `summary`: text
- `feature`: ref -> feature. Feature this endpoint belongs to.
- `tables`: list: object. Tables this endpoint reads or writes.
- `tables[].table`: ref -> table; required
- `tables[].access`: enum: read, write
- `notes`: list: string

## Content sections

- `## Notes` -> `notes` (“- ” items)

## Example (`entities/endpoint/get-me.md`)

````markdown
---
id: get-me
method: GET
path: /me
summary: Returns the signed-in user.
state: built
evidence:
  - { file: api/src/users/me.controller.ts, endpoint: GET /me }
feature: sign-in
tables:
  - { table: sessions, access: read }
  - { table: users, access: read }
---
````
