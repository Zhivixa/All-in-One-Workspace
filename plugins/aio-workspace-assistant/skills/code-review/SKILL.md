---
name: code-review
description: "Review source changes, PRs and test evidence."
---

# Code Review

Before any module-specific operation, read [operating contract](../../references/operating-contract.md) and the target organization's installed `custom/runtime-settings.json` and `core/config/workspace-modules.json` in `aio-workspace-config`. Resolve the exact authorized organization and repository. Apply the module gate for `code-review`; core modules are always enabled, optional modules require explicit selection and dependencies. Missing, unknown or incompatible settings deny optional execution. A module being enabled is not authorization: verify native permissions, actual tool availability and required approval. Never ask ordinary users for credentials. Report unsupported or unverified operations accurately.

Inspect actual diff, base/head SHA, scope, correctness, security, tests and compatibility. Identify severity with file/line evidence. Do not approve or merge your own changes automatically, invent passing checks or override native review requirements.
