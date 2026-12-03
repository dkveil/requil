# Endpoint (`endpoint`, 5)

A backend endpoint. The contract between a screen and the data behind it.

Plik: `entities/endpoint/<id>.md`. Id: nazwa pliku, powtórzona w polu `id`.
Opis w spisie (summary): `{method} {path}: {summary}` albo `{method} {path}`.

## Pola

- `method`: enum: GET, POST, PUT, PATCH, DELETE; wymagane
- `path`: string; wymagane
- `summary`: text
- `feature`: ref -> feature. Feature this endpoint belongs to.
- `tables`: lista: obiekt. Tables this endpoint reads or writes.
- `tables[].table`: ref -> table; wymagane
- `tables[].access`: enum: read, write
- `notes`: lista: string

## Sekcje treści

- `## Notes` -> `notes` (punkty „- ”)

## Przykład (`entities/endpoint/get-me.md`)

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
