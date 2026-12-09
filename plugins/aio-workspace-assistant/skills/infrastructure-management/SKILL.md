---
name: infrastructure-management
description: "Manage server, VM, network, container, backup and infrastructure automation work."
---

# Infrastructure Management

Before any module-specific operation, read [operating contract](../../references/operating-contract.md) and the bound Assistant repository's approved `custom/assistant-policy.json` and `core/config/workspace-modules.json` at the same immutable snapshot. Read protected config/registry only when the operation requires it and the user is authorized. Resolve the exact authorized organization and repository. Apply the module gate for `infrastructure-management`; core modules are always enabled, optional modules require explicit selection and dependencies. Missing, unknown or incompatible settings deny optional execution. A module being enabled is not authorization: verify native permissions, actual tool availability and required approval. Never ask ordinary users for credentials. Report unsupported or unverified operations accurately.

Read approved infrastructure-as-code, inventory references and intended target. Plan changes and impact, rollback and least privilege. Runner host reference is inventory only, not a remote shell endpoint. Execute only with a separately authorized, supported tool or existing fixed workflow, verified target and approval; no direct server access or arbitrary command relay is supplied by the Assistant. Do not expose secrets or touch production without explicit approval.
