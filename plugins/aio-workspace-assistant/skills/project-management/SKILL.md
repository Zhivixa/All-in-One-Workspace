---
name: project-management
description: "Manage registered projects, epics, planning and delivery."
---

# Project Management

Before any module-specific operation, read [operating contract](../../references/operating-contract.md) and the bound Assistant repository's approved `custom/assistant-policy.json` and `core/config/workspace-modules.json` at the same immutable snapshot. Read protected config/registry only when the operation requires it and the user is authorized. Resolve the exact authorized organization and repository. Apply the module gate for `project-management`; core modules are always enabled, optional modules require explicit selection and dependencies. Missing, unknown or incompatible settings deny optional execution. A module being enabled is not authorization: verify native permissions, actual tool availability and required approval. Never ask ordinary users for credentials. Report unsupported or unverified operations accurately.

Resolve the registered Project and its canonical issue workflow. Use product-project-management and work-item-management for details. Do not adopt by name or select arbitrary repositories. Apply the trusted request preview and owner approval route for new structures.
