---
name: product-management
description: "Manage product definitions, roadmaps and lifecycle components."
---

# Product Management

Before any module-specific operation, read [operating contract](../../references/operating-contract.md) and the bound Assistant repository's approved `custom/assistant-policy.json` and `core/config/workspace-modules.json` at the same immutable snapshot. Read protected config/registry only when the operation requires it and the user is authorized. Resolve the exact authorized organization and repository. Apply the module gate for `product-management`; core modules are always enabled, optional modules require explicit selection and dependencies. Missing, unknown or incompatible settings deny optional execution. A module being enabled is not authorization: verify native permissions, actual tool availability and required approval. Never ask ordinary users for credentials. Report unsupported or unverified operations accurately.

Use the Universal Product Template, registered immutable product keys and approved component switches. Plan changes; use only the verified structural request route for creation. Do not invent registry entries. Product edits not supported by native routes remain proposals.
