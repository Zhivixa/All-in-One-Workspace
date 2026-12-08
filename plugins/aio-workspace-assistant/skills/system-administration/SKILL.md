---
name: system-administration
description: "Manage workspace configuration and administration through approved owner routes."
---

# System Administration

Before any module-specific operation, read [operating contract](../../references/operating-contract.md) and the bound Assistant repository's approved `custom/assistant-policy.json` and `core/config/workspace-modules.json` at the same immutable snapshot. Read protected config/registry only when the operation requires it and the user is authorized. Resolve the exact authorized organization and repository. Apply the module gate for `system-administration`; core modules are always enabled, optional modules require explicit selection and dependencies. Missing, unknown or incompatible settings deny optional execution. A module being enabled is not authorization: verify native permissions, actual tool availability and required approval. Never ask ordinary users for credentials. Report unsupported or unverified operations accurately.

Read installed configuration, identify exact organization/repository IDs and owner authority. Use the owner runtime CLI for module/runner preferences, or guide the owner through native settings. No secret collection, elevated relay, credential migration, deletion or automatic permission changes.
