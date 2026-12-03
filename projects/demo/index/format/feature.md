# Feature (`feature`, 3)

A named piece of product scope. Screens, endpoints and tables point at the feature they belong to.

File: `entities/feature/<id>.md`. Id: the file name, repeated in the `id` field.
Summary in the index (summary): `{name}: {summary}` or `{name}`.

## Fields

- `name`: string; required
- `summary`: text
- `stage`: ref -> stage. Stage in which the feature ships.
- `notes`: list: string

## Content sections

- `## Notes` -> `notes` (“- ” items)

## Example (`entities/feature/sign-in.md`)

````markdown
---
id: sign-in
name: Sign in
summary: E-mail and password sign in with a server-side session.
state: built
evidence:
  - { file: api/src/sessions/sessions.controller.ts }
stage: sign-in-stage
---
````
