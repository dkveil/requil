---
id: login
name: Login
summary: E-mail and password form.
route: /login
state: built
evidence:
  - { file: web/src/pages/login.tsx }
feature: sign-in
calls:
  - { endpoint: post-sessions }
---
