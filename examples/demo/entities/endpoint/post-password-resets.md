---
id: post-password-resets
method: POST
path: /password-resets
summary: Creates a reset token and sends the link.
state: concept
feature: password-reset
tables:
  - { table: users, access: read }
  - { table: password-resets, access: write }
---
