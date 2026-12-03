---
id: post-sessions
method: POST
path: /sessions
summary: Checks the credentials and creates a session.
state: built
evidence:
  - { file: api/src/sessions/sessions.controller.ts, endpoint: POST /sessions }
feature: sign-in
tables:
  - { table: users, access: read }
  - { table: sessions, access: write }
---
