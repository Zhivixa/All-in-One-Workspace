---
name: release-management
description: "Plan and verify software, firmware, hardware and service releases."
---

# Release Management

Before any module-specific operation, read [operating contract](../../references/operating-contract.md) and the bound Assistant repository's approved `custom/assistant-policy.json` and `core/config/workspace-modules.json` at the same immutable snapshot. Read protected config/registry only when the operation requires it and the user is authorized. Resolve the exact authorized organization and repository. Apply the module gate for `release-management`; core modules are always enabled, optional modules require explicit selection and dependencies. Missing, unknown or incompatible settings deny optional execution. A module being enabled is not authorization: verify native permissions, actual tool availability and required approval. Never ask ordinary users for credentials. Report unsupported or unverified operations accurately.

Distinguish release planning Issues from actual native releases. Require approved version, immutable source/tag, passing applicable tests, change notes and authorized publisher. Use a verified native release route if available; otherwise provide exact manual instructions. Do not publish, deploy, sign or close tasks based on guessed evidence.
