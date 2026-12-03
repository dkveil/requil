# Stage (`stage`, 2)

A delivery stage. Groups the features that ship together.

File: `entities/stage/<id>.md`. Id: the file name, repeated in the `id` field.
Summary in the index (summary): `{name}: {goal}` or `{name}`.

## Fields

- `name`: string; required
- `order`: number. Position of the stage in the plan.
- `goal`: text
- `done`: list: string

## Content sections

- `## Goal` -> `goal` (paragraph)
- `## Done when` -> `done` (“- ” items)

## Example (`entities/stage/sign-in-stage.md`)

````markdown
---
id: sign-in-stage
name: "Stage 1: Sign in"
order: 1
goal:
done:
---

## Goal

A user can sign in and land on the dashboard.

## Done when

- Sign in works with e-mail and password
- The dashboard greets the signed-in user
````
