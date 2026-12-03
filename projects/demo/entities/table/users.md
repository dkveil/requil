---
id: users
name: users
summary: User accounts with sign-in credentials.
state: built
evidence:
  - { file: api/db/migrations/001_users.sql }
feature: sign-in
fields:
  - { name: id, type: uuid, pk: true }
  - { name: email, type: text, note: unique }
  - { name: password_hash, type: text }
  - { name: created_at, type: timestamptz }
---
