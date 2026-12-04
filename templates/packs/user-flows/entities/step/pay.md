---
id: pay
name: Pay
summary: The shopper pays with a card or a wallet.
actor: shopper
parent: checkout
label: continue
scope: true
next:
  - { step: confirmation, label: payment accepted }
  - { step: payment-failed, label: payment declined }
---
