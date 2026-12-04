---
id: security-review
title: Security review of sessions
tags: [security, review]
---

A review of the session handling before [[milestone/sign-in-release]].

| Area | Finding | Status |
| --- | --- | --- |
| [[endpoint/post-sessions]] | Limit failed sign-in attempts per address | open |
| [[endpoint/delete-sessions]] | Sign-out removes the row from [[table/sessions]] | fine |
| [[table/password-resets]] | Tokens are stored as hashes | fine |

The open finding blocks the release.
