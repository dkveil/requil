---
id: sign-in-method
title: Sign-in with e-mail and password
status: decided
date: 2026-01-20
owner: Product team
---

## Context

The first stage needs sign-in for [[feature/sign-in]]. Users know their e-mail address and expect a password.

## Options

- E-mail and password
- Magic link by e-mail
- Single sign-on with an identity provider

## Outcome

E-mail and password with a server-side session in [[table/sessions]], created by [[endpoint/post-sessions]]. Single sign-on can come later without changing the session.
