# Milestone (`milestone`, 2)

A stage of work as a document. What it delivers, when it is done and which features, decisions and stage it touches.

File: `entities/milestone/<id>.md`. Id: the file name, repeated in the `id` field.
Summary in the index (summary): `{title}: {goal|plain|cut:120}` or `{title} ({status|label})`.

## Fields

- `title`: string; required
- `status`: enum: planned (Planned), active (Active), done (Done); required. planned before the work starts, active while it runs, done once every point of Done when holds.
- `start`: string. First day, YYYY-MM-DD.
- `due`: string. Target day, YYYY-MM-DD.
- `stage`: ref -> @stage. The concept stage this milestone delivers, as concept/stage.
- `features`: list: ref -> @feature. Features (switches) the milestone delivers, by switch id.
- `decisions`: list: ref -> decision. Decisions the milestone depends on.
- `goal`: text
- `done`: list: string

## Content sections

- `## Goal` -> `goal` (paragraph)
- `## Done when` -> `done` (“- ” items)

## Example (`entities/milestone/sign-in-release.md`)

````markdown
---
id: sign-in-release
title: Sign-in release
status: active
start: 2026-01-12
due: 2026-03-06
decisions:
  - sign-in-method
  - remember-me
goal:
done:
---

## Goal

Ship [[stage/sign-in-stage]]: users sign in with [[feature/sign-in]] and land on [[feature/dashboard-home]]. Notes from the start are in [[note/kickoff]].

## Done when

- Every feature of the stage is built and has evidence
- The remember me question is decided
- The findings of [[note/security-review]] about sessions are fixed
````
