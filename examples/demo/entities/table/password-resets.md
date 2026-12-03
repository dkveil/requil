---
id: password-resets
name: password_resets
summary: One-time reset tokens.
state: concept
feature: password-reset
fields:
  - { name: id, type: uuid, pk: true }
  - { name: user_id, type: uuid, fk: users }
  - { name: token_hash, type: text }
  - { name: expires_at, type: timestamptz }
  - { name: used_at, type: timestamptz }
---
