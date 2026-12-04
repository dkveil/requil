# Screen (`screen`, 4)

A frontend screen or page.

File: `entities/screen/<id>.md`. Id: the file name, repeated in the `id` field.
Summary in the index (summary): `{name}: {summary}` or `{name}`.

## Fields

- `name`: string; required
- `summary`: text
- `route`: string. Frontend route, for example /login.
- `figma`: url. Link to the design frame of the screen.
- `feature`: ref -> feature. Feature this screen belongs to.
- `calls`: list: object. Endpoints this screen calls.
- `calls[].endpoint`: ref -> endpoint; required
- `calls[].note`: string
- `notes`: list: string

## Content sections

- `## Notes` -> `notes` (“- ” items)

## Example (`entities/screen/login.md`)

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
figma: https://www.figma.com/design/D3m0F1gmaK3y/Demo-screens?node-id=12-34
---
````
