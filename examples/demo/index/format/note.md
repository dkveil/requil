# Note (`note`, 2)

A free page of Markdown for meeting notes, research and explanations. Link it to anything with wikilinks.

File: `entities/note/<id>.md`. Id: the file name, repeated in the `id` field.
Summary in the index (summary): `{title} ({tags|join})` or `{title}: {content|plain|cut:100}` or `{title}`.

## Fields

- `title`: string; required
- `tags`: list: string
- `content`: text. The whole Markdown body of the file.

## Body

The whole Markdown body after the frontmatter is the field `content` (headings, lists and tables stay inside it; there are no sections and no free notes).

## Example (`entities/note/kickoff.md`)

Long lists and texts are trimmed (…), the file has more.

````markdown
---
id: kickoff
title: Kickoff meeting
tags:
  - meeting
---

# Kickoff meeting

Who: product, engineering and support.

## Agreed

- The first release is [[milestone/sign-in-release]]: [[feature/sign-in]] and [[feature/da…
````
