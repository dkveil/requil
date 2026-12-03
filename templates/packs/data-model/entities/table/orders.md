---
id: orders
name: orders
summary: One checkout of a customer, with its status.
fields:
  - { name: id, type: uuid, pk: true }
  - { name: customer_id, type: uuid, fk: customers }
  - { name: status, type: text, note: "draft, paid, shipped or cancelled" }
  - { name: placed_at, type: timestamptz }
---

## Notes

- An order keeps the prices of its items, so a later price change does not alter it.
