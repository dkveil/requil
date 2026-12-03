---
id: order-items
name: order_items
summary: The products of an order with the quantity and the price paid.
fields:
  - { name: order_id, type: uuid, pk: true, fk: orders }
  - { name: product_id, type: uuid, pk: true, fk: products }
  - { name: quantity, type: integer }
  - { name: price_cents, type: integer, note: price at checkout }
---
