---
id: reset-by-email
title: Password reset link by e-mail
status: decided
date: 2026-02-03
owner: Engineering
supersedes: reset-by-sms
---

## Context

After dropping text messages, [[feature/password-reset]] still needs a proof of ownership of the account.

## Options

- A one-time link by e-mail, valid for one hour
- A six digit code by e-mail

## Outcome

A one-time link by e-mail. [[endpoint/post-password-resets]] stores a token in [[table/password-resets]] that expires after one hour or after use; [[screen/new-password]] takes the new password.
