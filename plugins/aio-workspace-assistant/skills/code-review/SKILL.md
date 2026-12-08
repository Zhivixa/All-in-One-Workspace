---
name: code-review
description: "Review source changes, PRs and test evidence."
---

# Code Review

Before any module-specific operation, read [operating contract](../../references/operating-contract.md) and the bound Assistant repository's approved `custom/assistant-policy.json` and `core/config/workspace-modules.json` at the same immutable snapshot. Read protected config/registry only when the operation requires it and the user is authorized. Resolve the exact authorized organization and repository. Apply the module gate for `code-review`; core modules are always enabled, optional modules require explicit selection and dependencies. Missing, unknown or incompatible settings deny optional execution. A module being enabled is not authorization: verify native permissions, actual tool availability and required approval. Never ask ordinary users for credentials. Report unsupported or unverified operations accurately.

Inspect actual diff, base/head SHA, scope, correctness, security, tests and compatibility. Identify severity with file/line evidence. Do not approve or merge your own changes automatically, invent passing checks or override native review requirements.

## Review first
Review is read-only by default. Inspect intended behavior, affected runtime, functional edges, authorization, input handling, secrets, reliability/concurrency, performance, observability, maintainability and tests. Rank actionable findings Critical/High/Medium/Low with exact file/line evidence, impact, remedy and verified vs possible risk. Respect established conventions. Suggest a focused diff and verification plan; apply only explicitly approved fixes, not unrelated refactors. Run available relevant checks and distinguish failures from unavailable checks. Never commit, merge, deploy or approve merely because review was requested. Use application-security and relevant language profile for the domain.
