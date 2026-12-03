# Screen (`screen`, 4)

A frontend screen or page.

Plik: `entities/screen/<id>.md`. Id: nazwa pliku, powtórzona w polu `id`.
Opis w spisie (summary): `{name}: {summary}` albo `{name}`.

## Pola

- `name`: string; wymagane
- `summary`: text
- `route`: string. Frontend route, for example /login.
- `feature`: ref -> feature. Feature this screen belongs to.
- `calls`: lista: obiekt. Endpoints this screen calls.
- `calls[].endpoint`: ref -> endpoint; wymagane
- `calls[].note`: string
- `notes`: lista: string

## Sekcje treści

- `## Notes` -> `notes` (punkty „- ”)

## Przykład (`entities/screen/login.md`)

````markdown
---
id: login
name: Login
summary: E-mail and password form.
route: /login
state: built
evidence:
  - { file: web/src/pages/login.tsx }
feature: sign-in
calls:
  - { endpoint: post-sessions }
---
````
