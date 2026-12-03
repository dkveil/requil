---
id: get-me
method: GET
path: /me
summary: Returns the signed-in user.
state: built
evidence:
  - { file: api/src/users/me.controller.ts, endpoint: GET /me }
feature: sign-in
tables:
  - { table: sessions, access: read }
  - { table: users, access: read }
---
