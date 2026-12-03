# Stage (`stage`, 2)

A delivery stage. Groups the features that ship together.

Plik: `entities/stage/<id>.md`. Id: nazwa pliku, powtórzona w polu `id`.
Opis w spisie (summary): `{name}: {goal}` albo `{name}`.

## Pola

- `name`: string; wymagane
- `order`: number. Position of the stage in the plan.
- `goal`: text
- `done`: lista: string

## Sekcje treści

- `## Goal` -> `goal` (akapit)
- `## Done when` -> `done` (punkty „- ”)

## Przykład (`entities/stage/sign-in-stage.md`)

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
