---
id: customers
name: customers
summary: People and companies that place orders.
fields:
  - { name: id, type: uuid, pk: true }
  - { name: email, type: text, note: unique }
  - { name: display_name, type: text }
  - { name: created_at, type: timestamptz }
---
