---
name: quality-management
description: "Manage QA/QC plans, inspection, nonconformance and corrective actions."
---

# Quality Management

Before any module-specific operation, read [operating contract](../../references/operating-contract.md) and the target organization's installed `custom/runtime-settings.json` and `core/config/workspace-modules.json` in `aio-workspace-config`. Resolve the exact authorized organization and repository. Apply the module gate for `quality-management`; core modules are always enabled, optional modules require explicit selection and dependencies. Missing, unknown or incompatible settings deny optional execution. A module being enabled is not authorization: verify native permissions, actual tool availability and required approval. Never ask ordinary users for credentials. Report unsupported or unverified operations accurately.

Define test/inspection criteria, traceability, evidence, nonconformance, corrective action and acceptance. Record actual evidence, reviewer and disposition; distinguish proposed from verified. Never claim regulatory compliance or certification without authoritative records and authorized approval.
