# Table (`table`, 3)

A database table.

Plik: `entities/table/<id>.md`. Id: nazwa pliku, powtórzona w polu `id`.
Opis w spisie (summary): `{name}: {summary}` albo `{name}`.

## Pola

- `name`: string; wymagane
- `summary`: text
- `feature`: ref -> feature. Feature this table belongs to.
- `fields`: lista: obiekt; klucz elementu: name. Columns in display order.
- `fields[].name`: string; wymagane
- `fields[].type`: string
- `fields[].pk`: boolean
- `fields[].fk`: ref -> table. Table this foreign key points at.
- `fields[].note`: string
- `notes`: lista: string

## Sekcje treści

- `## Notes` -> `notes` (punkty „- ”)

## Przykład (`entities/table/sessions.md`)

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
