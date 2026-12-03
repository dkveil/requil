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
