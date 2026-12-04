# Decision (`decision`, 4)

A product or technical decision with its context, the options considered and the outcome.

File: `entities/decision/<id>.md`. Id: the file name, repeated in the `id` field.
Summary in the index (summary): `{title}: {outcome|plain|cut:120}` or `{title} ({status|label})`.

## Fields

- `title`: string; required
- `status`: enum: open (Open), decided (Decided), dropped (Dropped); required. open while it is discussed, decided once there is an outcome, dropped when it no longer matters.
- `date`: string. Day of the outcome, YYYY-MM-DD.
- `owner`: string. Who makes the call.
- `features`: list: ref -> @feature. Features (switches) the decision is about, by switch id.
- `concept`: ref -> @concept. The concept the decision belongs to.
- `supersedes`: ref -> decision. An earlier decision this one replaces.
- `context`: text
- `options`: list: string
- `outcome`: text

## Content sections

- `## Context` -> `context` (paragraph)
- `## Options` -> `options` (“- ” items)
- `## Outcome` -> `outcome` (paragraph)

## Example (`entities/decision/reset-by-email.md`)

Long lists and texts are trimmed (…), the file has more.

````markdown
---
id: reset-by-email
title: Password reset link by e-mail
status: decided
date: 2026-02-03
owner: Engineering
supersedes: reset-by-sms
context:
options:
outcome:
---

## Context

After dropping text messages, [[feature/password-reset]] still needs a proof of ownership of the account.

## Options

- A one-time link by e-mail, valid for one hour
- A six digit code by e-mail

## Outcome

A one-time link by e-mail. [[endpoint/post-password-resets]] stores a token in [[table/password-resets]] that expires after one hour or after use; [[screen/new-…
````
