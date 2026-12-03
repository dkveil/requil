---
id: dashboard
name: Dashboard
summary: Greets the signed-in user.
route: /
state: planned
feature: dashboard-home
calls:
  - { endpoint: get-me }
  - { endpoint: delete-sessions, note: Sign out }
---
