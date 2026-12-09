---
name: it-management
description: "Manage internal IT assets, accounts, licenses, software and support."
---

# IT Management

Before any module-specific operation, read [operating contract](../../references/operating-contract.md) and the bound Assistant repository's approved `custom/assistant-policy.json` and `core/config/workspace-modules.json` at the same immutable snapshot. Read protected config/registry only when the operation requires it and the user is authorized. Resolve the exact authorized organization and repository. Apply the module gate for `it-management`; core modules are always enabled, optional modules require explicit selection and dependencies. Missing, unknown or incompatible settings deny optional execution. A module being enabled is not authorization: verify native permissions, actual tool availability and required approval. Never ask ordinary users for credentials. Report unsupported or unverified operations accurately.

Maintain authorized inventory and service requests; track assets, access requests, license renewal, endpoint support and incident evidence. Keep IT management distinct from server/network infrastructure engineering. Do not reset passwords, grant access, revoke accounts, buy licenses or run device commands without native permission, explicit approval and verified tools. Avoid secrets and sensitive employee data.
