---
id: products
name: products
summary: Items in the catalog with their current price.
fields:
  - { name: id, type: uuid, pk: true }
  - { name: sku, type: text, note: unique }
  - { name: title, type: text }
  - { name: price_cents, type: integer }
---
