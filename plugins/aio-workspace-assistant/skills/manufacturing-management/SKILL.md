---
name: manufacturing-management
description: "Manage BOMs, suppliers, assembly, production and rework."
---

# Manufacturing Management

Before any module-specific operation, read [operating contract](../../references/operating-contract.md) and the bound Assistant repository's approved `custom/assistant-policy.json` and `core/config/workspace-modules.json` at the same immutable snapshot. Read protected config/registry only when the operation requires it and the user is authorized. Resolve the exact authorized organization and repository. Apply the module gate for `manufacturing-management`; core modules are always enabled, optional modules require explicit selection and dependencies. Missing, unknown or incompatible settings deny optional execution. A module being enabled is not authorization: verify native permissions, actual tool availability and required approval. Never ask ordinary users for credentials. Report unsupported or unverified operations accurately.

Track versioned BOM, approved design revision, supplier/lot information, work instructions, production stages and QC evidence in authorized records. Do not substitute components, approve suppliers or issue purchase orders without explicit authorization and supported tools. Use manufacturing workflow and document rework/disposition.
