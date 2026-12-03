---
id: put-password
method: PUT
path: /password-resets/:token
summary: Sets a new password and uses up the token.
state: concept
feature: password-reset
tables:
  - { table: password-resets, access: write }
  - { table: users, access: write }
---
