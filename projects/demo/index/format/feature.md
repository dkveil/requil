# Feature (`feature`, 3)

A named piece of product scope. Screens, endpoints and tables point at the feature they belong to.

Plik: `entities/feature/<id>.md`. Id: nazwa pliku, powtórzona w polu `id`.
Opis w spisie (summary): `{name}: {summary}` albo `{name}`.

## Pola

- `name`: string; wymagane
- `summary`: text
- `stage`: ref -> stage. Stage in which the feature ships.
- `notes`: lista: string

## Sekcje treści

- `## Notes` -> `notes` (punkty „- ”)

## Przykład (`entities/feature/sign-in.md`)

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
