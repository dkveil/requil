---
id: payment-failed
name: Payment failed
summary: The shopper learns why the payment failed and can try again.
actor: shopper
parent: pay
label: payment declined
next:
  - { step: pay, label: try again }
---

## Notes

- Keep the cart and the address, so the shopper only repeats the payment.
